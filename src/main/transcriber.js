// Local speech-to-text using whatever Whisper setup already exists on this Mac
// (see stt-discovery.js). Audio arrives from the renderer as 16 kHz mono Float32
// PCM chunks and is transcribed in order. Nothing leaves the machine.
//
//  - mlx:        persistent Python worker (stt_worker.py) keeps the model loaded
//  - whispercpp: one `whisper-cli` run per chunk

const { execFile, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { childEnv } = require('./claude');
const { discover } = require('./stt-discovery');

const NOISE = /^\s*[[(](blank_audio|silence|music|noise|inaudible|applause|laughter|müzik|sessizlik)[^\])]*[\])]\s*$/i;
// Classic Whisper hallucinations (YouTube-subtitle phrases it emits over silence), compared normalized.
const HALLUCINATIONS = [
  'thank you', 'thanks for watching', 'thank you for watching', 'you', 'bye', 'subscribe',
  'altyazı mk', 'altyazı', 'izlediğiniz için teşekkürler', 'izlediğiniz için teşekkür ederim',
  'abone olmayı unutmayın', 'abone ol', 'teşekkürler', 'hoşça kalın', 'görüşmek üzere',
  'bir sonraki videoda görüşmek üzere', 'altyazılar', 'mm-hmm', 'hmm',
];
const norm = (s) => s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, ' ').trim();
const HALLUCINATION_SET = new Set(HALLUCINATIONS.map(norm));
const LATIN_LANGS = new Set(['tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pt']);

function clean(text, lang = 'tr') {
  let t = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !NOISE.test(l))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Collapse runaway repetition: "the the the …" and "şey yapabilirsin. …şey yapabilirsin. …"
  t = t.replace(/(\b[\p{L}']+\b)(?:[\s,.…]+\1\b){2,}/giu, '$1');
  t = t.replace(/((?:\S+\s+){1,7}?\S+?)(?:[\s.…,]+\1){2,}/gu, '$1');
  // For Latin-script languages, drop clips that came out mostly in another script (Cyrillic, CJK…).
  if (LATIN_LANGS.has(lang) || lang === 'auto') {
    const letters = t.match(/\p{L}/gu) || [];
    const foreign = t.match(/[^\p{Script=Latin}\P{L}]/gu) || [];
    if (letters.length && foreign.length / letters.length > 0.3) return '';
    t = t.replace(/[^\p{Script=Latin}\P{L}]+/gu, '').replace(/\s+/g, ' ').trim();
  }
  const n = norm(t);
  if (!n || HALLUCINATION_SET.has(n)) return '';
  // Mostly a single repeated word after collapsing (e.g. "Evet evet evet") is fine; a lone filler isn't.
  if (n.split(' ').length === 1 && n.length < 3) return '';
  return t;
}

class Transcriber extends EventEmitter {
  constructor(getSettings) {
    super();
    this.getSettings = getSettings;
    this.queue = [];
    this.running = false;
    this.tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stajyer-stt-'));
    this.counter = 0;
    this.found = null; // discovery result
    this.discovering = null;
    this.worker = null; // mlx python process
    this.workerReady = null; // Promise
    this.pending = new Map();
    this.reqId = 0;
    this.lastText = {}; // per source, fed back to Whisper as context
  }

  // Whisper's initial prompt: glossary + the previous sentence from the same speaker.
  // Steers spelling of names/terms and keeps Turkish orthography and punctuation.
  contextPrompt(source) {
    const s = this.getSettings();
    const parts = [];
    const glossary = (s.sttGlossary || '').replace(/\s+/g, ' ').trim();
    if (glossary) parts.push(glossary);
    else if ((s.language || 'tr') === 'tr') parts.push('Merhaba, toplantıya hoş geldiniz. Bugünkü gündemimizi konuşalım.');
    const prev = this.lastText[source];
    if (prev) parts.push(prev.slice(-200));
    return parts.join(' ').slice(-400) || null;
  }

  /** Re-scan the machine for a Whisper setup. */
  refresh() {
    this.stopWorker();
    this.discovering = discover(this.getSettings())
      .then((r) => {
        this.found = r;
        if (r.backend) this.emit('found', { backend: r.backend, python: r.python || null, binary: r.binary || null, model: r.model });
        this.emit('status', this.status());
        return r;
      })
      .catch((err) => {
        this.found = { backend: null, candidates: {}, error: err.message };
        return this.found;
      });
    return this.discovering;
  }

  async ensureDiscovered() {
    if (this.found) return this.found;
    return this.discovering || this.refresh();
  }

  status() {
    const f = this.found;
    if (!f) return { available: false, scanning: true };
    return {
      available: !!f.backend,
      backend: f.backend,
      label: f.label || null,
      model: f.model || null,
      runtime: f.python || f.binary || null,
      candidates: f.candidates,
      workerReady: !!(this.worker && this.worker.ready),
    };
  }

  /** Load the model ahead of the first chunk (MLX keeps it in memory). */
  async warmup() {
    const f = await this.ensureDiscovered();
    if (!f.backend) throw new Error('Yerel Whisper bulunamadı (MLX Whisper veya whisper.cpp).');
    if (f.backend === 'mlx') await this.startWorker();
    return this.status();
  }

  /** @param {{ source: 'mic'|'system', samples: Float32Array, startedAt: number }} chunk */
  push(chunk) {
    this.queue.push(chunk);
    // If transcription falls behind, drop the oldest audio rather than lag forever.
    if (this.queue.length > 8) this.queue.splice(0, this.queue.length - 8);
    this.pump();
  }

  async pump() {
    if (this.running) return;
    this.running = true;
    while (this.queue.length) {
      const chunk = this.queue.shift();
      try {
        const text = await this.transcribe(chunk.samples, chunk.source);
        if (text) {
          this.lastText[chunk.source] = text;
          this.emit('segment', { source: chunk.source, text, at: chunk.startedAt });
        }
      } catch (err) {
        this.emit('error', err.message);
      }
    }
    this.running = false;
  }

  async transcribe(samples, source = 'mic') {
    const f = await this.ensureDiscovered();
    if (!f.backend) throw new Error('Yerel Whisper bulunamadı.');
    const lang = this.getSettings().language || 'auto';
    const slot = this.counter++ % 16;
    if (f.backend === 'mlx') {
      const file = path.join(this.tmpDir, `chunk-${slot}.f32`);
      fs.writeFileSync(file, Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
      await this.startWorker();
      const res = await this.request({ path: file, language: lang === 'auto' ? null : lang, prompt: this.contextPrompt(source) });
      return clean(res.text, lang);
    }
    const file = path.join(this.tmpDir, `chunk-${slot}.wav`);
    fs.writeFileSync(file, encodeWav(samples, 16000));
    const args = ['-m', f.model, '-f', file, '-l', lang, '-nt', '-np', '-t', String(Math.min(8, os.cpus().length))];
    const prompt = this.contextPrompt(source);
    if (prompt) args.push('--prompt', prompt);
    return new Promise((resolve, reject) => {
      execFile(f.binary, args, { env: childEnv(), timeout: 30000, maxBuffer: 1 << 20 }, (err, stdout) => {
        if (err) return reject(new Error(`whisper.cpp hata: ${err.message.split('\n')[0]}`));
        resolve(clean(stdout, lang));
      });
    });
  }

  // ---------------------------------------------------------------- MLX worker

  startWorker() {
    if (this.workerReady) return this.workerReady;
    const f = this.found;
    const script = path.join(__dirname, 'stt_worker.py');
    const proc = spawn(f.python, ['-u', script, f.model], {
      env: { ...childEnv(), HF_HUB_OFFLINE: '1', PYTHONUNBUFFERED: '1' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.worker = proc;
    let buf = '';
    let stderr = '';
    this.workerReady = new Promise((resolve, reject) => {
      proc.stdout.setEncoding('utf8');
      proc.stdout.on('data', (d) => {
        buf += d;
        let nl;
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          let msg;
          try {
            msg = JSON.parse(line);
          } catch {
            continue;
          }
          if ('ready' in msg) {
            if (msg.ready) {
              proc.ready = true;
              this.emit('status', this.status());
              resolve();
            } else reject(new Error(`MLX Whisper yüklenemedi: ${msg.error}`));
            continue;
          }
          const p = this.pending.get(msg.id);
          if (!p) continue;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(`MLX Whisper: ${msg.error}`));
          else p.resolve(msg);
        }
      });
      proc.stderr.setEncoding('utf8');
      proc.stderr.on('data', (d) => {
        stderr = (stderr + d).slice(-2000);
      });
      proc.on('error', (err) => reject(err));
      proc.on('exit', (code) => {
        const err = new Error(`MLX Whisper worker kapandı (${code}). ${stderr.trim().split('\n').pop() || ''}`);
        for (const p of this.pending.values()) p.reject(err);
        this.pending.clear();
        if (this.worker === proc) {
          this.worker = null;
          this.workerReady = null;
        }
        reject(err);
      });
    });
    this.workerReady.catch(() => {
      this.workerReady = null;
    });
    return this.workerReady;
  }

  request(payload) {
    const id = ++this.reqId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.stdin.write(JSON.stringify({ id, ...payload }) + '\n');
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('MLX Whisper zaman aşımı'));
        }
      }, 60000);
    });
  }

  stopWorker() {
    if (!this.worker) return;
    const p = this.worker;
    this.worker = null;
    this.workerReady = null;
    try {
      p.stdin.end();
    } catch {
      /* ignore */
    }
    p.kill('SIGTERM');
  }

  dispose() {
    this.stopWorker();
    try {
      fs.rmSync(this.tmpDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
}

function encodeWav(float32, sampleRate) {
  const n = float32.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    buf.writeInt16LE(Math.round(s < 0 ? s * 0x8000 : s * 0x7fff), 44 + i * 2);
  }
  return buf;
}

module.exports = { Transcriber };

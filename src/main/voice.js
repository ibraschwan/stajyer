// Spoken replies. Providers:
//   local       Piper (open source, offline, ~0.1 s per sentence): ~/.stajyer/tts-env + ~/.stajyer/voices/*.onnx
//   macos       built-in voices via `say` (free, offline; prefers Enhanced/Premium Turkish voices)
//   elevenlabs  most natural Turkish; streams sentence by sentence (needs an API key)
//   openai      natural and cheap (needs an API key)
// Cloud providers are spoken sentence by sentence: the next sentence is synthesized while
// the current one plays, so speech starts quickly.

const { spawn, execFile } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// ------------------------------------------------------------------ text

// Markdown / pointing tags out, something pleasant to listen to in.
function speakable(text) {
  return String(text || '')
    .replace(/\[POINT:[^\]]*\]/g, '')
    .replace(/```[\s\S]*?```/g, ' (kod) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/[*_~>|]/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

function looksTurkish(text) {
  return /[çğışöüÇĞİŞÖÜ]/.test(text) || /\b(ve|bir|bu|için|ile|değil|evet|hayır)\b/i.test(text);
}

// Sentence chunks of a comfortable length for streaming synthesis.
function chunks(text) {
  const parts = text.match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || [text];
  const out = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > 220 && cur) {
      out.push(cur.trim());
      cur = '';
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  // first chunk short so speech starts fast
  if (out.length && out[0].length > 140) {
    const first = out[0];
    const cut = first.lastIndexOf(',', 120);
    if (cut > 40) out.splice(0, 1, first.slice(0, cut + 1), first.slice(cut + 1).trim());
  }
  return out;
}

// ------------------------------------------------------------------ providers

let macVoices = null;
function loadMacVoices() {
  if (macVoices) return Promise.resolve(macVoices);
  return new Promise((resolve) =>
    execFile('/usr/bin/say', ['-v', '?'], (err, out) => {
      macVoices = err
        ? []
        : out
            .split('\n')
            .filter(Boolean)
            .map((l) => ({ name: l.split(/\s{2,}|\s+(?=[a-z]{2}_[A-Z]{2})/)[0].trim(), locale: (l.match(/\b([a-z]{2}_[A-Z]{2})\b/) || [])[1] }));
      resolve(macVoices);
    }),
  );
}

async function pickMacVoice(tr) {
  const list = await loadMacVoices();
  const want = tr ? 'tr_TR' : 'en_US';
  const inLocale = list.filter((v) => v.locale === want);
  const better = inLocale.find((v) => /premium|enhanced|gelişmiş|üstün|yüksek/i.test(v.name));
  return (better || inLocale.find((v) => /Yelda|Samantha|Ava|Zoe/.test(v.name)) || inLocale[0] || {}).name || null;
}

const OPENAI_VOICES = ['alloy', 'ash', 'ballad', 'cedar', 'coral', 'echo', 'fable', 'marin', 'nova', 'onyx', 'sage', 'shimmer', 'verse'];

async function http(url, opts, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = (j.detail && (j.detail.message || j.detail.status || JSON.stringify(j.detail))) || (j.error && j.error.message) || '';
      } catch {
        /* not json */
      }
      throw new Error(`${res.status}${detail ? `: ${detail}` : ''}`);
    }
    return res;
  } finally {
    clearTimeout(t);
  }
}

const eleven = {
  async voices(key) {
    const res = await http('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key } });
    const j = await res.json();
    return (j.voices || []).map((v) => ({
      id: v.voice_id,
      name: v.name,
      hint: [v.labels && v.labels.gender, v.labels && v.labels.accent, v.category].filter(Boolean).join(' · '),
    }));
  },
  async models(key) {
    const res = await http('https://api.elevenlabs.io/v1/models', { headers: { 'xi-api-key': key } });
    const list = await res.json();
    return (Array.isArray(list) ? list : [])
      .filter((m) => m.can_do_text_to_speech !== false)
      .filter((m) => !m.languages || m.languages.some((l) => l.language_id === 'tr'))
      .map((m) => ({ id: m.model_id, name: m.name || m.model_id, hint: m.description ? m.description.slice(0, 60) : '' }));
  },
  async synth(key, text, s) {
    const voice = s.elevenVoice;
    if (!voice) throw new Error('ElevenLabs sesi seçilmedi (Ayarlar → Konuşma sesi).');
    const body = { text, model_id: s.elevenModel || 'eleven_multilingual_v2', voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } };
    const res = await http(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify(body),
    });
    return Buffer.from(await res.arrayBuffer());
  },
};

const openai = {
  async voices() {
    return OPENAI_VOICES.map((v) => ({ id: v, name: v, hint: '' }));
  },
  async models() {
    return [
      { id: 'gpt-4o-mini-tts', name: 'gpt-4o-mini-tts', hint: 'yönlendirilebilir, ucuz' },
      { id: 'tts-1-hd', name: 'tts-1-hd', hint: 'yüksek kalite' },
      { id: 'tts-1', name: 'tts-1', hint: 'hızlı' },
    ];
  },
  async synth(key, text, s) {
    const model = s.openaiTtsModel || 'gpt-4o-mini-tts';
    const body = { model, voice: s.openaiVoice || 'coral', input: text, response_format: 'mp3' };
    if (model.startsWith('gpt-')) body.instructions = 'Doğal, sıcak ve akıcı konuş; yardımsever bir çalışma arkadaşı gibi. Türkçe metinleri doğru Türkçe telaffuzla oku.';
    const res = await http('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return Buffer.from(await res.arrayBuffer());
  },
};

// ------------------------------------------------------------------ local (Piper)

const HOME = os.homedir();
const LOCAL_PY = path.join(HOME, '.stajyer', 'tts-env', 'bin', 'python');
const VOICES_DIR = path.join(HOME, '.stajyer', 'voices');
const PIPER_VOICE_URL = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium/tr_TR-dfki-medium';

function localVoices() {
  try {
    return fs
      .readdirSync(VOICES_DIR)
      .filter((f) => f.endsWith('.onnx') && fs.existsSync(path.join(VOICES_DIR, `${f}.json`)))
      .map((f) => ({ id: path.join(VOICES_DIR, f), name: f.replace(/\.onnx$/, '').replace(/^([a-z]{2}_[A-Z]{2})-/, '$1 · '), hint: '' }));
  } catch {
    return [];
  }
}

const local = {
  available: () => fs.existsSync(LOCAL_PY) && localVoices().length > 0,
  worker: null,
  pending: new Map(),
  n: 0,
  start() {
    if (this.worker) return this.ready;
    const p = spawn(LOCAL_PY, ['-W', 'ignore', path.join(__dirname, 'tts_worker.py')], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.worker = p;
    let buf = '';
    this.ready = new Promise((resolve, reject) => {
      p.stdout.setEncoding('utf8');
      p.stdout.on('data', (d) => {
        buf += d;
        let nl;
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          let m;
          try {
            m = JSON.parse(line);
          } catch {
            continue;
          }
          if (m.ready) resolve();
          const h = this.pending.get(m.id);
          if (!h) continue;
          this.pending.delete(m.id);
          if (m.error) h.reject(new Error(m.error));
          else h.resolve();
        }
      });
      p.on('error', reject);
      p.on('exit', () => {
        for (const h of this.pending.values()) h.reject(new Error('Yerel ses motoru kapandı'));
        this.pending.clear();
        this.worker = null;
        reject(new Error('Yerel ses motoru başlatılamadı'));
      });
    });
    this.ready.catch(() => {});
    return this.ready;
  },
  async voices() {
    return localVoices();
  },
  async models() {
    return [];
  },
  async synth(_key, text, s) {
    await this.start();
    const model = s.localVoice && fs.existsSync(s.localVoice) ? s.localVoice : (localVoices()[0] || {}).id;
    if (!model) throw new Error('Yerel ses bulunamadı');
    const id = ++this.n;
    const out = path.join(os.tmpdir(), `stajyer-piper-${process.pid}-${id % 8}.wav`);
    await new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.stdin.write(JSON.stringify({ id, model, text, out, rate: s.localRate || 1.05 }) + '\n');
    });
    return fs.readFileSync(out);
  },
};

/** One-time setup of the local voice: venv + piper-tts + Turkish voice. */
function installLocal(onProgress, pythonHint) {
  const py = pythonHint && fs.existsSync(pythonHint) ? pythonHint : 'python3';
  const venv = path.dirname(path.dirname(LOCAL_PY));
  const script = [
    'set -e',
    `mkdir -p "${VOICES_DIR}"`,
    `echo "Python ortamı hazırlanıyor…"`,
    `[ -x "${LOCAL_PY}" ] || "${py}" -m venv "${venv}"`,
    `echo "Piper indiriliyor…"`,
    `"${LOCAL_PY}" -m pip install -q --disable-pip-version-check piper-tts`,
    `echo "Türkçe ses indiriliyor (63 MB)…"`,
    `cd "${VOICES_DIR}"`,
    `[ -s tr_TR-dfki-medium.onnx ] || curl -sfL -o tr_TR-dfki-medium.onnx "${PIPER_VOICE_URL}.onnx"`,
    `[ -s tr_TR-dfki-medium.onnx.json ] || curl -sfL -o tr_TR-dfki-medium.onnx.json "${PIPER_VOICE_URL}.onnx.json"`,
    'echo "Hazır."',
  ].join('\n');
  return new Promise((resolve) => {
    const p = spawn('/bin/bash', ['-c', script], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: `${process.env.PATH}:/usr/bin:/opt/homebrew/bin:/usr/local/bin` } });
    let err = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (d) => d.split('\n').filter(Boolean).forEach((l) => onProgress && onProgress(l)));
    p.stderr.on('data', (d) => (err = (err + d).slice(-1500)));
    p.on('exit', (code) => resolve(code === 0 ? { ok: true } : { ok: false, error: err.trim().split('\n').pop() || `kod ${code}` }));
  });
}

const CLOUD = { elevenlabs: eleven, openai, local };

// ------------------------------------------------------------------ speaker

class Speaker extends EventEmitter {
  /**
   * @param {() => object} getSettings
   * @param {(provider: string) => string|null} getKey  decrypted API key
   */
  constructor(getSettings, getKey) {
    super();
    this.getSettings = getSettings || (() => ({}));
    this.getKey = getKey || (() => null);
    this.proc = null;
    this.token = 0;
    this.tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stajyer-tts-'));
    this.n = 0;
  }

  async speak(text, lang = 'auto') {
    this.stop();
    const token = ++this.token;
    const say = speakable(text);
    if (!say) return;
    const s = this.getSettings();
    const provider = s.ttsProvider || 'macos';
    const tr = lang === 'tr' || (lang === 'auto' && looksTurkish(say));
    if (provider !== 'macos' && CLOUD[provider]) {
      const key = provider === 'local' ? (local.available() ? 'local' : null) : this.getKey(provider);
      if (key) {
        try {
          return await this.speakCloud(CLOUD[provider], key, say, s, token);
        } catch (err) {
          if (token !== this.token) return;
          const name = { elevenlabs: 'ElevenLabs', openai: 'OpenAI', local: 'Yerel' }[provider];
          this.emit('error', `${name} sesi çalışmadı (${err.message}); macOS sesine geçtim.`);
        }
      } else if (provider === 'local') {
        this.emit('error', 'Yerel ses kurulu değil (Ayarlar → Konuşma sesi → Yerel sesi kur); macOS sesine geçtim.');
      } else {
        this.emit('error', 'Konuşma servisi için API anahtarı yok; macOS sesine geçtim.');
      }
    }
    if (token === this.token) await this.speakMac(say, tr, token);
  }

  async speakCloud(api, key, text, s, token) {
    const parts = chunks(text);
    let next = api.synth(key, parts[0], s);
    for (let i = 0; i < parts.length; i++) {
      const audio = await next;
      if (token !== this.token) return;
      next = i + 1 < parts.length ? api.synth(key, parts[i + 1], s) : null;
      if (next) next.catch(() => {}); // surfaced when awaited
      const file = path.join(this.tmp, `s${this.n++ % 6}.${api === local ? 'wav' : 'mp3'}`);
      fs.writeFileSync(file, audio);
      await this.play('/usr/bin/afplay', [file], token);
      if (token !== this.token) return;
    }
  }

  async speakMac(text, tr, token) {
    const voice = await pickMacVoice(tr);
    if (token !== this.token) return;
    await this.play('/usr/bin/say', voice ? ['-v', voice, '-r', '200', text] : ['-r', '200', text], token);
  }

  play(cmd, args, token) {
    return new Promise((resolve) => {
      if (token !== this.token) return resolve();
      const p = spawn(cmd, args, { stdio: 'ignore' });
      this.proc = p;
      p.on('exit', () => {
        if (this.proc === p) this.proc = null;
        resolve();
      });
      p.on('error', () => resolve());
    });
  }

  stop() {
    this.token++;
    if (this.proc) this.proc.kill();
    this.proc = null;
  }

  /** Voices/models for the settings screen. */
  async options(provider) {
    if (provider === 'macos') {
      const list = await loadMacVoices();
      return { voices: list.filter((v) => /^(tr_TR|en_US)$/.test(v.locale)).map((v) => ({ id: v.name, name: v.name, hint: v.locale })), models: [] };
    }
    if (provider === 'local') return { voices: localVoices(), models: [], installed: local.available() };
    const api = CLOUD[provider];
    const key = this.getKey(provider);
    if (!api || !key) return { voices: [], models: [], needsKey: true };
    const [voices, models] = await Promise.all([api.voices(key), api.models(key)]);
    return { voices, models };
  }
}

module.exports = { Speaker, speakable, chunks, installLocal, localAvailable: () => local.available() };

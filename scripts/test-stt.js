// Smoke test: discover the local Whisper setup and transcribe a TTS sample.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { Transcriber } = require('../src/main/transcriber');

execFileSync('say', ['-v', 'Yelda', '-o', '/tmp/halo-stt.aiff', 'Merhaba, bu Halo için bir ses testidir.']);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', '/tmp/halo-stt.aiff', '-ar', '16000', '-ac', '1', '-f', 'f32le', '/tmp/halo-stt.f32']);
const raw = fs.readFileSync('/tmp/halo-stt.f32');
const samples = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

const t = new Transcriber(() => ({ language: 'auto' }));
const t0 = Date.now();
t.warmup().then((st) => {
  console.log('backend:', st.label, `(ready in ${Date.now() - t0} ms)`);
  const t1 = Date.now();
  t.on('segment', (s) => { console.log(`segment (${Date.now() - t1} ms):`, s.text); t.dispose(); process.exit(0); });
  t.on('error', (e) => { console.error('error', e); process.exit(1); });
  t.push({ source: 'mic', samples, startedAt: Date.now() });
}).catch((e) => { console.error(e.message); process.exit(1); });

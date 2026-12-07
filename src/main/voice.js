// Spoken replies with the built-in macOS voices (offline, free): Yelda for Turkish.

const { spawn, execFile } = require('node:child_process');

let voices = null;
function loadVoices() {
  if (voices) return Promise.resolve(voices);
  return new Promise((resolve) =>
    execFile('/usr/bin/say', ['-v', '?'], (err, out) => {
      voices = err ? [] : out.split('\n').map((l) => ({ name: l.split(/\s{2,}|\s+(?=[a-z]{2}_[A-Z]{2})/)[0].trim(), locale: (l.match(/\b([a-z]{2}_[A-Z]{2})\b/) || [])[1] }));
      resolve(voices);
    }),
  );
}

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
    .slice(0, 900);
}

function looksTurkish(text) {
  return /[çğışöüÇĞİŞÖÜ]/.test(text) || /\b(ve|bir|bu|için|ile|değil|evet|hayır)\b/i.test(text);
}

class Speaker {
  constructor() {
    this.proc = null;
  }

  async speak(text, lang = 'auto') {
    this.stop();
    const say = speakable(text);
    if (!say) return;
    const list = await loadVoices();
    const tr = lang === 'tr' || (lang === 'auto' && looksTurkish(say));
    const want = tr ? 'tr_TR' : 'en_US';
    const voice = (list.find((v) => v.locale === want && /Yelda|Samantha|Ava|Zoe/.test(v.name)) || list.find((v) => v.locale === want) || {}).name;
    const args = voice ? ['-v', voice, '-r', '200', say] : ['-r', '200', say];
    this.proc = spawn('/usr/bin/say', args, { stdio: 'ignore' });
    this.proc.on('exit', () => (this.proc = null));
  }

  stop() {
    if (this.proc) this.proc.kill();
    this.proc = null;
  }
}

module.exports = { Speaker, speakable };

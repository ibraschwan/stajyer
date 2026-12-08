// Deterministic activity timeline (src/native/stajyer-watch.swift): app switches, window titles,
// browser URLs, clicked controls and how their state changed. In memory only, last 15 minutes.

const { spawn, execFile } = require('node:child_process');
const { copyPrebuilt } = require('./prebuilt');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'native', 'stajyer-watch.swift');
const KEEP_MS = 15 * 60 * 1000;

const ROLE_TR = {
  AXButton: 'düğme', AXLink: 'bağlantı', AXCheckBox: 'onay kutusu', AXRadioButton: 'seçenek', AXTab: 'sekme',
  AXMenuItem: 'menü öğesi', AXMenuBarItem: 'menü', AXPopUpButton: 'açılır liste', AXMenuButton: 'menü düğmesi',
  AXTextField: 'metin alanı', AXTextArea: 'metin alanı', AXSearchField: 'arama alanı', AXComboBox: 'kutu',
  AXSlider: 'kaydırıcı', AXCell: 'hücre', AXRow: 'satır', AXSwitch: 'anahtar', AXDisclosureTriangle: 'aç/kapa',
};
const STATE_TR = { on: 'açık', off: 'kapalı', mixed: 'karışık', selected: 'seçili', expanded: 'açılmış', collapsed: 'kapalı', disabled: 'pasif' };
const trState = (s) => (s ? s.split(',').map((x) => STATE_TR[x] || x).join(', ') : '');
const clock = (t) => new Date(t).toLocaleTimeString('tr-TR', { hour12: false });

function describe(e) {
  const role = ROLE_TR[e.role] || 'öğe';
  switch (e.type) {
    case 'app':
      return `${e.app} uygulamasına geçildi`;
    case 'window':
      return `${e.app} penceresi: “${e.title}”`;
    case 'url':
      return `Adres: ${e.url}`;
    case 'click':
      return `Tıklandı: ${role} “${e.name || '(adsız)'}”${e.state ? ` (${trState(e.state)})` : ''} — ${e.app}`;
    case 'state':
      return `“${e.name || role}”: ${trState(e.from) || '—'} → ${trState(e.to) || '—'}`;
    case 'focus':
      return `Yazı alanı seçildi: “${e.name || role}” — ${e.app}`;
    default:
      return null;
  }
}

class ActivityWatcher extends EventEmitter {
  constructor(binDir) {
    super();
    this.bin = path.join(binDir, 'stajyer-watch');
    this.proc = null;
    this.events = [];
    this.current = { app: null, title: null, url: null };
  }

  build() {
    let stale = true;
    try {
      stale = fs.statSync(this.bin).mtimeMs < fs.statSync(SOURCE).mtimeMs;
    } catch {
      /* missing */
    }
    if (!stale) return Promise.resolve();
    if (copyPrebuilt('stajyer-watch', this.bin)) return Promise.resolve();
    fs.mkdirSync(path.dirname(this.bin), { recursive: true });
    return new Promise((resolve, reject) =>
      execFile('/usr/bin/swiftc', ['-O', SOURCE, '-o', this.bin], { timeout: 180000 }, (err) => (err ? reject(err) : resolve())),
    );
  }

  async start() {
    if (this.proc) return;
    try {
      await this.build();
    } catch {
      return;
    }
    if (this.proc) return;
    const p = spawn(this.bin, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.proc = p;
    let buf = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        let e;
        try {
          e = JSON.parse(line);
        } catch {
          continue;
        }
        this.onEvent(e);
      }
    });
    p.on('exit', () => {
      if (this.proc === p) this.proc = null;
    });
  }

  onEvent(e) {
    if (e.type === 'ready' || e.type === 'error') return this.emit(e.type, e);
    if (e.type === 'app') this.current = { app: e.app, title: null, url: null };
    if (e.type === 'window') Object.assign(this.current, { app: e.app, title: e.title });
    if (e.type === 'url') Object.assign(this.current, { app: e.app, url: e.url });
    e.text = describe(e);
    if (!e.text) return;
    this.events.push(e);
    const cutoff = Date.now() - KEEP_MS;
    while (this.events.length && (this.events[0].t < cutoff || this.events.length > 400)) this.events.shift();
    this.emit('event', e);
  }

  running() {
    return !!this.proc;
  }

  /** Text block for the agent: what is on screen now + what the user just did. */
  context({ minutes = 5, max = 20 } = {}) {
    const since = Date.now() - minutes * 60 * 1000;
    const recent = this.events.filter((e) => e.t >= since).slice(-max);
    const c = this.current;
    const now = [c.app, c.title && `“${c.title}”`, c.url].filter(Boolean).join(' — ');
    const lines = recent.map((e) => `${clock(e.t)} ${e.text}`);
    return { now, lines };
  }

  list() {
    return this.events.slice(-150).map((e) => ({ t: e.t, type: e.type, text: e.text }));
  }

  stop() {
    if (this.proc) {
      try {
        this.proc.stdin.end();
      } catch {
        /* ignore */
      }
      this.proc.kill();
    }
    this.proc = null;
  }
}

module.exports = { ActivityWatcher };

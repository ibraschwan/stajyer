// Single-key hide/show: a lone (or double) tap of a modifier key, detected by the native
// helper in src/native/stajyer-keys.swift (compiled on first use with swiftc).

const { spawn, execFile } = require('node:child_process');
const { copyPrebuilt } = require('./prebuilt');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'native', 'stajyer-keys.swift');

class TapKey extends EventEmitter {
  constructor(binDir) {
    super();
    this.bin = path.join(binDir, 'stajyer-keys');
    this.proc = null;
    this.key = 'off'; // 'control' (either side) | 'control-right' | 'option-left' | … | 'fn' | 'off'
    this.mode = 'single'; // 'single' | 'double'
    this.lastTap = 0;
    this.state = 'off'; // off | building | waiting-permission | ready | error
  }

  needsBuild() {
    try {
      return fs.statSync(this.bin).mtimeMs < fs.statSync(SOURCE).mtimeMs;
    } catch {
      return true;
    }
  }

  build() {
    if (copyPrebuilt('stajyer-keys', this.bin)) return Promise.resolve();
    fs.mkdirSync(path.dirname(this.bin), { recursive: true });
    return new Promise((resolve, reject) => {
      execFile('/usr/bin/swiftc', ['-O', SOURCE, '-o', this.bin], { timeout: 120000 }, (err, _out, stderr) => {
        if (err) reject(new Error(`Tuş yardımcısı derlenemedi: ${(stderr || err.message).split('\n')[0]}`));
        else resolve();
      });
    });
  }

  matches(line) {
    // line: "tap:control:right"
    const [, key, side] = line.split(':');
    const [wantKey, wantSide] = this.key.split('-');
    return key === wantKey && (!wantSide || wantSide === side);
  }

  onTap(line) {
    if (!this.matches(line)) return;
    if (this.mode !== 'double') return this.emit('tap');
    const now = Date.now();
    if (now - this.lastTap < 450) {
      this.lastTap = 0;
      this.emit('tap');
    } else this.lastTap = now;
  }

  async setKey(key, mode = 'single') {
    this.mode = mode;
    this.key = key || 'off';
    if (this.key === 'off') return this.stop();
    if (this.proc) return;
    try {
      if (this.needsBuild()) {
        this.setState('building');
        await this.build();
      }
    } catch (err) {
      this.setState('error', err.message);
      return;
    }
    if (this.key === 'off' || this.proc) return;
    const proc = spawn(this.bin, [], { stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, STAJYER_KEYS_DEBUG: process.env.STAJYER_KEYS_DEBUG || '' } });
    this.proc = proc;
    let buf = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        // Only the helper's lifecycle goes to disk. Individual key presses are not written down
        // (the site promises nothing you type is recorded); STAJYER_KEYS_DEBUG=1 logs them for debugging.
        if (process.env.STAJYER_KEYS_DEBUG || !/^(down|up|dirty|tap):/.test(line)) this.log(line);
        if (line === 'ready') this.setState('ready');
        else if (line === 'permission:missing') this.setState('waiting-permission');
        else if (line.startsWith('error:')) this.setState('error', 'Klavye dinleyicisi başlatılamadı.');
        else if (line.startsWith('tap:')) this.onTap(line);
        else if (/^(down|up|dirty):/.test(line)) {
          const [ev, key, side] = line.split(':');
          this.emit('key', { ev, key, side });
        }
      }
    });
    proc.on('exit', () => {
      if (this.proc === proc) {
        this.proc = null;
        if (this.state !== 'off') this.setState('error', 'Klavye dinleyicisi kapandı.');
      }
    });
  }

  log(line) {
    try {
      fs.appendFileSync(path.join(path.dirname(this.bin), '..', 'stajyer-keys.log'), `${new Date().toISOString()} ${line}\n`);
    } catch {
      /* ignore */
    }
  }

  setState(state, message) {
    this.state = state;
    this.emit('state', { state, message });
  }

  stop() {
    if (this.proc) {
      const p = this.proc;
      this.proc = null;
      p.stdin.end();
      p.kill();
    }
    this.setState('off');
  }
}

module.exports = { TapKey };

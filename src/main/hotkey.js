// Single-key hide/show: a lone tap of Control or Fn, detected by the native
// helper in src/native/halo-keys.swift (compiled on first use with swiftc).

const { spawn, execFile } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'native', 'halo-keys.swift');

class TapKey extends EventEmitter {
  constructor(binDir) {
    super();
    this.bin = path.join(binDir, 'halo-keys');
    this.proc = null;
    this.key = 'off';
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
    fs.mkdirSync(path.dirname(this.bin), { recursive: true });
    return new Promise((resolve, reject) => {
      execFile('/usr/bin/swiftc', ['-O', SOURCE, '-o', this.bin], { timeout: 120000 }, (err, _out, stderr) => {
        if (err) reject(new Error(`Tuş yardımcısı derlenemedi: ${(stderr || err.message).split('\n')[0]}`));
        else resolve();
      });
    });
  }

  /** @param {'control'|'fn'|'off'} key */
  async setKey(key) {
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
    const proc = spawn(this.bin, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.proc = proc;
    let buf = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line === 'ready') this.setState('ready');
        else if (line === 'permission:missing') this.setState('waiting-permission');
        else if (line.startsWith('error:')) this.setState('error', 'Klavye dinleyicisi başlatılamadı.');
        else if (line.startsWith('tap:') && line.slice(4) === this.key) this.emit('tap');
      }
    });
    proc.on('exit', () => {
      if (this.proc === proc) {
        this.proc = null;
        if (this.state !== 'off') this.setState('error', 'Klavye dinleyicisi kapandı.');
      }
    });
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

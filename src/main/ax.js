// Snap rough points to real UI elements via the macOS Accessibility tree (src/native/stajyer-ax.swift,
// compiled with swiftc on first use). Needs the Accessibility permission; without it points stay as-is.

const { execFile } = require('node:child_process');
const { copyPrebuilt } = require('./prebuilt');
const fs = require('node:fs');
const path = require('node:path');
const { systemPreferences } = require('electron');

const SOURCE = path.join(__dirname, '..', 'native', 'stajyer-ax.swift');

class AxSnapper {
  constructor(binDir) {
    this.bin = path.join(binDir, 'stajyer-ax');
    this.building = null;
  }

  trusted(prompt = false) {
    if (process.platform !== 'darwin') return false;
    return systemPreferences.isTrustedAccessibilityClient(prompt);
  }

  ensureBuilt() {
    let stale = true;
    try {
      stale = fs.statSync(this.bin).mtimeMs < fs.statSync(SOURCE).mtimeMs;
    } catch {
      /* missing */
    }
    if (!stale) return Promise.resolve();
    if (copyPrebuilt('stajyer-ax', this.bin)) return Promise.resolve();
    if (!this.building) {
      fs.mkdirSync(path.dirname(this.bin), { recursive: true });
      this.building = new Promise((resolve, reject) =>
        execFile('/usr/bin/swiftc', ['-O', SOURCE, '-o', this.bin], { timeout: 180000 }, (err) => {
          this.building = null;
          if (err) reject(err);
          else resolve();
        }),
      );
    }
    return this.building;
  }

  /** @returns {Promise<{x:number,y:number,w?:number,h?:number,snapped:boolean,title?:string}>} */
  async snap(p) {
    if (!this.trusted(false)) return { ...p, snapped: false, reason: 'not-trusted' };
    try {
      await this.ensureBuilt();
    } catch {
      return { ...p, snapped: false, reason: 'build' };
    }
    return new Promise((resolve) => {
      execFile(this.bin, [String(p.x), String(p.y), p.label || '', ...(p.debug ? ['--debug'] : [])], { timeout: 1500 }, (err, stdout) => {
        try {
          const r = JSON.parse(stdout);
          if (r.ok) return resolve({ ...p, x: Math.round(r.x), y: Math.round(r.y), w: r.w, h: r.h, snapped: true, title: r.title, match: r.match, state: r.state, role: r.role, ...(p.debug ? { attrs: r.attrs } : {}) });
          resolve({ ...p, snapped: false, reason: r.reason });
        } catch {
          resolve({ ...p, snapped: false, reason: err ? err.message : 'parse' });
        }
      });
    });
  }
}

module.exports = { AxSnapper };

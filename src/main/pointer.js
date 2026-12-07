// Clicky-style pointing: a transparent, click-through window over the display the
// screenshot came from. The agent writes [POINT:x,y:label] (pixels in the screenshot);
// we map that to screen coordinates and fly an animated cursor there.

const { BrowserWindow, screen } = require('electron');
const path = require('node:path');

const POINT_RE = /\[POINT:\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*(?::\s*([^\]]*))?\]/g;

function parsePoints(text) {
  const out = [];
  for (const m of String(text || '').matchAll(POINT_RE)) out.push({ x: +m[1], y: +m[2], label: (m[3] || '').trim() });
  return out.slice(0, 5);
}

class PointerOverlay {
  constructor() {
    this.windows = new Map(); // displayId -> BrowserWindow
  }

  // Cover the whole display, menu bar included (macOS would push the window below it otherwise).
  place(w, display) {
    const want = display.bounds;
    w.setBounds(want);
    const got = w.getBounds();
    if (got.x !== want.x || got.y !== want.y) w.setPosition(want.x + (want.x - got.x), want.y + (want.y - got.y));
  }

  windowFor(display) {
    let w = this.windows.get(display.id);
    if (w && !w.isDestroyed()) {
      this.place(w, display);
      return w;
    }
    w = new BrowserWindow({
      ...display.bounds,
      enableLargerThanScreen: true,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      resizable: false,
      movable: false,
      focusable: false,
      skipTaskbar: true,
      show: false,
      webPreferences: { preload: path.join(__dirname, '..', 'pointer-preload.js'), contextIsolation: true, sandbox: true },
    });
    w.setIgnoreMouseEvents(true);
    w.setAlwaysOnTop(true, 'screen-saver', 1);
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    w.loadFile(path.join(__dirname, '..', 'renderer', 'pointer.html'));
    this.place(w, display);
    this.windows.set(display.id, w);
    return w;
  }

  /** Screenshot pixels → global screen points. */
  toScreen(points, shot) {
    const display = screen.getAllDisplays().find((d) => d.id === shot.displayId) || screen.getPrimaryDisplay();
    const sx = display.size.width / shot.width;
    const sy = display.size.height / shot.height;
    return points.map((p) => ({ x: Math.round(display.bounds.x + p.x * sx), y: Math.round(display.bounds.y + p.y * sy), label: p.label }));
  }

  /**
   * @param {{x:number,y:number,label:string,w?:number,h?:number}[]} points  global screen points
   * @param {{ persist?: boolean }} opts  persist: stay until done()/hide() (guided steps)
   */
  async show(points, opts = {}) {
    if (!points.length) return;
    const display = screen.getDisplayNearestPoint(points[0]);
    const w = this.windowFor(display);
    // Convert with where the window really is, not where we asked it to be.
    const origin = w.getBounds();
    const local = points.map((p) => ({ x: p.x - origin.x, y: p.y - origin.y, label: p.label, w: p.w, h: p.h }));
    const cursor = screen.getCursorScreenPoint();
    const from = { x: cursor.x - origin.x, y: cursor.y - origin.y };
    const send = () => {
      w.showInactive();
      w.webContents.send('pointer:show', { from, points: local, persist: !!opts.persist });
    };
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', send);
    else send();
    this.active = { w, origin };
    clearTimeout(this.hideTimer);
    if (!opts.persist) this.hideTimer = setTimeout(() => this.hide(), 4200 + local.length * 2600);
  }

  /** The user did this step: tick it off, then fade. */
  done(point) {
    if (!this.active || this.active.w.isDestroyed()) return;
    const { w, origin } = this.active;
    w.webContents.send('pointer:done', { x: point.x - origin.x, y: point.y - origin.y });
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hide(), 1400);
  }

  /** Demo used by onboarding: point at a spot given in screen coordinates. */
  demo(screenPoint, label) {
    this.show([{ x: screenPoint.x, y: screenPoint.y, label }]);
  }

  hide() {
    clearTimeout(this.hideTimer);
    for (const w of this.windows.values()) {
      if (w.isDestroyed()) continue;
      w.webContents.send('pointer:clear');
      w.hide();
    }
  }
}

module.exports = { PointerOverlay, parsePoints, POINT_RE };

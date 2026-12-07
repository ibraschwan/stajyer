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

  windowFor(display) {
    let w = this.windows.get(display.id);
    if (w && !w.isDestroyed()) {
      w.setBounds(display.bounds);
      return w;
    }
    w = new BrowserWindow({
      ...display.bounds,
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
    this.windows.set(display.id, w);
    return w;
  }

  /**
   * @param {{x:number,y:number,label:string}[]} points  in screenshot pixels
   * @param {{ displayId:number, width:number, height:number }} shot  screenshot geometry
   */
  async show(points, shot) {
    if (!points.length || !shot) return;
    const display = screen.getAllDisplays().find((d) => d.id === shot.displayId) || screen.getPrimaryDisplay();
    const sx = display.size.width / shot.width;
    const sy = display.size.height / shot.height;
    const local = points.map((p) => ({ x: Math.round(p.x * sx), y: Math.round(p.y * sy), label: p.label }));
    const cursor = screen.getCursorScreenPoint();
    const from = { x: cursor.x - display.bounds.x, y: cursor.y - display.bounds.y };
    const w = this.windowFor(display);
    const send = () => {
      w.showInactive();
      w.webContents.send('pointer:show', { from, points: local });
    };
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', send);
    else send();
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hide(), 4200 + local.length * 2600);
  }

  /** Demo used by onboarding: point at a spot given in screen coordinates. */
  demo(screenPoint, label) {
    const display = screen.getDisplayNearestPoint(screenPoint);
    this.show([{ x: screenPoint.x - display.bounds.x, y: screenPoint.y - display.bounds.y, label }], {
      displayId: display.id,
      width: display.size.width,
      height: display.size.height,
    });
  }

  hide() {
    for (const w of this.windows.values()) if (!w.isDestroyed()) w.hide();
  }
}

module.exports = { PointerOverlay, parsePoints, POINT_RE };

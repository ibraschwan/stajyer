// Text contrast (WCAG AA: 4.5:1, 3:1 for large text) on the site's surfaces: desktop + tour bar, island,
// Stajyer panel, Settings. Prints 'all pass' per surface, or the offenders.   electron scripts/check-contrast.js
const { app, BrowserWindow } = require('electron');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AUDIT = `(() => {
  const parse = (c) => { const m = c.match(/[\\d.]+/g); return m ? m.map(Number) : null; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (fg, bg) => { const a = fg.length > 3 ? fg[3] : 1; return [0,1,2].map(i => fg[i] * a + bg[i] * (1 - a)); };
  const bgOf = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (c && (c.length < 4 || c[3] > 0)) { st.push(c); if (c.length < 4 || c[3] >= 0.95) break; } } let bg = [28, 40, 110]; for (const c of st.reverse()) bg = blend(c, bg); return bg; };
  const res = {};
  for (const el of document.querySelectorAll('body *')) {
    if ([...el.childNodes].every(n => n.nodeType !== 3 || !n.textContent.trim()) || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < 0.6) continue;
    const fg = parse(cs.color); const bg = bgOf(el); const f = blend(fg, bg);
    const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 600;
    const need = size >= 24 || (size >= 18.6 && bold) ? 3 : 4.5;
    if (ratio < need) { const k = String(el.className || el.tagName).split(' ')[0] + ' ' + ratio.toFixed(2) + ' @' + size + 'px'; res[k] = res[k] || el.textContent.trim().slice(0, 30); }
  }
  return Object.entries(res).map(([k, v]) => k + ' "' + v + '"').join('\\n') || 'all pass';
})()`;
app.disableHardwareAcceleration();
app.whenReady().then(async () => { try {
  const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true } });
  await win.webContents.session.clearCache();
  await win.loadURL(new URL('/__x', process.env.SITE_URL || 'http://localhost:4174/').href).catch(() => {});
  await win.webContents.executeJavaScript(`localStorage.setItem('stajyer.lang','en'); sessionStorage.clear()`);
  await win.loadURL(process.env.SITE_URL || 'http://localhost:4174/');
  const js = (c) => win.webContents.executeJavaScript(c);
  await sleep(2500); console.log('== desktop + tour bar\n' + await js(AUDIT));
  await js(`document.querySelector('.tourbar button')?.click()`); await sleep(400);
  await js(`document.querySelector('.island').click()`); await sleep(500); console.log('== island\n' + await js(AUDIT));
  await js(`document.querySelector('[data-target="menubar-stajyer"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`); await sleep(400);
  console.log('== panel\n' + await js(AUDIT));
  await js(`document.querySelector('[data-target="pn-settings"]').click()`); await sleep(800);
  console.log('== settings\n' + await js(AUDIT));
  } catch (e) { console.log('ERR', e.message); } app.quit();
});

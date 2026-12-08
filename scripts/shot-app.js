// Offscreen screenshots of the settings window and the menu bar panel with a stubbed API (scripts/shot-app-preload.js).
//   npx electron scripts/shot-app.js [outDir]   -> outDir/app-settings-<page>.png, app-tray*.png
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const outDir = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('-') && a !== '.') || '.context');
const R = path.join(__dirname, '..', 'src', 'renderer');
const PAGES = ['general', 'shortcuts', 'appearance', 'agents', 'instructions', 'context', 'pointing', 'steps', 'meeting', 'permissions', 'privacy', 'about'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWin(width, height) {
  return new BrowserWindow({
    width,
    height,
    show: false,
    useContentSize: true,
    webPreferences: { offscreen: true, contextIsolation: false, sandbox: false, preload: path.join(__dirname, 'shot-app-preload.js') },
  });
}
async function save(win, name) {
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, name), img.toPNG());
  console.log('saved', name);
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const js = (win, code) => win.webContents.executeJavaScript(code);

  const w = makeWin(900, 640);
  await w.loadFile(path.join(R, 'prefs.html'));
  await wait(600);
  for (const p of PAGES) {
    await js(w, `window.__prefs.go(${JSON.stringify(p)})`);
    await wait(200);
    await save(w, `app-settings-${p}.png`);
    const h = await js(w, `document.getElementById('scroll').scrollHeight + 52`);
    if (h > 640) {
      w.setContentSize(900, Math.min(h, 3000));
      await wait(250);
      await save(w, `app-settings-${p}-full.png`);
      w.setContentSize(900, 640);
      await wait(150);
    }
  }
  await js(w, `window.__prefs.setQuery('mikrofon')`);
  await wait(200);
  await save(w, 'app-settings-search.png');
  w.setContentSize(760, 520); // minimum size
  await js(w, `window.__prefs.setQuery(''); window.__prefs.go('shortcuts')`);
  await wait(250);
  await save(w, 'app-settings-min.png');

  // A fresh Mac (no agent installed, no chats): the pages whose empty states matter.
  const n = makeWin(900, 640);
  await n.loadFile(path.join(R, 'prefs.html'), { query: { scenario: 'noagent' } });
  await wait(600);
  for (const p of ['general', 'agents', 'privacy']) {
    await js(n, `window.__prefs.go(${JSON.stringify(p)})`);
    await wait(200);
    await save(n, `app-settings-${p}-noagent.png`);
  }

  for (const scenario of ['', 'listening', 'noagent']) {
    const t = makeWin(340, 600);
    await t.loadFile(path.join(R, 'tray.html'), { query: { scenario } });
    await wait(500);
    const ph = await js(t, `document.getElementById('panel').offsetHeight`);
    t.setContentSize(340, ph);
    await wait(250);
    await save(t, `app-tray${scenario ? `-${scenario}` : ''}.png`);
  }
  app.quit();
});

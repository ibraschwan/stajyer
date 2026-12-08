// Renders assets/og.html (the 1200×630 link-preview card) to a PNG.   electron scripts/render-og.js web/public/og.png
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1200, height: 630, show: false, frame: false, useContentSize: true, webPreferences: { offscreen: true, zoomFactor: 1 } });
  await win.loadFile(path.join(__dirname, '..', 'assets', 'og.html'));
  await new Promise((r) => setTimeout(r, 700));
  const out = process.argv[process.argv.length - 1];
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, (await win.webContents.capturePage({ x: 0, y: 0, width: 1200, height: 630 })).resize({ width: 1200, height: 630 }).toPNG());
  app.quit();
});

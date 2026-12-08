// Renders assets/icon.svg to a 1024 px PNG (used by build-dist.sh).   electron scripts/render-icon.js out.png
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'icon.svg'), 'utf8').replace('<svg ', '<svg width="1024" height="1024" ');
  const win = new BrowserWindow({ width: 1024, height: 1024, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } });
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`));
  await new Promise((r) => setTimeout(r, 500));
  fs.writeFileSync(process.argv[process.argv.length - 1], (await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 })).toPNG());
  app.quit();
});

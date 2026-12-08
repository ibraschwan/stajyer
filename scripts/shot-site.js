// Full-page screenshots for review: electron scripts/shot-site.js <html file | https url> <out.png> [width] [waitMs]
// Renders offscreen at the given width, waits for animations to settle, captures the whole page.
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const [file, out, widthArg, waitArg] = process.argv.slice(2).filter((a) => !a.startsWith('--') && a !== '.');
const width = Number(widthArg) || 1440;
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width, height: 900, show: false, webPreferences: { offscreen: true } });
  await win.webContents.session.clearCache(); // never verify against a stale build
  if (/^https?:/.test(file)) await win.loadURL(file);
  else await win.loadFile(path.resolve(file));
  await new Promise((r) => setTimeout(r, Number(waitArg) || 2500));
  const h = await win.webContents.executeJavaScript('document.documentElement.scrollHeight');
  win.setContentSize(width, Math.min(h, 16000));
  await new Promise((r) => setTimeout(r, 800));
  const img = await win.webContents.capturePage();
  fs.writeFileSync(out, img.toPNG());
  console.log(`saved ${out} ${width}x${Math.min(h, 16000)}`);
  app.quit();
});

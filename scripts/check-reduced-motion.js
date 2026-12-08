// Reduced motion: the tour must not autoplay. REDUCE=1 electron scripts/check-reduced-motion.js
const { app, BrowserWindow } = require('electron');
if (process.env.REDUCE) app.commandLine.appendSwitch('force-prefers-reduced-motion');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true } });
  await win.webContents.session.clearCache();
  await win.loadURL('http://localhost:4174/');
  await new Promise(r => setTimeout(r, 3500));
  console.log('reduce=' + !!process.env.REDUCE, await win.webContents.executeJavaScript(`JSON.stringify({ mq: matchMedia('(prefers-reduced-motion: reduce)').matches, tourPlaying: !!document.querySelector('.tourbar'), notification: document.querySelector('.notif b')?.textContent || null })`));
  app.exit(0);
});

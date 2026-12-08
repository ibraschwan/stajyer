// Phone page: no horizontal overflow at 360 px (English). electron scripts/check-mobile.js
const { app, BrowserWindow } = require('electron');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 360, height: 780, show: false, webPreferences: { offscreen: true } });
  await win.webContents.session.clearCache();
  await win.loadURL('http://localhost:4174/__x').catch(() => {});
  await win.webContents.executeJavaScript(`localStorage.setItem('stajyer.lang','en')`);
  await win.loadURL('http://localhost:4174/');
  await new Promise(r => setTimeout(r, 1500));
  const info = await win.webContents.executeJavaScript(`JSON.stringify({ sw: document.documentElement.scrollWidth, vw: innerWidth, h: document.documentElement.scrollHeight, overflow: [...document.querySelectorAll('.mobile-root *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0,5).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)) })`);
  console.log(info);
  require('fs').writeFileSync('.context/m360-top.png', (await win.webContents.capturePage()).toPNG());
  app.quit();
});

// Browsers that block site data (Firefox "block all cookies", some policies) throw on localStorage /
// sessionStorage. The page must still load: island present, no uncaught errors.
//   electron scripts/check-nostorage.js   → {"island":true,"errors":0}
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true, contextIsolation: false, preload: path.join(__dirname, 'nostorage-preload.js') } });
    let errors = 0;
    win.webContents.on('console-message', (e) => e.level === 'error' && errors++);
    win.loadURL(process.env.SITE_URL || 'http://localhost:4174/').catch(() => {});
    await new Promise((r) => setTimeout(r, 4000));
    const island = await win.webContents.executeJavaScript(`!!document.querySelector('.island')`);
    console.log(JSON.stringify({ island, errors }));
  } catch (e) {
    console.log('ERR', e.message);
  }
  app.quit();
});

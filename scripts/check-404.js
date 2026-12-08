// The 404 page must show at once for a visitor whose language isn't Turkish (the home page's
// "hide until your language loads" script once left it blank for 1.5 s).   → {"visible":true,...}
const { app, BrowserWindow } = require('electron');
const SITE = process.env.SITE_URL || 'http://localhost:4174/';
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({ width: 1280, height: 800, show: false, webPreferences: { offscreen: true } });
    await win.webContents.session.clearCache();
    await win.loadURL(new URL('/__x', SITE).href).catch(() => {});
    await win.webContents.executeJavaScript(`localStorage.setItem('stajyer.lang','de')`);
    win.loadURL(new URL('/404.html', SITE).href).catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
    console.log(await win.webContents.executeJavaScript(`JSON.stringify({ visible: getComputedStyle(document.body).visibility === 'visible', heading: !!document.querySelector('h1') })`));
  } catch (e) {
    console.log('ERR', e.message);
  }
  app.quit();
});

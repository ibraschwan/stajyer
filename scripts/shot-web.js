// Plays a scenario on the Next.js site and saves a screenshot after each step.
// electron scripts/shot-web.js <url> <outPrefix>
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const [url, prefix] = process.argv.slice(2).filter((a) => !a.startsWith('--') && a !== '.');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true } });
  await win.loadURL(url);
  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(`${prefix}-${name}.png`, img.toPNG());
    console.log('saved', name);
  };
  await sleep(2200);
  await shot('1-load');
  // open the island and ask
  await js(`document.querySelector('.island').click()`);
  await sleep(600);
  await js(`(() => { const i = document.querySelector('.isl-input input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Tabloya grafik nasıl eklerim?'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(200);
  await js(`document.querySelector('.isl-input').requestSubmit()`);
  await sleep(3200);
  await shot('2-ask');
  await js(`document.querySelector('[data-target="ekle"]').click()`);
  await sleep(1600);
  await shot('3-step2');
  await js(`document.querySelector('[data-target="grafik"]').click()`);
  await sleep(700);
  await shot('4-done');
  app.quit();
});

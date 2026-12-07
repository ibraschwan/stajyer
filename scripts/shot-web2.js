// Second scenario: meeting, agents, about, download windows.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const [url, prefix] = process.argv.slice(2).filter((a) => !a.startsWith('--') && a !== '.');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true } });
  await win.loadURL(url);
  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => fs.writeFileSync(`${prefix}-${name}.png`, (await win.webContents.capturePage()).toPNG());
  const ask = async (q) => {
    await js(`document.querySelector('.island').click()`);
    await sleep(500);
    await js(`(() => { const i = document.querySelector('.isl-input input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(q)}); i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.isl-input').requestSubmit(); })()`);
    await sleep(3400);
  };
  await sleep(1800);
  await ask('Toplantıda ne yaparsın?');
  await js(`document.querySelector('[data-target="notlar"]').click()`);
  await sleep(1200);
  await shot('5-meeting');
  await ask('Hangi ajanlarla çalışırsın?');
  await shot('6-agents');
  await js(`document.querySelector('[data-target="icon-about"]').click()`);
  await sleep(1200);
  await shot('7-about');
  app.quit();
});

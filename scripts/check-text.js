// Every visible string in every language: no "undefined"/"null"/"NaN"/"[object", and no Turkish left
// over in the other eight. Opens the desktop, all windows, every Settings page, every panel tab and the
// Apple menu.   electron scripts/check-text.js   → one line per language: "<lang> clean" or the hits
const { app, BrowserWindow } = require('electron');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SITE = process.env.SITE_URL || 'http://localhost:4174/';
const BAD = /\b(undefined|null|NaN)\b|\[object |\$\{/;
const TURKISH = /[ğşıİĞŞ]/; // letters no other site language uses
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({ width: 1440, height: 900, show: false, webPreferences: { offscreen: true } });
    await win.webContents.session.clearCache();
    const js = (c) => win.webContents.executeJavaScript(c);
    for (const lang of ['tr', 'en', 'pt', 'es', 'de', 'fr', 'it', 'ja', 'zh']) {
      await win.loadURL(new URL('/__x', SITE).href).catch(() => {});
      await js(`localStorage.setItem('stajyer.lang','${lang}'); sessionStorage.setItem('stajyer.toured','1')`);
      await win.loadURL(SITE);
      await sleep(1500);
      const hits = new Set();
      const scan = async (where) => {
        const text = await js(
          `document.body.innerText + '\\n' + [...document.querySelectorAll('[title],[aria-label],input[placeholder]')].map((e) => [e.title, e.getAttribute('aria-label'), e.placeholder].filter(Boolean).join(' ')).join('\\n')`,
        );
        for (const line of text.split('\n')) {
          if (BAD.test(line)) hits.add(`${where}: ${line.trim().slice(0, 70)}`);
          if (lang !== 'tr' && TURKISH.test(line.replace(/Türkçe/g, ''))) hits.add(`${where} (Turkish): ${line.trim().slice(0, 70)}`);
        }
      };
      const down = (t) => js(`document.querySelector('[data-target="${t}"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
      await scan('desktop');
      for (const t of ['icon-settings', 'icon-download', 'icon-about', 'dock-sheets', 'dock-meeting']) {
        await js(`document.querySelector('[data-target="${t}"]')?.click()`);
        await sleep(450);
      }
      await scan('windows');
      for (const p of ['general', 'shortcuts', 'agents', 'instructions', 'screen', 'pointing', 'tracking', 'meeting', 'permissions', 'privacy']) {
        await js(`document.querySelector('[data-target="set-${p}"]')?.click()`);
        await sleep(180);
        await scan(`settings/${p}`);
      }
      await js(`document.querySelector('.sys-me')?.click()`);
      await sleep(180);
      await scan('settings/about');
      await down('menubar-stajyer');
      await sleep(300);
      for (const tab of ['ask', 'meeting', 'pointing', 'tracking', 'agent', 'keys']) {
        await js(`document.querySelector('[data-target="pn-${tab}"]')?.click()`);
        await sleep(150);
        await scan(`panel/${tab}`);
      }
      await down('menu-apple');
      await sleep(200);
      await scan('apple menu');
      await js(`document.querySelector('.island').click()`);
      await sleep(300);
      await scan('island');
      console.log(lang, hits.size ? [...hits].slice(0, 8).join(' || ') : 'clean');
    }
  } catch (e) {
    console.log('ERR', e.message);
  }
  app.quit();
});

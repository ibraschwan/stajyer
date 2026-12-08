// Screenshots of the stajyer.app site.  electron scripts/shot-tour.js <url> <outPrefix> [tour|ui] [lang]
//   tour: lets the self-playing demo run and captures it every few seconds
//   ui:   stops the tour and opens menus, the Stajyer panel and Settings pages
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const [url, prefix, mode = 'tour', lang] = process.argv.slice(2).filter((a) => !a.startsWith('--') && a !== '.');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: +(process.env.W || 1440), height: +(process.env.H || 900), show: false, webPreferences: { offscreen: true } });
  await win.webContents.session.clearCache(); // never verify against a stale build
  win.webContents.on('console-message', (e) => {
    const { level, message } = e;
    console.log('console:', level, String(message).slice(0, 300));
  });
  if (lang) {
    // set the language on a same-origin page that doesn't run the site (so no tour starts there)
    await win.loadURL(new URL('/__setlang__', url).href).catch(() => {});
    await win.webContents.executeJavaScript(`localStorage.setItem('stajyer.lang', '${lang}'); sessionStorage.clear()`);
  }
  await win.loadURL(url);
  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(`${prefix}-${name}.png`, img.toPNG());
    console.log('saved', name);
  };
  const t0 = Date.now();
  if (mode === 'tour') {
    for (const at of [3, 7, 11, 15, 19, 23, 28, 33, 38, 42, 46, 50, 55]) {
      await sleep(at * 1000 - (Date.now() - t0));
      const cap = await js(`document.querySelector('.tb-cap')?.textContent || '-'`);
      console.log(at, cap);
      await shot(`t${String(at).padStart(2, '0')}`);
    }
  } else if (mode === 'search') {
    // Settings search: which pages does each query leave in the sidebar?
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    await js(`document.querySelector('[data-target="dock-settings"]').click()`);
    await sleep(700);
    for (const q of (process.env.Q || 'mikrofon|erişilebilirlik|opus|kodlama|api|sürüm|codex|xyzzy').split('|')) {
      await js(`(() => { const i = document.querySelector('.sys-search input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(q)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      await sleep(300);
      const items = await js(`[...document.querySelectorAll('.sys-item')].map(b => b.textContent).join(', ') || document.querySelector('.sys-none')?.textContent`);
      const head = await js(`document.querySelector('.sys-top b')?.textContent`);
      console.log(`search "${q}" → [${items}] showing: ${head}`);
    }
    await shot('search');
  } else if (mode === 'ctrl') {
    // A lone Control tap hides/shows the island; Control+click must not.
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    await sleep(500);
    const op = () => js(`+getComputedStyle(document.querySelector('.island-slide')).opacity`);
    const key = (type) => win.webContents.sendInputEvent({ type, keyCode: 'Control' });
    key('keyDown'); key('keyUp');
    await sleep(900);
    console.log('tap → hidden:', (await op()) < 0.2);
    key('keyDown'); key('keyUp');
    await sleep(900);
    console.log('tap again → shown:', (await op()) > 0.9);
    key('keyDown');
    win.webContents.sendInputEvent({ type: 'mouseDown', x: 700, y: 500, button: 'left', clickCount: 1, modifiers: ['control'] });
    win.webContents.sendInputEvent({ type: 'mouseUp', x: 700, y: 500, button: 'left', clickCount: 1, modifiers: ['control'] });
    key('keyUp');
    await sleep(900);
    console.log('control+click → still shown:', (await op()) > 0.9);
  } else if (mode === 'about') {
    // The readable page inside the Mac: open it from the desktop icon and scroll through.
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    await js(`document.querySelector('[data-target="icon-about"]').click()`);
    await sleep(800);
    await shot('about-0');
    for (let k = 1; k <= 3; k++) {
      await js(`document.querySelector('.win-about .win-body').scrollBy(0, 480)`);
      await sleep(300);
      await shot(`about-${k}`);
    }
  } else if (mode === 'keys') {
    // Real keystrokes: ⌘⏎ looks at the screen, typing + Enter asks, Esc closes.
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    await sleep(500);
    const send = (keyCode, modifiers = []) => {
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers });
      if (keyCode.length === 1 || keyCode === 'Enter') win.webContents.sendInputEvent({ type: 'char', keyCode: keyCode === 'Enter' ? '\r' : keyCode, modifiers });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers });
    };
    send('Enter', ['meta']);
    await sleep(2500);
    console.log('⌘⏎ → look answer:', await js(`document.querySelector('.isl-q.auto') ? document.querySelector('.isl-a').textContent.slice(0, 60) : 'NONE'`));
    for (const ch of (process.env.TYPE || 'merhaba')) send(ch);
    await sleep(200);
    console.log('typed into island:', await js(`document.querySelector('.isl-input input')?.value`));
    send('Enter');
    await sleep(3500);
    console.log('Enter → answer:', await js(`(document.querySelector('.isl-q')?.textContent || '') + ' :: ' + document.querySelector('.isl-a')?.textContent.slice(0, 60) + ' :: input=' + document.querySelector('.isl-input input')?.value`));
    await shot('keys-asked');
    send('Escape');
    await sleep(600);
    console.log('Esc → island closed:', await js(`!document.querySelector('.island.open')`));
  } else if (mode === 'chips') {
    // A visitor's own path: each suggestion chip from a clean desktop; does the pointer find its target?
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    for (let c = 0; c < 4; c++) {
      await js(`document.querySelector('[data-target="menu-apple"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
      await sleep(150);
      await js(`[...document.querySelectorAll('.mi')].at(-1).click()`); // reset this demo
      await sleep(500);
      await js(`document.querySelector('.island').click()`);
      await sleep(500);
      const label = await js(`document.querySelector('[data-target="chip-${c}"]')?.textContent`);
      await js(`document.querySelector('[data-target="chip-${c}"]').click()`);
      await sleep(4500);
      const r = await js(`(() => { const b = document.querySelector('.pl-box'); const r = b?.getBoundingClientRect(); return b ? { label: b.textContent, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), inView: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight } : null })()`);
      console.log('chip', c, label, '→', JSON.stringify(r));
      await shot(`chip${c}`);
    }
  } else if (mode === 'stop') {
    // Stop the tour mid-scene (while listening, then while the island is hidden) and check nothing is left behind.
    const waitFor = async (cond, ms = 90000) => {
      for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await js(cond)) return true;
      return false;
    };
    const stop = () => js(`document.querySelector('.tourbar button').click()`);
    console.log('listening seen:', await waitFor(`!!document.querySelector('.isl-heard span:not(.dim):not(.isl-bars)')`));
    await stop();
    await sleep(800);
    console.log('after stop while talking → draft empty:', await js(`(document.querySelector('.isl-input input')?.value ?? '') === '' && !document.querySelector('.isl-heard')`));
    await shot('stop-talk');
    await js(`document.querySelector('[data-target="menu-apple"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
    await sleep(200);
    await js(`[...document.querySelectorAll('.mi')].find(b => b.textContent.match(/Demoyu izle|Watch the demo/)).click()`);
    console.log('hidden seen:', await waitFor(`getComputedStyle(document.querySelector('.island-slide')).opacity < 0.2`));
    await stop();
    await sleep(1200);
    console.log('after stop while hidden → island visible:', await js(`getComputedStyle(document.querySelector('.island-slide')).opacity > 0.9`));
    await shot('stop-hidden');
  } else {
    // a real-looking pointerdown can't be synthesized as trusted, so stop the tour via its button
    for (let i = 0; i < 40 && !(await js(`!!document.querySelector('.tourbar button')`)); i++) await sleep(100);
    await js(`document.querySelector('.tourbar button')?.click()`);
    await sleep(300);
    await js(`[...document.querySelectorAll('.notif-actions button')].pop()?.click()`); // close a leftover notification
    await sleep(600);
    const down = (sel) => js(`document.querySelector('${sel}').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
    await down('[data-target="menu-apple"]');
    await sleep(300);
    await js(`[...document.querySelectorAll('.mi-wrap')].find(w => w.textContent.match(/Dil|Language|Idioma|Sprache|Langue|Lingua|言語|语言/))?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))`);
    await sleep(300);
    await shot('1-apple');
    await down('[data-target="menu-apple"]');
    await down('[data-target="menubar-lang"]');
    await sleep(300);
    await shot('2-lang');
    await down('[data-target="menubar-lang"]');
    await down('[data-target="menubar-stajyer"]');
    await sleep(400);
    await shot('3-panel');
    await js(`document.querySelector('[data-target="pn-tracking"]').click()`);
    await sleep(300);
    await shot('4-panel-track');
    await js(`document.querySelector('[data-target="pn-settings"]').click()`);
    await sleep(900);
    await shot('5-settings-general');
    for (const p of ['shortcuts', 'agents', 'instructions', 'permissions', 'tracking', 'about']) {
      await js(p === 'about' ? `document.querySelector('.sys-me').click()` : `document.querySelector('[data-target="set-${p}"]').click()`);
      await sleep(500);
      await shot(`6-settings-${p}`);
    }
    await down('[data-target="menu-window"]');
    await sleep(300);
    await shot('7-window-menu');
  }
  app.quit();
});

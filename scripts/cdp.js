// Drive the running Stajyer app over the Chrome DevTools Protocol (launch it with --remote-debugging-port=9333).
//   node scripts/cdp.js list
//   node scripts/cdp.js eval <url-substring> "<js expression>"
//   node scripts/cdp.js shot <url-substring> out.png
//   node scripts/cdp.js console <url-substring> [seconds]   -> prints console messages and exceptions
const fs = require('node:fs');
const PORT = process.env.CDP_PORT || 9333;
const [cmd, match, arg, arg2] = process.argv.slice(2);

async function targets() {
  return (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
}
async function connect(sub) {
  const t = (await targets()).find((x) => x.type === 'page' && x.url.includes(sub));
  if (!t) throw new Error(`no page matching ${sub}`);
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) (pending.get(d.id)(d), pending.delete(d.id));
    else listeners.forEach((f) => f(d));
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  return { send, on: (f) => listeners.push(f), close: () => ws.close(), url: t.url };
}

(async () => {
  if (cmd === 'list') {
    for (const t of await targets()) console.log(t.type, t.url, t.title);
    return;
  }
  const c = await connect(match);
  if (cmd === 'eval') {
    const r = await c.send('Runtime.evaluate', { expression: arg, awaitPromise: true, returnByValue: true });
    console.log(JSON.stringify(r.result.result?.value ?? r.result.exceptionDetails?.exception?.description ?? r.result, null, 1));
  } else if (cmd === 'shot') {
    const r = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(arg, Buffer.from(r.result.data, 'base64'));
    console.log('saved', arg);
  } else if (cmd === 'console') {
    await c.send('Runtime.enable');
    c.on((d) => {
      if (d.method === 'Runtime.consoleAPICalled') console.log(`[${d.params.type}]`, d.params.args.map((a) => a.value ?? a.description).join(' '));
      if (d.method === 'Runtime.exceptionThrown') console.log('[exception]', d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    });
    await new Promise((r) => setTimeout(r, (Number(arg) || 5) * 1000));
  }
  c.close();
})().catch((e) => { console.error(e.message); process.exit(1); });

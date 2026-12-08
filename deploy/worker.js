// stajyer.app: serves the static site (web/out) and the download (download/Stajyer.dmg) from R2.
// "/" → index.html, "/x/" → x/index.html, "/x" → x.html or x/index.html, else 404.html with status 404.
// Also: GET /api/stars (GitHub star count, cached), POST /api/e (event beacon) and cookieless
// analytics in D1 (page views and downloads are counted here, server-side; see schema.sql).
const REPO = 'ibraschwan/stajyer';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === 'www.stajyer.app') return Response.redirect(`https://stajyer.app${url.pathname}${url.search}`, 301);
    if (url.pathname === '/api/stars') return stars(ctx);
    if (url.pathname === '/api/e') return beacon(request, env, ctx);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

    let path = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (path.includes('..')) return new Response('Bad Request', { status: 400 });
    const tries = path === '' ? ['index.html'] : path.endsWith('/') ? [`${path}index.html`] : /\.[a-z0-9]+$/i.test(path) ? [path] : [`${path}.html`, `${path}/index.html`];

    for (const key of tries) {
      const obj = await env.BUCKET.get(key, { range: request.headers, onlyIf: request.headers });
      if (!obj) continue;
      if (request.method === 'GET') {
        if (key.endsWith('.html') && isPageLoad(request)) log(env, ctx, request, 'view', '/' + path);
        else if (key.startsWith('download/') && /^(bytes=0-)?$/.test(request.headers.get('range') || '')) log(env, ctx, request, 'download', '/' + key, 'file');
      }
      return respond(obj, key, request, 200);
    }
    const nf = await env.BUCKET.get('404.html');
    if (nf && request.method === 'GET' && isPageLoad(request)) log(env, ctx, request, 'view', '/' + path, '404');
    return nf ? respond(nf, '404.html', request, 404) : new Response('Not Found', { status: 404 });
  },
};

function respond(obj, key, request, status) {
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag);
  h.set('accept-ranges', 'bytes');
  h.set('x-content-type-options', 'nosniff');
  if (key.startsWith('_next/static/')) h.set('cache-control', 'public, max-age=31536000, immutable');
  else if (key.startsWith('download/')) {
    h.set('cache-control', 'public, max-age=300');
    h.set('content-disposition', `attachment; filename="${key.split('/').pop()}"`);
  } else h.set('cache-control', 'public, max-age=0, must-revalidate');
  // Revalidation: same ETag → 304 (R2 may also return a body-less object when onlyIf matched).
  if (status === 200 && (request.headers.get('if-none-match') === obj.httpEtag || !obj.body)) return new Response(null, { status: 304, headers: h });
  // R2 reports a range even for whole-object reads; answer 206 only when the client asked for one.
  if (obj.range && status === 200 && request.headers.has('range')) {
    const r = obj.range;
    const start = r.offset ?? (r.suffix != null ? obj.size - r.suffix : 0);
    const len = r.length ?? (r.suffix ?? obj.size - start);
    h.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
    h.set('content-length', String(len));
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers: h });
  }
  h.set('content-length', String(obj.size));
  return new Response(request.method === 'HEAD' ? null : obj.body, { status, headers: h });
}

// ---------------------------------------------------------------- GitHub stars

async function stars(ctx) {
  const cache = caches.default;
  const key = new Request('https://stajyer.app/api/stars');
  const hit = await cache.match(key);
  if (hit) return hit;
  let n = null;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { 'user-agent': 'stajyer.app', accept: 'application/vnd.github+json' } });
    if (r.ok) n = (await r.json()).stargazers_count ?? null;
  } catch {}
  const res = new Response(JSON.stringify({ stars: n }), {
    headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${n === null ? 60 : 600}` },
  });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// ---------------------------------------------------------------- analytics

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|slack|preview|curl|wget|python|httpclient|headless|lighthouse|monitor|fetch/i;

function isPageLoad(request) {
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return false;
  if (request.headers.get('sec-purpose')?.includes('prefetch') || request.headers.get('purpose') === 'prefetch') return false;
  const dest = request.headers.get('sec-fetch-dest');
  return dest ? dest === 'document' : (request.headers.get('accept') || '').includes('text/html');
}

async function beacon(request, env, ctx) {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
  const ua = request.headers.get('user-agent') || '';
  try {
    const text = await request.text();
    if (text.length < 1024 && !BOT.test(ua)) {
      const { e, d, l } = JSON.parse(text);
      if (typeof e === 'string' && /^[a-z][a-z-]{0,19}$/.test(e)) log(env, ctx, request, e, null, String(d || '').slice(0, 80), String(l || '').slice(0, 8));
    }
  } catch {}
  return new Response(null, { status: 204 });
}

function log(env, ctx, request, kind, path, detail = null, lang = null) {
  if (!env.DB) return;
  ctx.waitUntil(
    (async () => {
      const now = new Date();
      const day = now.toISOString().slice(0, 10);
      const ua = request.headers.get('user-agent') || '';
      const url = new URL(request.url);
      let ref = url.searchParams.get('utm_source') || url.searchParams.get('ref');
      if (!ref) {
        try {
          const h = new URL(request.headers.get('referer') || '').hostname.replace(/^www\./, '');
          if (h && h !== 'stajyer.app') ref = h;
        } catch {}
      }
      const ip = request.headers.get('cf-connecting-ip') || '';
      const raw = new TextEncoder().encode(`${env.SALT || 'stajyer'}|${day}|${ip}|${ua}`);
      const vid = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
      lang ||= (request.headers.get('accept-language') || '').split(/[,;-]/)[0].toLowerCase().slice(0, 8) || null;
      const device = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'mobile' : 'desktop';
      const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'other';
      const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'other';
      await env.DB.prepare('INSERT INTO events (ts, day, kind, path, detail, ref, country, lang, device, browser, os, vid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(now.getTime(), day, kind, path, detail, ref ? ref.slice(0, 60) : null, request.cf?.country || null, lang, device, browser, os, vid)
        .run();
    })().catch(() => {}),
  );
}

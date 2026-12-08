// stajyer.app: serves the static site (web/out) and the download (download/Stajyer.dmg) from R2.
// "/" → index.html, "/x/" → x/index.html, "/x" → x.html or x/index.html, else 404.html with status 404.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.stajyer.app') return Response.redirect(`https://stajyer.app${url.pathname}${url.search}`, 301);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

    let path = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (path.includes('..')) return new Response('Bad Request', { status: 400 });
    const tries = path === '' ? ['index.html'] : path.endsWith('/') ? [`${path}index.html`] : /\.[a-z0-9]+$/i.test(path) ? [path] : [`${path}.html`, `${path}/index.html`];

    for (const key of tries) {
      const obj = await env.BUCKET.get(key, { range: request.headers, onlyIf: request.headers });
      if (!obj) continue;
      return respond(obj, key, request, 200);
    }
    const nf = await env.BUCKET.get('404.html');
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

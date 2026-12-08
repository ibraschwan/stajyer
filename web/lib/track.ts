// Cookieless, anonymous event beacons for stajyer.app's own analytics (Cloudflare worker → D1).
// Only on the real site: in dev or a local preview there's no /api endpoint, and nothing is sent.
const LIVE = typeof location !== 'undefined' && /(^|\.)stajyer\.app$/.test(location.hostname);

export function track(event: string, detail = '') {
  if (!LIVE) return;
  try {
    const body = JSON.stringify({ e: event, d: detail.slice(0, 80), l: document.documentElement.lang || '' });
    if (!navigator.sendBeacon?.('/api/e', new Blob([body], { type: 'application/json' })))
      fetch('/api/e', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
  } catch {}
}

let stars: Promise<number | null> | null = null;
/** GitHub star count, fetched once per page through the worker (cached there for 10 minutes). */
export function starCount(): Promise<number | null> {
  if (!LIVE) return Promise.resolve(null);
  stars ??= fetch('/api/stars')
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (typeof j?.stars === 'number' ? j.stars : null))
    .catch(() => null);
  return stars;
}

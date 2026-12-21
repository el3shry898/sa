// سَنَد — service worker
// الصفحات: شبكة أولاً (ومفيش نسخة قديمة بتتقدم لو النت شغال)، ولو مفيش نت بنرجّع آخر نسخة أو رسالة قصيرة.
// الملفات الثابتة (CSS/JS/صور): كاش سريع مع تحديث في الخلفية.
const VERSION = 'sanad-v2';
const PAGES = VERSION + '-pages';
const STATIC = VERSION + '-static';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const cache = await caches.open(PAGES);
          cache.put(req, res.clone());
        }
        return res;
      } catch (e) {
        const cache = await caches.open(PAGES);
        const hit = await cache.match(req);
        if (hit) return hit;
        return new Response(
          '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
          + '<meta name="viewport" content="width=device-width, initial-scale=1"><title>مفيش إنترنت</title>'
          + '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f9fd;'
          + 'font-family:Cairo,system-ui,sans-serif;color:#14264b;padding:24px;text-align:center}'
          + '.c{max-width:420px;background:#fff;border:1px solid #d6e0f0;border-radius:16px;padding:26px 20px}'
          + 'h1{font-size:1.2rem;margin:0 0 8px}p{color:#5b6b86;margin:0;line-height:1.8}</style></head><body>'
          + '<div class="c"><h1>مفيش اتصال بالإنترنت</h1><p>اتأكد من الشبكة وجرّب تاني.</p></div></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
        );
      }
    })());
    return;
  }

  if (/\.(css|js|png|jpe?g|webp|gif|svg|ico|woff2?)$/.test(url.pathname)) {
    // شبكة أولاً: أي تحديث بيوصل من أول تحميل، والكاش بس لو مفيش نت
    event.respondWith((async () => {
      const cache = await caches.open(STATIC);
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (e) {
        const hit = await cache.match(req);
        if (hit) return hit;
        throw e;
      }
    })());
  }
});

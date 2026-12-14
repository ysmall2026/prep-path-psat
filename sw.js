/* Prep Path offline support. Change VERSION whenever index.html is replaced. */
const VERSION = 'prep-path-2026-12-13.2';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    /* newest copy when online, saved copy when offline or slow */
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try { const res = await Promise.race([fetch(req), timeout(4000)]); if (res && res.ok) cache.put(req, res.clone()); return res; }
      catch (err) { return (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error()); }
    })());
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION), hit = await cache.match(req); if (hit) return hit;
      try { const res = await fetch(req); cache.put(req, res.clone()); return res; } catch (err) { return Response.error(); }
    })());
  }
});

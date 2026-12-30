const CACHE_NAME = 'ons-quran-ios-v1';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Keep the app shell available offline; refresh it when online.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      try { const fresh = await fetch(req); if (fresh.ok) cache.put(req, fresh.clone()); return fresh; }
      catch (e) { return cached || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error()); }
    })());
    return;
  }
  // Cache Quran catalogue/text API responses and CORS-readable resources when possible.
  if (url.hostname === 'api.alquran.cloud' || url.hostname === 'mp3quran.net' || url.hostname.endsWith('wikimedia.org') || url.hostname.includes('googleapis.com')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME + '-remote');
      try { const fresh = await fetch(req); if (fresh.ok && (fresh.type === 'cors' || fresh.type === 'basic')) cache.put(req, fresh.clone()); return fresh; }
      catch (e) { return (await cache.match(req)) || Response.error(); }
    })());
  }
});

// Service worker mínimo: guarda a "casca" do app para abrir sem internet. A API nunca é cacheada.
// Os caminhos são relativos ao escopo, para funcionar tanto na raiz (/) quanto no GitHub Pages (/medieval-idle-clt/).
const CACHE = 'medieval-idle-clt-v3';
const BASE = new URL('./', self.location).pathname;
const SHELL = ['./', 'favicon.svg', 'manifest.webmanifest', 'app-icon-192.png', 'app-icon-512.png'].map((p) => new URL(p, self.location).href);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(BASE + 'api/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match(SHELL[0]))),
  );
});

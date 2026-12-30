const CACHE = 'familyhub-25774e4a5df4';
const FILES = ['./', 'index.html', 'guide.js', 'visuals.js', 'diagrams.js', 'app.js', 'kit.js', 'pics.js', 'owner.js', 'data.json', 'manifest.json', 'icon.png', 'icon-192.png', 'pit-toilet.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin !== location.origin) return;
  // The family's content is fetched fresh when there is internet, so an owner's update arrives.
  if (e.request.url.endsWith('data.json')) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', signal: AbortSignal.timeout(6000) })
      .then(r => { if (!r.ok) throw 0; const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

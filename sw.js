// Мгновенное открытие из кэша + тихое обновление в фоне (без белого экрана на iOS/PWA).
const CACHE = 'sprint-v5';
const FILES = ['./', 'index.html', 'sync.js', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  const own = new URL(e.request.url).origin === self.location.origin;
  if (!own) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('index.html', { ignoreSearch: true }).then(cached => {
        const fresh = fetch(e.request)
          .then(r => {
            if (r && r.ok) {
              const copy = r.clone();
              caches.open(CACHE).then(c => c.put('index.html', copy)).catch(() => {});
            }
            return r;
          })
          .catch(() => cached);
        return cached || fresh;
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      const fresh = fetch(e.request)
        .then(r => {
          if (r && r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
          }
          return r;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});

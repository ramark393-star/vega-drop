/* VegaDrop Service Worker v3-20261220 — Made in India, Andhra Pradesh */
const CACHE_NAME = 'vega-drop-v3-20261220';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/customer.html',
  '/rider.html',
  '/shop.html',
  '/admin.html',
  '/support.html',
  '/support-admin.html',
  '/fleet.html',
  '/assets/vega-theme.css',
  '/assets/vega-core.js',
  '/vega-core.js',
  '/offline.html',
  '/manifest-customer.webmanifest',
  '/manifest-rider.webmanifest',
  '/manifest-shop.webmanifest',
  '/manifest-admin.webmanifest',
  '/manifest-support.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (
    url.hostname.includes('firebaseio.com') ||
    url.pathname.startsWith('/.well-known/') ||
    req.destination === 'audio'
  ) {
    return;
  }

  if (
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match('/offline.html'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        return res;
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/rider.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});

const CACHE = 'dt-v136';
const SHELL = ['./', './index.html', './app.js?v=136', './style.css?v=136', './manifest.webmanifest', './icons/icon-fawry-192.png?v=96', './icons/icon-fawry-512.png?v=96'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/rest/v1/') >= 0 || url.pathname.indexOf('/auth/v1/') >= 0) return;
  event.respondWith(
    fetch(event.request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match(event.request).then((hit) => hit || caches.match('./index.html')))
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch {}
  const title = payload.title || 'المهام اليومية';
  const body = payload.body || '';
  const opts = {
    body,
    dir: 'rtl',
    lang: 'ar',
    icon: './icons/icon-fawry-192.png?v=96',
    badge: './icons/icon-fawry-192.png?v=96',
    tag: payload.tag || ('dt-' + Date.now()),
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: payload.vibrate || [400, 200, 400, 200, 800],
    timestamp: Date.now(),
    data: { url: payload.url || './' },
  };
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, opts),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: 'push' }))),
  ]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const client of list) { if ('focus' in client) return client.focus(); }
    return clients.openWindow(event.notification.data?.url || './');
  }));
});

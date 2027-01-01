// Always ask the server for the newest files; unchanged ones are not downloaded again
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  if (e.request.method === 'GET' && url.startsWith(self.location.origin))
    e.respondWith(fetch(url, { cache: 'no-cache' }));
});

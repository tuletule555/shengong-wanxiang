const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope).href;
const cachePrefix = 'shengong-wanxiang:' + scope.pathname + ':';
const cacheName = cachePrefix + RELEASE_ID;

self.addEventListener('install', (event) => {
  const requests = PRECACHE_FILES.map((path) =>
    new Request(new URL(path, scope), { cache: 'reload' })
  );
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) {
    return;
  }

  const path = url.pathname.slice(scope.pathname.length);
  if (request.mode === 'navigate' && (path === '' || path === 'index.html')) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch {
        // The installed shell is available when the network is unavailable.
      }
      const cache = await caches.open(cacheName);
      return (await cache.match(shell)) || Response.error();
    })());
    return;
  }

  if (!PRECACHE_FILES.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(request, { ignoreSearch: true })) || fetch(request);
  })());
});

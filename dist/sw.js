const RELEASE_ID = "dfa7bd46c54892a3";
const PRECACHE_FILES = ["assets-bundle/index-CQSn5JyG.css","assets-bundle/index-Q5SOFJRD.js","assets/bg/blackmarket_bg.webp","assets/bg/chamber_bg.webp","assets/bg/cining_bg.webp","assets/bg/garden_bg.webp","assets/bg/hospital_bg.webp","assets/bg/map_bg.webp","assets/bg/observatory_bg.webp","assets/bg/palace_hall_bg.webp","assets/bg/submap_palace_bg.webp","assets/bg/submap_street_bg.webp","assets/bg/title_bg.webp","assets/heads/child_boy_head.webp","assets/heads/child_girl_head.webp","assets/heads/dowager_head.webp","assets/heads/emperor_head.png","assets/heads/emperor_head.webp","assets/heads/hero_f10_head.webp","assets/heads/hero_f11_head.webp","assets/heads/hero_f12_head.webp","assets/heads/hero_f13_head.webp","assets/heads/hero_f14_head.webp","assets/heads/hero_f15_head.webp","assets/heads/hero_f16_head.webp","assets/heads/hero_f17_head.webp","assets/heads/hero_f18_head.webp","assets/heads/hero_f19_head.png","assets/heads/hero_f19_head.webp","assets/heads/hero_f1_head.webp","assets/heads/hero_f20_head.png","assets/heads/hero_f20_head.webp","assets/heads/hero_f21_head.webp","assets/heads/hero_f22_head.webp","assets/heads/hero_f23_head.webp","assets/heads/hero_f24_head.png","assets/heads/hero_f24_head.webp","assets/heads/hero_f2_head.webp","assets/heads/hero_f3_head.webp","assets/heads/hero_f4_head.webp","assets/heads/hero_f5_head.webp","assets/heads/hero_f6_head.webp","assets/heads/hero_f7_head.webp","assets/heads/hero_f8_head.webp","assets/heads/hero_f9_head.webp","assets/heads/hero_f_elder_head.webp","assets/heads/hero_f_empress_head.webp","assets/heads/hero_f_mature_head.webp","assets/heads/hero_m10_head.webp","assets/heads/hero_m11_head.webp","assets/heads/hero_m12_head.webp","assets/heads/hero_m13_head.webp","assets/heads/hero_m14_head.png","assets/heads/hero_m14_head.webp","assets/heads/hero_m15_head.png","assets/heads/hero_m15_head.webp","assets/heads/hero_m16_head.webp","assets/heads/hero_m17_head.webp","assets/heads/hero_m18_head.webp","assets/heads/hero_m19_head.webp","assets/heads/hero_m1_head.webp","assets/heads/hero_m20_head.webp","assets/heads/hero_m21_head.webp","assets/heads/hero_m22_head.webp","assets/heads/hero_m2_head.png","assets/heads/hero_m2_head.webp","assets/heads/hero_m3_head.webp","assets/heads/hero_m4_head.webp","assets/heads/hero_m5_head.webp","assets/heads/hero_m6_head.webp","assets/heads/hero_m7_head.webp","assets/heads/hero_m8_head.webp","assets/heads/hero_m9_head.webp","assets/heads/hua_head.webp","assets/heads/lu_head.webp","assets/heads/maid_qingdai_head.webp","assets/heads/queen_head.webp","assets/heads/rom_actor_head.webp","assets/heads/rom_concubine_head.webp","assets/heads/rom_hostage_head.webp","assets/heads/rom_master_head.webp","assets/heads/rom_minister_head.webp","assets/heads/rom_prince_head.webp","assets/heads/wen_head.webp","assets/sprites/child_boy.webp","assets/sprites/child_girl.webp","assets/sprites/dowager.webp","assets/sprites/emperor.png","assets/sprites/emperor.webp","assets/sprites/hero_f1.webp","assets/sprites/hero_f10.webp","assets/sprites/hero_f11.webp","assets/sprites/hero_f12.webp","assets/sprites/hero_f13.webp","assets/sprites/hero_f14.webp","assets/sprites/hero_f15.webp","assets/sprites/hero_f16.webp","assets/sprites/hero_f17.webp","assets/sprites/hero_f18.webp","assets/sprites/hero_f19.png","assets/sprites/hero_f19.webp","assets/sprites/hero_f2.webp","assets/sprites/hero_f20.png","assets/sprites/hero_f20.webp","assets/sprites/hero_f21.webp","assets/sprites/hero_f22.webp","assets/sprites/hero_f23.webp","assets/sprites/hero_f24.png","assets/sprites/hero_f24.webp","assets/sprites/hero_f3.webp","assets/sprites/hero_f4.webp","assets/sprites/hero_f5.webp","assets/sprites/hero_f6.webp","assets/sprites/hero_f7.webp","assets/sprites/hero_f8.webp","assets/sprites/hero_f9.webp","assets/sprites/hero_f_elder.webp","assets/sprites/hero_f_empress.webp","assets/sprites/hero_f_mature.webp","assets/sprites/hero_m1.webp","assets/sprites/hero_m10.webp","assets/sprites/hero_m11.webp","assets/sprites/hero_m12.webp","assets/sprites/hero_m13.webp","assets/sprites/hero_m14.png","assets/sprites/hero_m14.webp","assets/sprites/hero_m15.png","assets/sprites/hero_m15.webp","assets/sprites/hero_m16.webp","assets/sprites/hero_m17.webp","assets/sprites/hero_m18.webp","assets/sprites/hero_m19.webp","assets/sprites/hero_m2.png","assets/sprites/hero_m2.webp","assets/sprites/hero_m20.webp","assets/sprites/hero_m21.webp","assets/sprites/hero_m22.webp","assets/sprites/hero_m3.webp","assets/sprites/hero_m4.webp","assets/sprites/hero_m5.webp","assets/sprites/hero_m6.webp","assets/sprites/hero_m7.webp","assets/sprites/hero_m8.webp","assets/sprites/hero_m9.webp","assets/sprites/hua.webp","assets/sprites/lu.webp","assets/sprites/maid_qingdai.webp","assets/sprites/queen.webp","assets/sprites/rom_actor.webp","assets/sprites/rom_concubine.webp","assets/sprites/rom_hostage.webp","assets/sprites/rom_master.webp","assets/sprites/rom_minister.webp","assets/sprites/rom_prince.webp","assets/sprites/wen.webp","assets/vignettes/incense.svg","assets/vignettes/lamp.svg","assets/vignettes/letter.svg","assets/vignettes/lotus.svg","assets/vignettes/moon.svg","assets/vignettes/rain.svg","assets/vignettes/screen.svg","assets/vignettes/silk.svg","assets/vignettes/tea.svg","icons/palace-192.png","icons/palace-512.png","index.html","manifest.webmanifest"];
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

const CACHE_NAME = 'ritual-pwa-v3';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './fx.js',
  './manifest.webmanifest',
  './icons/ritual-192.png',
  './icons/ritual-512.png',
  './ritual-logo.png',
  './pet/egg1.png',
  './pet/egg2.png',
  './pet/egg3.png',
  './pet/egg4.png',
  './pet/egg5.png',
  './pet/dragon-stage1.png',
  './pet/dragon-stage2.png',
  './pet/dragon-stage3.png',
  './cosmetics/backgrounds/reino-volcanico.jpg',
  './cosmetics/backgrounds/jardin-cerezo.jpg',
  './cosmetics/backgrounds/castillo-lunar.jpg',
  './cosmetics/backgrounds/ruinas-tormenta.jpg',
  './cosmetics/backgrounds/ciudad-relojeria.jpg',
  './cosmetics/backgrounds/glaciar-aurora.jpg',
  './cosmetics/banners/lava-volcan.png',
  './cosmetics/banners/castillo-cerezos.png',
  './cosmetics/banners/castillo-lunar.png',
  './cosmetics/banners/costa-tormenta.png',
  './cosmetics/banners/ciudad-steampunk.png',
  './cosmetics/banners/aurora-helada.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('ritual-pwa-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/config.js')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      // Prefer network so installed PWAs see newly published files immediately.
      const response = await fetch(request, {cache: 'no-cache'});
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});

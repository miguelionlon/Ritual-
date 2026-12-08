const CACHE_NAME = 'ritual-pwa-v14';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './session.js',
  './beta.js',
  './invite.js',
  './mood.js',
  './evolve.js',
  './pet/abejita.webp',
  './pet/brotin.webp',
  './pet/buho.webp',
  './pet/caracolin.webp',
  './pet/ciervo_cristal.webp',
  './pet/cofre-comun-abrir.png',
  './pet/cofre-comun-idle.png',
  './pet/cofre-epico-abrir.png',
  './pet/cofre-epico-idle.png',
  './pet/cofre-legendario-abrir.png',
  './pet/cofre-legendario-idle.png',
  './pet/cofre-mitico-abrir.png',
  './pet/cofre-mitico-idle.png',
  './pet/cofre-raro-abrir.png',
  './pet/cofre-raro-idle.png',
  './pet/erizo.webp',
  './pet/fenix.webp',
  './pet/gato_tormenta.webp',
  './pet/gotin.webp',
  './pet/grifo.webp',
  './pet/hongui.webp',
  './pet/kitsune.webp',
  './pet/lobo_lunar.webp',
  './pet/mapache_relojero.webp',
  './pet/pancito.webp',
  './pet/patito.webp',
  './pet/piedron.webp',
  './pet/pinguino_aurora.webp',
  './pet/pollito.webp',
  './pet/ranita.webp',
  './pet/ranita_lunar.webp',
  './pet/ratoncito.webp',
  './pet/tortuga_runica.webp',
  './pet/zorro_otono.webp',
  './gate.js',
  './privacidad.html',
  './fx.js',
  './themes.js',
  './music.js',
  './social.js',
  './stats.js',
  './tour.js',
  './manifest.webmanifest',
  './icons/ritual-192.png',
  './icons/ritual-512.png',
  './ritual-logo.png',
  './pets.js',
  './pets.css',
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

// Recordatorios: notificaciones push enviadas por la función ritual-reminders
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'Ritual', body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || 'Ritual', {
    body: data.body || 'Tu ritual de hoy te espera.',
    icon: './icons/ritual-192.png',
    badge: './icons/ritual-192.png',
    tag: data.tag || 'ritual',
    renotify: true,
    vibrate: [80, 40, 80],
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); return; }
    }
    await clients.openWindow(target);
  })());
});

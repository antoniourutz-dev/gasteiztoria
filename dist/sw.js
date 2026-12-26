/* Gasteiztoria PWA Service Worker — Offline-ready walks & resilient static shell */
'use strict';

const CACHE_NAME = 'gasteiztoria-v6';
// Archivos cuya dirección cambia cuando cambia su contenido, y las fotos: no hace falta volver a pedirlos.
const MEDIA_CACHE = 'gasteiztoria-media-v1';
const MEDIA_LIMIT = 150;
const PAGES_LIMIT = 120;
// Los paseos que la persona guarda para usar sin conexión no se borran al actualizar la web.
const WALKS_CACHE = 'gasteiztoria-paseos';
const KEEP = [CACHE_NAME, MEDIA_CACHE, WALKS_CACHE];
const IMMUTABLE = /^\/(3d-assets|fonts|vendor|city\/(detail|plans|photos|mini))\//;
const CORE_SHELL = [
  '/',
  '/esquina',
  '/tokens.css',
  '/records.css',
  '/global-search.js',
  '/evidence.js',
  '/favicon.svg',
  '/logo.svg',
  '/manifest.webmanifest',
];

// Guarda la respuesta y descarta lo más antiguo cuando se supera el límite.
async function store(name, req, res, limit) {
  try {
    const cache = await caches.open(name);
    await cache.put(req, res);
    const keys = await cache.keys();
    const old = keys.filter((k) => !CORE_SHELL.includes(new URL(k.url).pathname));
    await Promise.all(old.slice(0, Math.max(0, old.length - limit)).map((k) => cache.delete(k)));
  } catch { /* sin espacio: la web sigue funcionando desde la red */ }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_SHELL.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'CACHE_URLS' || !Array.isArray(data.urls)) return;
  const replyPort = event.ports && event.ports[0];
  event.waitUntil((async () => {
    const cache = await caches.open(WALKS_CACHE);
    let cached = 0;
    for (const rawUrl of data.urls) {
      try {
        const url = new URL(rawUrl, self.location.origin);
        if (url.origin !== self.location.origin) continue;
        const res = await fetch(url.href, { credentials: 'same-origin' });
        if (res.ok) {
          await cache.put(url.pathname + url.search, res.clone());
          cached++;
        }
      } catch { /* skip offline or unreachable entry */ }
    }
    if (replyPort) {
      replyPort.postMessage({ ok: cached > 0, cached, total: data.urls.length });
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Páginas: primero la red y, sin conexión, la última copia.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) event.waitUntil(store(CACHE_NAME, req, fresh.clone(), PAGES_LIMIT));
        return fresh;
      } catch {
        return (await caches.match(req))
          || (await caches.match(url.pathname))
          || (await caches.match('/'))
          || new Response('Offline · Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // Fotos, fuentes y modelos: primero la copia guardada.
  if (IMMUTABLE.test(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      const fresh = await fetch(req);
      if (fresh.status === 200) event.waitUntil(store(MEDIA_CACHE, req, fresh.clone(), MEDIA_LIMIT));
      return fresh;
    })());
    return;
  }

  // CSS y JS con versión en la dirección: si cambian, cambia también la dirección.
  // Sin conexión vale cualquier versión guardada.
  if (url.searchParams.has('v') && /\.(css|m?js)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh.status === 200) event.waitUntil(store(CACHE_NAME, req, fresh.clone(), PAGES_LIMIT));
        return fresh;
      } catch {
        return (await caches.match(req, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }

  // Resto de recursos: la copia guardada al momento y se renueva por detrás.
  if (/\.(css|js|json|jpg|webp|svg|woff2|wasm|webmanifest)$/i.test(url.pathname)) {
    const net = fetch(req).then((res) => {
      if (res.status === 200) event.waitUntil(store(CACHE_NAME, req, res.clone(), PAGES_LIMIT));
      return res;
    }).catch(() => null);
    event.waitUntil(net);
    event.respondWith((async () => (await caches.match(req)) || (await net) || Response.error())());
  }
});

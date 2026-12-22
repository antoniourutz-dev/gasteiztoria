/* Gasteiztoria PWA Service Worker — Offline-ready walks & resilient static shell */
'use strict';

const CACHE_NAME = 'gasteiztoria-v4';
const CORE_SHELL = [
  '/',
  '/esquina',
  '/tokens.css',
  '/records.css',
  '/global-search.js',
  '/evidence.js',
  '/favicon.svg',
  '/manifest.webmanifest',
];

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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'CACHE_URLS' || !Array.isArray(data.urls)) return;
  const replyPort = event.ports && event.ports[0];
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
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
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML navigations: Network-First with Cache fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        return (await cache.match(req))
          || (await cache.match(url.pathname))
          || (await cache.match('/'))
          || new Response('Offline · Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // Static assets: Stale-While-Revalidate
  if (/\.(css|js|json|jpg|webp|svg|woff2|wasm|webmanifest)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      const net = fetch(req).then((res) => {
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      }).catch(() => null);
      return cached || (await net) || Response.error();
    })());
  }
});

/* Gasteiztoria Evidence, Academic Citations & Offline Walks Controller (zero dependencies) */
(() => {
  'use strict';

  const CACHE_NAME = 'gasteiztoria-paseos'; // el mismo que WALKS_CACHE en sw.js

  function announce(msg) {
    let live = document.getElementById('gtLiveRegion');
    if (!live) {
      live = document.createElement('div');
      live.id = 'gtLiveRegion';
      live.className = 'gt-sr-only';
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');
      document.body.append(live);
    }
    live.textContent = '';
    requestAnimationFrame(() => { live.textContent = msg; });
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch { /* fallback below */ }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  async function cacheUrlsDirectly(urls) {
    if (!('caches' in window)) return { ok: false, cached: 0, total: urls.length };
    const cache = await caches.open(CACHE_NAME);
    let cached = 0;
    for (const url of urls) {
      try {
        const res = await fetch(url, { credentials: 'same-origin' });
        if (res.ok) {
          await cache.put(url, res.clone());
          cached++;
        }
      } catch { /* ignore individual failures */ }
    }
    return { ok: cached > 0, cached, total: urls.length };
  }

  async function cacheWalkUrls(urls) {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      try {
        return await new Promise((resolve, reject) => {
          const ch = new MessageChannel();
          const timer = setTimeout(() => reject(new Error('timeout')), 15000);
          ch.port1.onmessage = (ev) => {
            clearTimeout(timer);
            resolve(ev.data || { ok: false, cached: 0, total: urls.length });
          };
          navigator.serviceWorker.controller.postMessage({ type: 'CACHE_URLS', urls }, [ch.port2]);
        });
      } catch {
        return cacheUrlsDirectly(urls);
      }
    }
    return cacheUrlsDirectly(urls);
  }

  async function checkWalkCached(btn) {
    if (!('caches' in window)) return;
    let urls;
    try { urls = JSON.parse(btn.getAttribute('data-offline-urls') || '[]'); } catch { return; }
    if (!urls.length) return;
    try {
      const cache = await caches.open(CACHE_NAME);
      const matches = await Promise.all(urls.map((u) => cache.match(u)));
      if (matches.every(Boolean)) {
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-saved');
        const doneLabel = btn.getAttribute('data-saved-label');
        if (doneLabel) btn.textContent = doneLabel;
      }
    } catch { /* ignore */ }
  }

  document.addEventListener('click', async (e) => {
    const citeBtn = e.target.closest('[data-copy-cite]');
    if (citeBtn) {
      const cite = citeBtn.getAttribute('data-copy-cite') || '';
      if (!cite) return;
      const orig = citeBtn.dataset.origLabel || citeBtn.textContent;
      citeBtn.dataset.origLabel = orig;
      const copied = citeBtn.getAttribute('data-copied-label') || (document.documentElement.lang === 'eu' ? 'Aipua kopiatuta' : 'Cita copiada');
      const ok = await copyText(cite);
      if (ok) {
        citeBtn.textContent = copied + ' ✓';
        citeBtn.classList.add('is-copied');
        announce(copied);
        clearTimeout(citeBtn._gtTimer);
        citeBtn._gtTimer = setTimeout(() => {
          citeBtn.textContent = orig;
          citeBtn.classList.remove('is-copied');
        }, 2400);
      }
      return;
    }

    const walkBtn = e.target.closest('[data-offline-walk]');
    if (walkBtn) {
      let urls = [];
      try { urls = JSON.parse(walkBtn.getAttribute('data-offline-urls') || '[]'); } catch { urls = []; }
      if (!urls.length) return;
      const statusEl = walkBtn.parentElement?.querySelector('.gt-offline-status');
      const eu = document.documentElement.lang === 'eu';
      walkBtn.disabled = true;
      walkBtn.textContent = eu ? 'Gordetzen…' : 'Guardando…';
      const result = await cacheWalkUrls(urls);
      walkBtn.disabled = false;
      if (result.ok) {
        const savedLabel = walkBtn.getAttribute('data-saved-label') || (eu ? 'Gordeta konexiorik gabe ✓' : 'Guardado sin conexión ✓');
        walkBtn.textContent = savedLabel;
        walkBtn.setAttribute('aria-pressed', 'true');
        walkBtn.classList.add('is-saved');
        const msg = eu
          ? `${result.cached} orri gordeta daturik gabe erabiltzeko.`
          : `${result.cached} páginas guardadas para usar sin cobertura.`;
        if (statusEl) statusEl.textContent = msg;
        announce(msg);
      } else {
        walkBtn.textContent = walkBtn.getAttribute('data-idle-label') || (eu ? 'Gorde ibilaldia konexiorik gabe' : 'Guardar paseo sin conexión');
        const err = eu ? 'Ezin izan da cachean gorde nabigatzaile honetan.' : 'No se pudo guardar en caché en este navegador.';
        if (statusEl) statusEl.textContent = err;
        announce(err);
      }
    }
  });

  // Check already-saved walks and register PWA Service Worker cleanly
  window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-offline-walk]').forEach(checkWalkCached);
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }
})();

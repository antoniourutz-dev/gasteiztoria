(() => {
  'use strict';
  const lang = document.documentElement.lang === 'eu' ? 'eu' : 'es';
  const query = new URLSearchParams(location.search);
  const routeId = query.get('recorrido'), stop = query.get('parada');
  const switcher = document.querySelector('.switch');
  if (!switcher) return;
  const recordId = location.pathname.match(/^\/(?:es\/fichas|eu\/fitxak)\/([a-z0-9-]+)(?:\.html)?$/)?.[1];
  if (!recordId) {
    // Preserve the anchored stop when switching languages on an ordinary walk.
    const refresh = () => {
      const url = new URL(switcher.href);
      url.hash = /^#parada-[1-9]\d*$/.test(location.hash) && document.getElementById(location.hash.slice(1)) ? location.hash : '';
      switcher.href = url.href;
    };
    addEventListener('hashchange', refresh);
    refresh();
    return;
  }
  if (!/^[a-z0-9-]{1,60}$/.test(routeId || '') || !/^[a-z0-9-]{1,60}$/.test(stop || '')) return;
  const back = document.querySelector('article [data-record-back], article .return');
  if (!back) return;
  fetch('/route-context.json').then(r => {
    if (!r.ok) throw new Error('Visit context unavailable');
    return r.json();
  }).then(routes => {
    if (!Object.hasOwn(routes,routeId) || !Object.hasOwn(routes[routeId],stop)) return;
    const context=routes[routeId][stop];
    if (!context.ids.includes(recordId)) return;
    const destination = new URL(context.paths[lang], location.origin);
    if (destination.origin !== location.origin) return;
    destination.hash = context.anchor;
    back.href = destination.href;
    back.textContent = lang==='eu' ? `← Itzuli ${context.number}. geldialdira` : `← Volver a la parada ${context.number}`;
    const alternate = new URL(switcher.href);
    alternate.searchParams.set('recorrido', routeId);
    alternate.searchParams.set('parada', stop);
    alternate.hash=location.hash;
    switcher.href=alternate.href;
  }).catch(() => { /* Keep the native collection link if context cannot load. */ });
})();

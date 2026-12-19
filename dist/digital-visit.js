(() => {
  'use strict';
  const route = document.querySelector('[data-digital-route]');
  if (!route) return;
  const stops = [...route.querySelectorAll('[data-stop]')];
  const key = 'gasteiztoria.visit.gasteiz10.v1';
  const savedLink = route.querySelector('[data-continue]');
  const switcher = document.querySelector('.switch');
  const find = id => stops.find(s => s.id === id);
  const stored = () => { try { return find(localStorage.getItem(key)); } catch { return undefined; } };
  const display = focus => {
    const current = find(location.hash.slice(1));
    for (const stop of stops) stop.hidden = current ? stop !== current : false;
    for (const link of route.querySelectorAll('.visit-trail a')) {
      if (current && link.hash === location.hash) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    }
    const alternate = new URL(switcher.href);
    alternate.hash = current?.id ?? '';
    switcher.href = alternate.href;
    if (current) {
      try { localStorage.setItem(key,current.id); } catch { /* URL remains sufficient. */ }
      if (focus) {
        current.querySelector('h2').focus({preventScroll:true});
        current.scrollIntoView({block:'start'});
      }
    }
    const saved=stored();
    savedLink.hidden=!saved || !!current;
    if (saved) savedLink.href='#'+saved.id;
  };
  addEventListener('hashchange', () => display(true));
  display(false);
})();

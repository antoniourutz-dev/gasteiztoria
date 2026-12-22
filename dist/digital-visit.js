(() => {
  'use strict';
  const key = 'gasteiztoria.visit.gasteiz10.v1';
  const available = ['santa-maria', 'palacios', 'arquillos', 'florida-tren', 'zaramaga-salburua'];
  const readProgress = () => {
    try {
      const value = localStorage.getItem(key);
      return available.includes(value) ? value : null;
    } catch { return null; }
  };
  const entry = document.querySelector('[data-visit-entry]');
  if (entry) {
    const restart = document.querySelector('[data-visit-restart]');
    const label = entry.querySelector('[data-visit-label]');
    const updateEntry = () => {
      const es = document.documentElement.lang === 'es';
      const path = es ? entry.dataset.visitEs : entry.dataset.visitEu;
      const saved = readProgress();
      entry.href = path + '#' + (saved ?? available[0]);
      label.textContent = saved ? (es ? 'Continuar la visita digital' : 'Jarraitu bisita digitalarekin')
        : (es ? 'Empezar la visita digital' : 'Hasi bisita digitala');
      restart.hidden = !saved;
      restart.href = path + '#' + available[0];
    };
    new MutationObserver(updateEntry).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    addEventListener('pageshow', updateEntry);
    addEventListener('storage', event => { if (event.key === key || event.key === null) updateEntry(); });
    updateEntry();
    return;
  }
  const route = document.querySelector('[data-digital-route]');
  if (!route) return;
  const stops = [...route.querySelectorAll('[data-stop]')];
  const savedLink = route.querySelector('[data-continue]');
  const switcher = document.querySelector('.switch');
  const find = id => stops.find(s => s.id === id);
  const stored = () => find(readProgress());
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

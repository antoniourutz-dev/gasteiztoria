/* Gasteiztoria Unified Global Omnibox (Ctrl+K / Cmd+K) — WCAG 2.2 AA */
(() => {
  'use strict';

  const I18N = {
    es: {
      placeholder: 'Buscar fichas, documentos, épocas 3D, relatos, paseos o fotos…',
      dialogLabel: 'Buscador global de Gasteiztoria',
      close: 'Cerrar buscador',
      loading: 'Cargando índice histórico…',
      failed: 'No se pudo cargar el índice. Prueba en el Atlas 2D.',
      suggestions: 'Sugerencias rápidas',
      results: (n) => `${n} resultados`,
      empty: 'Sin coincidencias. Prueba con otro nombre o busca en el Atlas 2D.',
      atlasLink: 'Buscar en el Atlas 2D →',
      keysHint: '↑↓ moverse · Enter abrir · Esc cerrar',
      chips: [
        ['', 'Todo'],
        ['record', 'Fichas'],
        ['doc', 'Documentos'],
        ['era3d', 'Atlas 3D'],
        ['story', 'Historias'],
        ['walk', 'Paseos'],
        ['photo', 'Fotos'],
        ['podcast', 'Pódcast'],
        ['special', 'Relatos especiales'],
        ['press', 'Prensa'],
      ],
      badges: {
        route: 'Portal',
        record: 'Ficha',
        doc: 'Documento',
        era3d: 'Atlas 3D',
        story: 'Historia',
        walk: 'Paseo',
        notebook: 'Cuaderno',
        photo: 'Fototeca',
        podcast: 'Pódcast',
        special: 'Relato especial',
        press: 'Hemeroteca',
      },
      starters: ['Santa María', '1181', 'Reja de San Millán', 'Plaza Nueva', 'Dato', 'Zaramaga', '1932'],
    },
    eu: {
      placeholder: 'Bilatu fitxak, dokumentuak, 3D garaiak, istorioak, ibilaldiak edo argazkiak…',
      dialogLabel: 'Gasteiztoriaren bilatzaile globala',
      close: 'Itxi bilatzailea',
      loading: 'Indize historikoa kargatzen…',
      failed: 'Ezin izan da indizea kargatu. Probatu 2D Atlasean.',
      suggestions: 'Iradokizun azkarrak',
      results: (n) => `${n} emaitza`,
      empty: 'Ez dago emaitzarik. Probatu beste izen batekin edo bilatu 2D Atlasean.',
      atlasLink: 'Bilatu 2D Atlasean →',
      keysHint: '↑↓ mugitu · Enter ireki · Esc itxi',
      chips: [
        ['', 'Dena'],
        ['record', 'Fitxak'],
        ['doc', 'Dokumentuak'],
        ['era3d', '3D Atlasa'],
        ['story', 'Istorioak'],
        ['walk', 'Ibilaldiak'],
        ['photo', 'Argazkiak'],
        ['podcast', 'Podcastak'],
        ['special', 'Kontakizun bereziak'],
        ['press', 'Prentsa'],
      ],
      badges: {
        route: 'Ataria',
        record: 'Fitxa',
        doc: 'Dokumentua',
        era3d: '3D Atlasa',
        story: 'Istorioa',
        walk: 'Ibilaldia',
        notebook: 'Koadernoa',
        photo: 'Argazkitegia',
        podcast: 'Podcasta',
        special: 'Kontakizun berezia',
        press: 'Hemeroteka',
      },
      starters: ['Santa Maria', '1181', 'Donemiliaga', 'Plaza Berria', 'Dato', 'Zaramaga', '1932'],
    },
  };

  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const currentLang = () => (document.documentElement.lang === 'eu' ? 'eu' : 'es');

  let indexPromise = null;
  let prepared = null;

  function load() {
    if (indexPromise) return indexPromise;
    indexPromise = fetch('/global-search-index.json')
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        prepared = (data.items || []).map((row) => ({
          kind: row[0],
          id: row[1],
          es: row[2],
          eu: row[3],
          esSub: row[4],
          euSub: row[5],
          esUrl: row[6],
          euUrl: row[7],
          headNorm: norm(row[2] + ' ' + row[3]),
          allNorm: norm(row[2] + ' ' + row[3] + ' ' + row[4] + ' ' + row[5] + ' ' + (row[8] || '')),
        }));
        return prepared;
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
    return indexPromise;
  }

  function queryItems(raw, lang) {
    if (!prepared) return [];
    const q = norm(raw);
    if (q.length < 2) return [];
    const terms = q.split(' ').filter(Boolean);
    const out = [];
    for (const item of prepared) {
      if (!terms.every((t) => item.allNorm.includes(t))) continue;
      const title = norm(lang === 'eu' ? item.eu : item.es);
      let score = 10;
      if (title === q) score = 0;
      else if (title.startsWith(q)) score = 1;
      else if (item.headNorm.includes(q)) score = 2;
      else if (terms.every((t) => item.headNorm.includes(t))) score = 4;
      else score = 7;
      if (item.kind === 'route' || item.kind === 'doc') score -= 0.5;
      out.push({ item, score });
    }
    out.sort((a, b) => a.score - b.score || a.item[lang].localeCompare(b.item[lang], lang));
    return out;
  }

  let dialog = null;
  let input = null;
  let filtersEl = null;
  let statusEl = null;
  let listEl = null;
  let atlasLinkEl = null;
  let keysHintEl = null;
  let closeBtn = null;
  let activeKind = '';
  let lastTrigger = null;

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.className = 'gt-omnibox';
    dialog.id = 'gtOmnibox';

    const head = document.createElement('div');
    head.className = 'gt-omni-head';
    head.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>';

    input = document.createElement('input');
    input.type = 'search';
    input.autocomplete = 'off';
    input.spellcheck = false;

    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gt-omni-close';
    closeBtn.textContent = '×';
    closeBtn.onclick = () => dialog.close();

    head.append(input, closeBtn);

    filtersEl = document.createElement('div');
    filtersEl.className = 'gt-omni-filters';
    filtersEl.hidden = true;

    statusEl = document.createElement('p');
    statusEl.className = 'gt-omni-status';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');

    listEl = document.createElement('div');
    listEl.className = 'gt-omni-list';

    const foot = document.createElement('div');
    foot.className = 'gt-omni-foot';
    keysHintEl = document.createElement('span');
    keysHintEl.className = 'gt-omni-keys';
    atlasLinkEl = document.createElement('a');
    foot.append(keysHintEl, atlasLinkEl);

    dialog.append(head, filtersEl, statusEl, listEl, foot);
    document.body.append(dialog);

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          dialog.close();
        }
      }
    });

    dialog.addEventListener('close', () => {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus({ preventScroll: true });
      }
      lastTrigger = null;
    });

    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        dialog.close();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const focusables = [input, ...listEl.querySelectorAll('a, button')];
        const idx = focusables.indexOf(document.activeElement);
        if (idx < 0) return;
        e.preventDefault();
        const next = (idx + (e.key === 'ArrowDown' ? 1 : -1) + focusables.length) % focusables.length;
        focusables[next].focus();
      } else if (e.key === 'Enter' && document.activeElement === input) {
        const first = listEl.querySelector('a');
        if (first) {
          e.preventDefault();
          first.click();
        }
      }
    });

    input.addEventListener('input', () => {
      activeKind = '';
      render();
    });

    return dialog;
  }

  function render() {
    const lang = currentLang();
    const copy = I18N[lang];
    dialog.setAttribute('aria-label', copy.dialogLabel);
    input.placeholder = copy.placeholder;
    input.setAttribute('aria-label', copy.placeholder);
    closeBtn.setAttribute('aria-label', copy.close);
    keysHintEl.textContent = copy.keysHint;

    const raw = input.value.trim();
    atlasLinkEl.textContent = copy.atlasLink;
    atlasLinkEl.href = '/atlas-02?lang=' + lang + (raw ? '&q=' + encodeURIComponent(raw) : '');

    listEl.replaceChildren();
    filtersEl.replaceChildren();

    if (norm(raw).length < 2) {
      filtersEl.hidden = true;
      statusEl.textContent = copy.suggestions;
      const box = document.createElement('div');
      box.className = 'gt-omni-suggestions';
      for (const term of copy.starters) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = term;
        b.onclick = () => {
          input.value = term;
          activeKind = '';
          render();
          input.focus();
        };
        box.append(b);
      }
      listEl.append(box);
      return;
    }

    if (!prepared) {
      filtersEl.hidden = true;
      statusEl.textContent = copy.loading;
      return;
    }

    const allHits = queryItems(raw, lang);
    const counts = new Map();
    for (const h of allHits) counts.set(h.item.kind, (counts.get(h.item.kind) || 0) + 1);

    if (counts.size > 1) {
      filtersEl.hidden = false;
      for (const [kind, label] of copy.chips) {
        const count = kind ? counts.get(kind) || 0 : allHits.length;
        if (!count) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = `${label} · ${count}`;
        btn.setAttribute('aria-pressed', String(activeKind === kind));
        btn.onclick = () => {
          activeKind = kind;
          render();
        };
        filtersEl.append(btn);
      }
    } else {
      filtersEl.hidden = true;
    }

    const shown = activeKind ? allHits.filter((h) => h.item.kind === activeKind) : allHits;
    statusEl.textContent = shown.length ? copy.results(shown.length) : copy.empty;

    for (const { item } of shown.slice(0, 24)) {
      const a = document.createElement('a');
      a.className = 'gt-omni-item';
      a.href = lang === 'eu' ? item.euUrl : item.esUrl;

      const text = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = lang === 'eu' ? item.eu : item.es;
      const sub = document.createElement('span');
      sub.textContent = lang === 'eu' ? item.euSub : item.esSub;
      text.append(strong, sub);

      const badge = document.createElement('span');
      badge.className = 'gt-omni-badge';
      badge.textContent = copy.badges[item.kind] || item.kind;

      a.append(text, badge);
      a.addEventListener('click', () => dialog.close());
      listEl.append(a);
    }
  }

  function open(trigger) {
    lastTrigger = trigger || document.activeElement;
    ensureDialog();
    if (!dialog.open) dialog.showModal();
    input.focus();
    input.select();
    render();
    if (!prepared) {
      load()
        .then(() => {
          if (dialog.open) render();
        })
        .catch(() => {
          if (dialog.open) statusEl.textContent = I18N[currentLang()].failed;
        });
    }
  }

  function bindTriggers() {
    const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
    document.querySelectorAll('[data-global-search]').forEach((btn) => {
      if (btn.dataset.gtBound) return;
      btn.dataset.gtBound = '1';
      if (isMac) {
        const kbd = btn.querySelector('kbd');
        if (kbd) kbd.textContent = '⌘ K';
      }
      btn.addEventListener('click', () => open(btn));
    });
  }

  // Only bind global Ctrl+K / Cmd+K when the homepage native #searchModal isn't already owning it.
  document.addEventListener('keydown', (e) => {
    if (document.getElementById('searchModal')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      open();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindTriggers);
  } else {
    bindTriggers();
  }

  window.GasteizGlobalSearch = { open, load, search: queryItems };
})();

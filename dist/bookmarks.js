// The same IDs identify both language versions. No account or network is needed.
const Bookmarks = (() => {
  const key = 'gasteiztoria.saved.v1';
  const read = () => {
    try {
      const ids = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(ids)) return new Set(ids.filter(id => typeof id === 'string'));
    } catch {}
    return new Set();
  };
  let saved = read();
  let temporary = false;
  let previous;
  function persist() {
    try { localStorage.setItem(key, JSON.stringify([...saved])); }
    catch { temporary = true; }
    refresh();
  }
  function clear() {
    if (!saved.size) return;
    previous = saved;
    saved = new Set();
    persist();
  }
  function undo() {
    if (!previous) return;
    saved = previous;
    previous = undefined;
    persist();
  }
  function refresh() {
    document.querySelectorAll('[data-save]').forEach(update);
    document.dispatchEvent(new Event('shelfchange'));
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { saved = read(); previous = undefined; refresh(); }
  });
  function update(b) {
    const active = saved.has(b.dataset.save), eu = b.lang === 'eu';
    const label = active ? (eu ? 'Gordeta' : 'Guardado') : (eu ? 'Gorde' : 'Guardar');
    b.setAttribute('aria-pressed', String(active));
    b.setAttribute('aria-label', label + ' · ' + b.dataset.title);
    b.title = active ? (eu ? 'Kendu gordetakoetatik' : 'Quitar de guardados') : label;
    b.querySelector('span').textContent = label;
  }
  function button(id, lang, name, compact = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'saveItem' + (compact ? ' compact' : '');
    b.dataset.save = id;
    b.dataset.title = name;
    b.lang = lang;
    b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg><span></span>';
    update(b);
    b.onclick = () => {
      previous = saved.has(id) ? new Set(saved) : undefined;
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      persist();
    };
    return b;
  }
  return { button, clear, undo, canUndo: () => !!previous, ids: () => [...saved].reverse(), temporary: () => temporary };
})();

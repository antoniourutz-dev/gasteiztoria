// All images and captions remain visible with scripting disabled.
(() => {
  document.querySelector(".crumb").append(Bookmarks.button("story/" + document.body.dataset.story, document.documentElement.lang, document.querySelector("h1").textContent));
  const tabs = document.getElementById('tabs');
  const links = document.querySelectorAll('header nav a');
  const sources = document.getElementById('sources');
  const params = new URLSearchParams(location.search);
  const figures = [...document.querySelectorAll('figure')];
  const lang = document.documentElement.lang;
  for (const figure of figures) {
    const photo = figure.querySelector('img')?.getAttribute('src')?.match(/city\/photos\/([a-z0-9-]+)\.webp$/);
    if (!photo) continue;
    const link = document.createElement('a');
    link.className = 'openPrint';
    link.href = '../?lang='+lang+'#argazkia/'+photo[1];
    link.textContent = lang==='eu' ? 'Ireki argazkitegian →' : 'Abrir en la fototeca →';
    figure.append(link);
  }
  let view = Number(params.get('photo')) || 0;
  if (!figures[view]) view = 0;
  sources.open = params.has('sources');

  function sync() {
    const url = new URL(location.href);
    if (view) url.searchParams.set('photo', view);
    else url.searchParams.delete('photo');
    if (sources.open) url.searchParams.set('sources', '1');
    else url.searchParams.delete('sources');
    history.replaceState(null, '', url);
    for (const link of links) link.search = url.search;
  }

  function show(index) {
    view = index;
    figures.forEach((f,i) => {
      f.hidden = i !== index;
      tabs.children[i].setAttribute('aria-pressed', String(i === index));
    });
    sync();
  }

  if (tabs) {
    tabs.hidden = false;
    [...tabs.children].forEach((b,i) => b.onclick = () => show(i));
    show(view);
  }
  links.forEach(link => link.addEventListener('click', sync));
  sources.addEventListener('toggle', sync);
  sync();
})();

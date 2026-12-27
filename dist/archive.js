(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const tr = (es, eu) => lang === 'eu' ? eu : es;
  const make = (tag, text = '', cls = '') => {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    return n;
  };
  const link = (href, label = '') => {
    const a = make('a', label);
    a.href = href;
    if (href.startsWith('https://')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  };
  const atlas = (params = {}) => 'atlas-02?' + new URLSearchParams({lang,...params});
  const photoSrc = id => 'city/photos/' + id + '.webp';
  const photoHash = id => '#argazkia/' + id;
  const paths = {
    compass:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 1v3m0 16v3M1 12h3m16 0h3M17 7l-3 7-7 3 3-7zM10 10l4 4',
    compare:'M9 4H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M12 2v20M6 9v6m12-6v6',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    drag:'M8 7l-5 5 5 5m8-10 5 5-5 5M3 12h18',
    shuffle:'M3 6h2c5 0 7 12 12 12h4m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q1-2 3-2h3m-3-3 3 3-3 3',
    menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z',
    map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15M16 6v15',
    book:'M12 6C9 4 5 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-3 0-7 0-10 2v15',
    pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.4',
    arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',diagonal:'M5 19 19 5M6 5h13v13',
    camera:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
    press:'M5 20h14a2 2 0 0 0 2-2V7h-3M5 20a2 2 0 0 1-2-2V4h15v14a2 2 0 0 0 2 2M7 8h7M7 12h3v4H7zM13 12h2m-2 4h2'
  };
  const icon = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  all('[data-icon]').forEach(n => n.innerHTML = icon(n.dataset.icon));
  const translated = all('[data-es]:not([data-visit-label]):not(#featured-meta)').map(n => [n,n.dataset.eu ?? n.textContent]);
  const labels = all('[data-label-es]:not(#featured-play)').map(n => [n,n.dataset.labelEu ?? n.getAttribute('aria-label')]);
  if(window.GTRecords?.arrive(lang))return;
  const menu = by('menuToggle'), nav = by('navigation');
  function openMenu(on) {
    menu.setAttribute('aria-expanded', String(on));
    menu.innerHTML = icon(on ? 'close' : 'menu');
    nav.classList.toggle('visible',on);
    for(const group of nav.querySelectorAll('details'))group.open=on;
    if(on){nav.scrollTop=0;nav.querySelector('summary').focus({preventScroll:true})}
  }
  menu.onclick = () => openMenu(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click',e => { if (nav.classList.contains('visible') && !e.composedPath().includes(menu) && (!nav.contains(e.target)||e.target.closest('a'))) openMenu(false); });
  document.addEventListener('focusin',e => { if (!e.target.closest('.mast')) openMenu(false); });

  // Preserve native vertical scrolling and pinch zoom on touch screens.
  function swipe(node, move, enabled = () => true) {
    let start;
    node.addEventListener('touchstart', e => {
      start = enabled() && e.touches.length === 1 ? e.touches[0] : null;
    },{passive:true});
    node.addEventListener('touchcancel', () => { start = null; });
    node.addEventListener('touchend', e => {
      if (!start || !enabled()) return;
      const end = e.changedTouches[0], dx = end.clientX-start.clientX, dy = end.clientY-start.clientY;
      start = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)*1.6) move(dx < 0 ? 1 : -1);
    },{passive:true});
  }
  const finder = by('finder'), query = by('query'), viewer = by('lightbox');
  const normal = GasteizSearch.clean;
  const words = s => normal(s).split(' ').filter(Boolean);
  const both = obj => typeof obj === 'string' ? obj : [obj?.eu,obj?.es].join(' ');
  const yearLabel = photo => photo.years ? [...new Set(photo.years)].join('–') : photo.date[lang];
  let photos = [], featurePhotos = {}, photoById = new Map(), areas = {}, visible = [], limit = 12;
  let page = '', placeIndex, placesPromise, photoError = false, focusSource, reading = false;
  const photoMatches = (p,terms) => terms.every(w => p.search.includes(w) ||
    (/^\d{4}$/.test(w) && p.years && +w >= p.years[0] && +w <= p.years[1]));
  const storyById = new Map(Ehun.ordered.map(s => [s.id,s]));
  // Some street collections contain a shorter account of a place that also
  // has an illustrated article. Keep each version available on the shelf.
  const streetById = new Map(kaleakData.flatMap(g=>g.items).map(s=>[s.id,s]));
  const storyURL = s => s.cover ? 'istorioak/'+s.id+'-'+lang+'.html' : '#kaleak/'+s.id;
  let historyRequest;
  const getHistory=()=>historyRequest??=read('city/history-layers.json?v=310').catch(error=>{historyRequest=null;throw error});
  const museum=Museum.mount({by,make,link,icon,tr,atlas,storyURL,photoSrc,photoHash,
    getPhoto:id=>photoById.get(id),getFeature:id=>photoById.get(featurePhotos[id]?.[0]),getHistory,swipe});
  // Wire controls immediately, defer drawing and fetching the two images.
  const drawTrip = TimeTrip.mount({by,tr,make,atlas,storyURL,storyById});
  let tripReady = !('IntersectionObserver' in window) || location.hash==='#lehen';
  const renderTrip = () => { if (tripReady) drawTrip(); };
  if (!tripReady) {
    const observer = new IntersectionObserver(entries=>{
      if (!entries.some(e=>e.isIntersecting)) return;
      observer.disconnect();
      tripReady=true;
      renderTrip();
    },{rootMargin:'320px'});
    observer.observe(by('lehen'));
  }
  const walkPage = id => (lang==='es' ? '/es/paseos/' : '/eu/ibilaldiak/') + id;
  function renderWalks() {
    by('walkList').replaceChildren(...walks.map(walk => {
      const row = link(walkPage(walk.id));
      const cover = make('img'), copy = make('span'), arrow = make('i');
      cover.alt = ''; cover.loading = 'lazy'; Pictures.set(cover, photoSrc(walk.cover), '180px');
      copy.append(make('small',walk.stops.length+tr(' paradas',' geldialdi')),make('strong',walk.name[lang]));
      arrow.innerHTML = icon('arrow');
      row.append(cover,copy,arrow);
      return row;
    }));
  }
  let surprises = [];
  for (const button of all('.surprise')) {
    button.onclick = () => {
      if (!surprises.length) surprises = [...storyById.values()];
      const [s] = surprises.splice(Math.floor(Math.random()*surprises.length),1);
      if (s.cover) link(storyURL(s)).click();
      else {
        reading = true;
        openStreetReader(storyURL(s),button);
      }
    };
  }
  // An interval belongs to every period it intersects. Never invent a date.
  const eras = [
    [null,null,'Todas las épocas','Garai guztiak'],
    [0,1919,'Antes de 1920','1920 baino lehen'],
    [1920,1949,'1920–1949','1920–1949'],
    [1950,1959,'1950–1959','1950–1959'],
    [1960,1969,'1960–1969','1960–1969'],
    [1970,Infinity,'Desde 1970','1970etik aurrera'],
    [1995,Infinity,'Desde 1995','1995etik aurrera']
  ];
  let period = 0;
  const eraButtons = eras.map((_,i) => {
    const button = make('button');
    button.onclick = () => { period = i; limit = 12; showPhotos(); };
    by('eras').append(button);
    return button;
  });
  function tile(id) {
    const isPhoto = id.startsWith('photo/');
    const [kind,key] = id.split('/');
    const item = isPhoto ? photoById.get(key) : kind==='street' ? streetById.get(key) :
      storyById.get(key) || streetById.get(key);
    if (!item) return null;
    const n = make('article','','tile'), img = make('img');
    const a = link(isPhoto ? photoHash(item.id) : storyURL(item));
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    Pictures.set(img, isPhoto ? photoSrc(item.id) : item.cover || item.aerial || photoSrc(item.photo));
    const frame = make('div','','tileImage');
    frame.append(img);
    const meta = isPhoto ? yearLabel(item)+' · '+areas[item.group][lang] : item.name[lang]+(item.aerial?tr(' · Vista aérea',' · Aireko ikuspegia'):'');
    a.append(frame,make('small',meta),make('h3',item.title[lang]));
    n.append(a,Bookmarks.button(id,lang,item.title[lang],true));
    return n;
  }
  function showPhotos() {
    const terms = words(by('photoTerm').value), zone = by('photoZone').value, order = by('photoSort').value;
    const [min,max] = eras[period];
    const queried=photos.filter(p=>photoMatches(p,terms));
    const inRange=(p,lo,hi)=>lo===null||p.years&&p.years[0]<=hi&&p.years[1]>=lo;
    const byZone=queried.filter(p=>!zone||p.group===zone);
    const byDate=queried.filter(p=>inRange(p,min,max));
    for(const option of by('photoZone').options){
      const name=option.value?areas[option.value][lang]:tr('Todas las zonas','Eremu guztiak');
      option.textContent=name+' · '+byDate.filter(p=>!option.value||p.group===option.value).length;
    }
    eraButtons.forEach((b,i) => {
      b.textContent = tr(eras[i][2],eras[i][3])+' · '+byZone.filter(p=>inRange(p,eras[i][0],eras[i][1])).length;
      b.setAttribute('aria-pressed',String(period===i));
    });
    visible = byZone.filter(p=>inRange(p,min,max));
    if (order !== 'curated') {
      const direction = order === 'old' ? 1 : -1;
      visible.sort((a,b) => !a.years ? 1 : !b.years ? -1 : direction*(a.years[0]-b.years[0]));
    }
    by('photoCount').textContent = photoError ? tr('No se pudo cargar la fototeca.','Ezin izan da argazkitegia kargatu.') :
      visible.length ? tr(visible.length+' de '+photos.length+' fotografías',visible.length+' / '+photos.length+' argazki') :
        tr('Sin coincidencias. Prueba con otra zona o borra los filtros.','Ez dago emaitzarik. Aldatu eremua edo garbitu iragazkiak.');
    by('photoGrid').replaceChildren(...visible.slice(0,limit).map(p => tile('photo/'+p.id)));
    by('morePhotos').hidden = limit >= visible.length;
  }
  for (const id of ['photoTerm','photoZone','photoSort']) by(id).oninput = () => { limit = 12; showPhotos(); };
  by('morePhotos').onclick = () => {
    limit += 12; showPhotos();
    by('photoGrid').children[limit-12]?.firstChild.focus();
  };
  by('clearPhotos').onclick = () => {
    by('photoZone').value = by('photoTerm').value = '';
    period = 0; by('photoSort').value = 'curated'; limit = 12; showPhotos();
    by('photoTerm').focus();
  };
  let savedType = '';
  let previousFilter='';
  const confirmation=by('confirmClear');
  by('clearSaved').onclick=()=>{
    const n=Bookmarks.ids().length;
    if(!n||confirmation.open)return;
    by('clearDescription').textContent=tr('Se vaciará la colección de este navegador ('+n+'). Podrás deshacer la acción.',
      'Nabigatzaile honetako bilduma hustuko da ('+n+'). Ekintza desegin ahal izango duzu.');
    confirmation.showModal();
  };
  by('cancelClear').onclick=()=>confirmation.close();
  by('acceptClear').onclick=()=>{
    confirmation.close();
    previousFilter=savedType;Bookmarks.clear();by('undoSaved').focus();
  };
  document.addEventListener('shelfchange',()=>{if(confirmation.open)confirmation.close()});
  by('undoSaved').onclick=()=>{
    savedType=previousFilter;Bookmarks.undo();
    by('savedFilters').querySelector('[aria-pressed=true]')?.focus();
  };
  by('savedGrid').addEventListener('click',e=>{
    if(e.target.closest('[data-save]'))previousFilter=savedType;
  },true);
  function renderSaved() {
    const ids = Bookmarks.ids();
    by('shelf').classList.toggle('active',!!ids.length);
    if (page !== 'saved') return;
    if (Bookmarks.temporary()) by('deviceNote').textContent = tr('Almacenamiento bloqueado. Solo estarán disponibles en esta pestaña.','Biltegiratzea blokeatuta dago. Fitxa honetan bakarrik egongo dira eskuragarri.');
    const grid = by('savedGrid');
    const focused = document.activeElement.closest('.tile');
    const index = [...grid.children].indexOf(focused);
    const filters = by('savedFilters');
    const n = ids.filter(k=>k.startsWith('photo/')).length;
    filters.hidden = false;
    by('clearSaved').disabled = !ids.length;
    by('undoSaved').hidden = !Bookmarks.canUndo();
    if ((savedType==='photo'&&!n)||(savedType==='story'&&n===ids.length)) savedType = '';
    const options = [['',tr('Todo','Dena'),ids.length],['story',tr('Historias','Istorioak'),ids.length-n],['photo',tr('Fotos','Argazkiak'),n]];
    const hadFocus = filters.contains(document.activeElement);
    filters.replaceChildren(...options.map(([kind,name,count])=>{
      const btn = make('button',name+' · '+count);
      btn.disabled=kind!==''&&!count;
      btn.setAttribute('aria-pressed',String(kind===savedType));
      btn.onclick = () => { savedType=kind; renderSaved(); };
      return btn;
    }));
    if (hadFocus) filters.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    const subset = ids.filter(k=>!savedType || (savedType==='photo')===k.startsWith('photo/'));
    grid.replaceChildren(...subset.map(tile).filter(Boolean));
    if (!grid.children.length) {
      const empty = make('div','','shelfEmpty');
      const art = make('div','','emptyPrints');
      for (const id of ['dato-1911','virgen-blanca']) {
        const img = make('img'); img.src = photoSrc(id); img.alt = ''; art.append(img);
      }
      empty.append(art,make('h3',tr('Tu colección de Vitoria','Zure Gasteizko bilduma')),make('p',tr('Usa el marcapáginas de una historia o una foto para guardarla aquí.','Erabili istorio edo argazki baten laster-marka hemen gordetzeko.')),
        link('#istorioak',tr('Leer historias →','Irakurri istorioak →')), link('#argazkiak',tr('Ver fotografías →','Ikusi argazkiak →')));
      grid.append(empty);
    }
    if (focused && index >= 0) grid.children[Math.min(index,grid.children.length-1)].querySelector('button,a')?.focus();
  }
  document.addEventListener('shelfchange',renderSaved);
  function closePhoto() {
    if (history.state?.photoViewer) history.back();
    else { history.replaceState(null,'','#argazkiak'); route(); }
  }
  function related(p,pool,select) {
    const group = make('section','','related');
    const places = new Set(['foto/'+p.id]);
    for (const [place,ids] of Object.entries(featurePhotos)) {
      if (ids.includes(p.id)) places.add(place);
    }
    if(museum.pictures.includes(p.id)&&page!=='show'){
      group.append(link('#erakusketa/'+p.id,tr('Ver el detalle en la exposición','Ikusi xehetasuna erakusketan')+' →'));
    }
    const readings = Ehun.ordered.filter(s => s.photo===p.id || s.cover===photoSrc(p.id) ||
      places.has(s.place) || s.places?.some(id=>places.has(id)));
    if (readings.length) {
      group.append(make('small',tr('Historias de este lugar','Leku honetako istorioak')));
      for (const s of readings.slice(0,2)) group.append(link(storyURL(s),s.title[lang]+' →'));
    }
    // Neighbours within the active selection, ranked by projected distance.
    // The positions in the archive are approximate, so don't report distances.
    const distance = q => Math.hypot((q.anchor[0]-p.anchor[0])*12690,(q.anchor[1]-p.anchor[1])*12328);
    const nearby = pool.filter(q => q!==p && distance(q)<1200).sort((a,b)=>distance(a)-distance(b)).slice(0,3);
    if (nearby.length) {
      const row = make('div','','neighbors');
      for (const q of nearby) {
        const button = make('button'), thumb = make('img');
        thumb.alt = q.title[lang]; thumb.loading='lazy'; Pictures.set(thumb, photoSrc(q.id), '180px');
        button.title = q.title[lang];
        button.append(thumb,make('span',yearLabel(q)));
        button.onclick = () => { select(q); by('nextPhoto').focus({preventScroll:true}); };
        row.append(button);
      }
      group.append(make('small',tr('Fotos cercanas','Inguruko argazkiak')),row);
    }
    return group;
  }
  function openPhoto(id) {
    loadPhotos();
    const p = photoById.get(id);
    if (!p) {
      if (photos.length || photoError) {
        if (viewer.open) viewer.close();
        history.replaceState(null,'','#argazkiak');
        if (page !== 'photos') selectPage('photos');
        if (!photoError) by('photoCount').textContent = tr('No se encuentra la fotografía solicitada.','Ez da eskatutako argazkia aurkitu.');
      }
      return;
    }
    const saved = page === 'saved' ? Bookmarks.ids().map(key=>key.startsWith('photo/') && photoById.get(key.slice(6))).filter(Boolean) : [];
    const showPool=page==='show'?museum.pictures.map(id=>photoById.get(id)).filter(Boolean):[];
    const pool = showPool.includes(p)?showPool:page === 'photos' && visible.includes(p) ? visible : saved.includes(p) ? saved : photos;
    const index = pool.indexOf(p);
    function move(step) {
      select(pool[(index+step+pool.length)%pool.length]);
    }
    function select(next) {
      history.replaceState(history.state,'',photoHash(next.id));
      openPhoto(next.id);
    }
    by('previousPhoto').onclick = () => move(-1);
    by('nextPhoto').onclick = () => move(1);
    by('previousPhoto').disabled = by('nextPhoto').disabled = pool.length === 1;
    const context=pool===showPool?tr('Exposición','Erakusketa'):pool===saved?tr('Guardados','Gordetakoak'):
      pool.length<photos.length?tr('Filtro','Iragazkia'):tr('Fototeca','Argazkitegia');
    by('frameCount').textContent = context+' · '+(index+1)+' / '+pool.length+
      (pool.length<photos.length?tr(' · Total ',' · Guztira ')+photos.length:'');
    const frame = by('shotImage'), img = frame.querySelector('img');
    frame.setAttribute('aria-expanded','false');
    img.src = photoSrc(p.id); img.alt = p.title[lang];
    const title = make('h2',p.title[lang]); title.id='shotTitle';
    document.title = title.textContent+' · Gasteiztoria';
    const source = link('https://photo.araba.eus/s/photoaraba/item/'+p.archive,'Photo Araba ↗');
    const license = link('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0');
    const credits = make('div','','credits');
    credits.append(make('strong',creditText(p.author,lang)),make('div',p.ref),source,' · ',license);
    const mapLink = link(atlas({place:'foto/'+p.id,layer:'photos'}),tr('Situar en el atlas →','Ikusi atlasean →'));
    const share = make('button',tr('Copiar enlace','Kopiatu esteka'));
    share.onclick = async () => {
      const url = new URL(location.pathname,location.origin);
      url.searchParams.set('lang',lang); url.hash = photoHash(p.id);
      try { await navigator.clipboard.writeText(url.href); share.textContent = tr('Copiado','Kopiatuta'); }
      catch { const i = make('input'); i.readOnly = true; i.value = url.href; i.setAttribute('aria-label',share.textContent); share.replaceWith(i); i.select(); }
    };
    const tools = make('div','','shotTools');
    tools.append(Bookmarks.button('photo/'+id,lang,p.title[lang]),share);
    frame.scrollTo(0,0);
    const detail = by('shotDetail');
    detail.replaceChildren(make('small',p.date[lang]),title,make('p',p.caption[lang]),mapLink,tools,
      related(p,pool,select),make('p',p.precision[lang],'precision'),credits);
    if (!viewer.open) viewer.showModal();
    else if (!viewer.contains(document.activeElement)) viewer.querySelector('[data-dismiss]').focus({preventScroll:true});
    viewer.scrollTop = by('shotDetail').scrollTop = 0;
  }
  swipe(by('shotImage'), step => by(step===1?'nextPhoto':'previousPhoto').click(),
    () => by('shotImage').getAttribute('aria-expanded') === 'false');
  by('shotImage').onclick = e => {
    const frame = e.currentTarget;
    const expand = frame.getAttribute('aria-expanded') !== 'true';
    const img = frame.querySelector('img'), rect = img.getBoundingClientRect();
    const x = e.detail ? (e.clientX-rect.left)/rect.width : .5;
    const y = e.detail ? (e.clientY-rect.top)/rect.height : .5;
    frame.setAttribute('aria-expanded',String(expand));
    frame.scrollTo(expand ? img.clientWidth*x-frame.clientWidth/2 : 0,
      expand ? img.clientHeight*y-frame.clientHeight/2 : 0);
  };
  viewer.onkeydown = e => {
    if (e.target.tagName !== 'INPUT' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault(); by(e.key === 'ArrowLeft' ? 'previousPhoto' : 'nextPhoto').click();
    }
  };
  for (const d of [viewer,finder]) {
    const dismiss = () => d === viewer ? closePhoto() : d.close();
    d.querySelector('[data-dismiss]').onclick = dismiss;
    d.oncancel = e => { e.preventDefault(); dismiss(); };
    d.onclick = e => {
      const r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)) dismiss();
    };
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (finder.contains(a)) finder.close();
    if (a.getAttribute('href')?.startsWith('#kaleak/')) reading = true;
    if (a.hash.startsWith('#argazkia/')) {
      e.preventDefault(); focusSource = a;
      history.pushState({photoViewer:true},'',a.hash);
      openPhoto(a.hash.slice(10));
    }
  },true);

  // The atlas and archive use the same bilingual aliases and catalog identifiers.
  const stories = Ehun.ordered.map(s => ({s, head:normal([both(s.name),both(s.title),both(s.period),s.start,s.searchLabels,...(s.aliases||[])].join(' ')),
    body:normal([s.lead,s.body,s.end,s.reading?.text,...(s.sections||[])].map(both).join(' '))}));
  const read = path => fetch(path).then(r => { if (!r.ok) throw Error(path); return r.json(); });
  let globalExtras = [];
  function loadPlaces() {
    if (placesPromise) return placesPromise;
    placesPromise = Promise.all([getHistory(),read('murals.json'),read('city/barrios.json'),read('city/places.json'),read('/global-search-index.json').catch(() => null)])
      .then(([history,murals,districts,streets,gidx]) => {
        const points = history.phases.flatMap(p => p.features).map(e => ({...e,layer:'heritage'}));
        const sites = [...points,...murals.map(e=>({...e,layer:'murals'})),
          ...districts.map(([eu,es]) => ({id:'barrio/'+es,name:{eu,es},layer:'district'}))];
        placeIndex = {streets,es:GasteizSearch.atlasIndex(sites,'es'),eu:GasteizSearch.atlasIndex(sites,'eu')};
        if (gidx && Array.isArray(gidx.items)) {
          globalExtras = gidx.items
            .filter(r => ['doc','era3d','podcast','special'].includes(r[0]) ||
              (r[0] === 'route' && r[1].startsWith('modelo-')))
            .map(r => ({kind:r[0],es:r[2],eu:r[3],esSub:r[4],euSub:r[5],esUrl:r[6],euUrl:r[7],
              head:normal(r[2]+' '+r[3]),body:normal(r[2]+' '+r[3]+' '+r[4]+' '+r[5]+' '+(r[8]||''))}));
        }
        if (finder.open) results();
      }).catch(() => { placesPromise=null; });
    return placesPromise;
  }
  let kindFilter = '';
  const kinds = by('searchKinds');
  function results() {
    const term = query.value.trim(), q = normal(term), terms = words(q);
    const list = by('results'), count = by('matches');
    const focused = kinds.contains(document.activeElement);
    list.replaceChildren();
    kinds.replaceChildren();
    if (q.length < 2) {
      count.textContent = tr('Sugerencias','Iradokizunak');
      for (const value of [tr('Virgen Blanca','Andre Maria Zuria'),'Dato',tr('Santa María','Santa Maria'),'Mendizorrotza','1920']) {
        const b = make('button', value);
        b.onclick = () => { query.value = value; kindFilter = ''; results(); query.focus(); };
        list.append(b);
      }
      return;
    }
    const hits = [];
    function add(group,label,kind,url,score,img) { hits.push({group,label,kind,url,score,img}); }
    for (const item of globalExtras) {
      if (!terms.every(t => item.body.includes(t))) continue;
      const isDoc = item.kind === 'doc';
      add(['podcast','special'].includes(item.kind) ? item.kind : isDoc ? 'docs' : '3d', lang==='eu' ? item.eu : item.es, lang==='eu' ? item.euSub : item.esSub,
        lang==='eu' ? item.euUrl : item.esUrl, terms.every(t => item.head.includes(t)) ? 1 : 5);
    }
    for (const {s,head,body} of stories) {
      if (!terms.every(t => head.includes(t) || body.includes(t))) continue;
      add('stories',s.title[lang],tr('Historia','Istorioa')+' · '+s.name[lang],storyURL(s),
        terms.every(t => head.includes(t)) ? 1 : 8, s.cover || s.aerial || photoSrc(s.photo));
    }
    for(const s of cityStories)for(const d of s.documents||[]){
      const value=normal([both(d.title),both(d.note),d.ref,d.archive,'Photo Araba'].join(' '));
      if(terms.every(t=>value.includes(t)))add('docs',d.title[lang],'Photo Araba · '+d.ref,storyURL(s)+'#documents',4,s.cover);
    }
    for(const [key,es,eu,extra] of [
      ['relatos','Relatos especiales','Kontakizun bereziak','audio escuchar entzun'],
      ['podcast','Pódcast de historia','Historia podcastak','audio escuchar podcast entzun'],
      ['erakusketa','Vitoria de cerca','Gasteiz gertutik','exposición fotos erakusketa museo'],
      ['bilduma','Fichas históricas','Historia fitxak','incorporaciones nuevas catálogo bilduma museoa']
    ]){
      if(terms.every(t=>normal(es+' '+eu+' '+extra).includes(t)))add('routes',tr(es,eu),'Gasteiztoria','#'+key,1);
    }
    for (const p of photos) if (photoMatches(p,terms)) {
      add('photos',p.title[lang],tr('Fotografía','Argazkia')+' · '+yearLabel(p),photoHash(p.id),normal(both(p.title)).includes(q) ? 1 : 5,photoSrc(p.id));
    }
    for (const e of Egunez.entries) {
      const head = normal([e.day,both(e.title),e.name].join(' '));
      const body = normal(both(e.body)+' '+both(storyById.get(e.story)?.name));
      if (terms.every(t=>head.includes(t) || body.includes(t))) {
        add('press',e.title[lang],tr('Hemeroteca','Hemeroteka')+' · '+e.day,'?lang='+lang+'&dia='+e.key+'#egunez',
          terms.every(t=>head.includes(t)) ? 2 : 7,e.image);
      }
    }
    for (const ch of data.chapters||[]) {
      const text = normal([both(ch.title),both(ch.summary),both(ch.kind),'cuadernos koadernoak',both(ch.period)].join(' '));
      if (terms.every(t=>text.includes(t))) add('routes',tVal(ch.title),tr('Cuaderno','Koadernoa')+' '+ch.number,ch.href,2,ch.cover);
    }
    for (const walk of walks) {
      const text = normal([both(walk.name),'paseos ibilaldiak',...walk.stops.flat()].join(' '));
      if (terms.every(t=>text.includes(t))) add('routes',tVal(walk.name),tr('Paseo','Ibilaldia')+' · '+walk.stops.length+' '+tr('paradas','geldialdi'),
        walkPage(walk.id),3,photoSrc(walk.cover));
    }
    if (placeIndex) {
      const idx = placeIndex[lang];
      for (const {e,label,score} of GasteizSearch.findAtlas(idx,q)) {
        add('atlas',label,tr('Atlas','Atlasa'),atlas({place:e.id,layer:e.layer}),score);
      }
      for (const hit of GasteizSearch.search({text:q,scope:'street',lang,allPlaces:placeIndex.streets}).slice(0,4)) {
        add('atlas',hit.label,hit.kind,atlas({q:hit.label}),hit.score/10);
      }
    }
    const groups = [
      ['',tr('Todo','Dena')],['stories',tr('Historias','Istorioak')],['podcast',tr('Pódcast','Podcastak')],['special',tr('Relatos especiales','Kontakizun bereziak')],['docs',tr('Documentos','Dokumentuak')],['3d',tr('Atlas 3D','3D Atlasa')],
      ['photos',tr('Fotos','Argazkiak')],['press',tr('Prensa','Prentsa')],['routes',tr('Recorridos','Ibilbideak')],['atlas',tr('Atlas','Atlasa')]
    ];
    if (new Set(hits.map(h => h.group)).size > 1) {
      for (const [id,label] of groups) {
        const n = id ? hits.filter(h=>h.group===id).length : hits.length;
        if (!n) continue;
        const b = make('button',label+' · '+n);
        b.setAttribute('aria-pressed',String(kindFilter===id));
        b.onclick = () => { kindFilter = id; results(); };
        kinds.append(b);
        if (focused && id===kindFilter) b.focus({preventScroll:true});
      }
    }
    const found = hits.filter(h=>!kindFilter || h.group===kindFilter).sort((a,b)=>a.score-b.score);
    count.textContent = found.length ? tr('Resultados','Emaitzak')+' · '+found.length :
      tr('Sin coincidencias. Prueba con otro nombre o busca en el mapa.','Ez dago emaitzarik. Probatu beste izen bat edo bilatu mapan.');
    const mapSearch = link(atlas({q:term}),tr('Buscar en el atlas','Bilatu atlasean')+' →');
    let start = 0;
    function append() {
      mapSearch.remove();
      for (const h of found.slice(start,start+12)) {
        const a = link(h.url), text = make('span');
        if (h.img) { const image = make('img'); image.alt=''; image.loading='lazy'; Pictures.set(image, h.img, '120px'); a.append(image); }
        else { const i = make('i'); i.innerHTML = icon('pin'); a.append(i); }
        text.append(make('small',h.kind),make('strong',h.label)); a.append(text); list.append(a);
      }
      start += 12;
      if (start < found.length) {
        const more = make('button',tr('Más resultados','Emaitza gehiago'));
        more.onclick = () => { const i = start; more.remove(); append(); list.children[i].focus(); };
        list.append(more);
      }
      list.append(mapSearch);
    }
    append();
  }
  function openSearch() {
    openMenu(false); finder.showModal(); query.focus(); query.select();
    results(); loadPlaces(); loadPhotos();
  }
  by('openSearch').onclick = openSearch;
  if (/Mac/.test(navigator.platform)) by('openSearch').querySelector('kbd').textContent = '⌘ K';
  query.oninput = () => { kindFilter = ''; finder.scrollTop = 0; results(); };
  query.form.onsubmit = e => {
    const first = by('results').querySelector('a');
    if (first) { e.preventDefault(); first.click(); }
  };
  finder.onkeydown = e => {
    // Chromium consumes Escape in a non-empty search field before dialog.cancel.
    if (e.key==='Escape' && !e.isComposing) { e.preventDefault(); finder.close(); return; }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    const choices = [query,...by('results').children];
    const i = choices.indexOf(e.target);
    if (i<0) return;
    e.preventDefault();
    choices[(i+(e.key === 'ArrowDown' ? 1 : -1)+choices.length)%choices.length].focus();
  };
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && nav.classList.contains('visible')) { openMenu(false); menu.focus(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault(); openSearch();
    }
  });

  function updateTitle() {
    const reader = by('kReader');
    if (reader.open || viewer.open) {
      const title = by(reader.open ? 'kTitle' : 'shotTitle');
      if (title) document.title = title.textContent+' · Gasteiztoria';
      return;
    }
    const section = {directory:'archivo-entradas',walks:'ibilaldiak',audio:'podcast',specials:'relatos',show:'erakusketa',records:'bilduma',stories:'hundred',photos:'argazkiak',saved:'gordeak'}[page];
    const heading = section && by(section);
    const name = heading?.querySelector('h2') || heading;
    const label = page==='guide' ? Notebooks.title() : page==='press' ? tr('Hemeroteca','Hemeroteka') : name?.textContent;
    document.title = 'Gasteiztoria · '+(label || tr('Vitoria-Gasteiz en el tiempo','Gasteiz denboran'));
  }
  function selectPage(name) {
    page = name;
    if (['photos','records','show','saved','stories'].includes(page)) loadPhotos();
    updateTitle();
    all('[data-page]').forEach(n => n.hidden = n.dataset.page !== page);
    const target = {directory:'#archivo-entradas',walks:'#ibilaldiak',audio:'#podcast',specials:'#relatos',home:'#hasiera',show:'#erakusketa',records:'#bilduma',stories:'#istorioak',press:'#egunez',photos:'#argazkiak',saved:'#gordeak',guide:'#koadernoak'}[page];
    for (const a of [...nav.querySelectorAll("a"),by('shelf')]) {
      if (a.hash === target) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    if (name === 'photos' && (photos.length || photoError)) showPhotos();
    renderSaved();
  }
  async function references(){
    const list=by('referenceList'),index=by('referenceIndex');
    const selected=index.value||new URLSearchParams(location.search).get('ref');
    let data;
    try{data=await getHistory()}catch{
      list.textContent=tr('No se han podido cargar las fuentes.','Ezin izan dira iturriak kargatu.');return;
    }
    const catalog=new Map();
    for(const f of data.phases.flatMap(g=>g.features)){
      const refs=[f.source,f.source2,...(f.moreSources||[])].filter(Boolean).map(k=>{
        const [url,name]=data.sources[k];return [url,name[lang]];
      });
      catalog.set(f.id,[f.name[lang],refs,'#bilduma/'+f.id,f.citation]);
    }
    for(const item of [...kaleakData,...ehunData].flatMap(g=>g.items)){
      const refs=item.links.map(url=>[url,new URL(url).hostname]);
      if(item.end)for(const e of egunezData.filter(e=>e.story===item.id&&e.key!=='estreno'))refs.push([e.url,e.name]);
      catalog.set('s-'+item.id,[item.title[lang],refs,'#kaleak/'+item.id,item.citation]);
    }
    index.replaceChildren();
    for(const [id,[title]] of [...catalog].sort((a,b)=>a[1][0].localeCompare(b[1][0],lang)))index.add(new Option(title,id));
    if(catalog.has(selected))index.value=selected;
    function show(){
      const [name,refs,back,citation]=catalog.get(index.value),ul=make('ul');
      const items=new Map();
      for(const [url,title] of refs){
        const base=url.split('#page=')[0],page=url.split('#page=')[1];
        if(!items.has(base))items.set(base,{title,url,pages:new Set()});
        if(page)items.get(base).pages.add(page);
      }
      for(const {title,url,pages} of items.values()){
        const li=make('li'),suffix=pages.size?' · '+tr('pág. ','orr. ')+[...pages].join(', '):'';
        li.append(link(url,title+suffix+' ↗'));ul.append(li);
      }
      list.replaceChildren(make('h3',name),...(citation?[make('p',citation)]:[]),ul,link(back,tr('Volver a la lectura','Itzuli irakurgaira')+' →'));
    }
    index.onchange=()=>{const u=new URL(location);u.searchParams.set('ref',index.value);history.replaceState(history.state,'',u);show()};
    show();
  }
  let lastSection = '';
  function route() {
    if(confirmation.open)confirmation.close();
    if (finder.open) finder.close();
    const hash = location.hash.slice(1);
    if (hash.startsWith('argazkia/')) {
      reading = false;
      if (!page) selectPage('photos');
      openPhoto(hash.slice(9));
      return;
    }
    const leavingPhoto = viewer.open && !hash.startsWith('kaleak/');
    if (leavingPhoto) {
      viewer.close();
      const url = new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
      focusSource?.focus({preventScroll:true});
      focusSource = null;
      updateTitle();
    }
    if (hash.startsWith('kaleak/')) {
      if (!page) selectPage('stories');
      reading = !!history.state?.streetReader;
      return;
    }
    if (hash === 'main' && page) return;
    const dest = by(hash.startsWith('relatos/')?'relatos':hash.startsWith('podcast/')?'podcast':hash.startsWith('bilduma/')?'bilduma':hash.startsWith('erakusketa/')?'erakusketa':hash);
    const name = dest?.closest('[data-page]')?.dataset.page || 'home';
    if (name==='references') references();
    if (name==='guide') Notebooks.show(dest);
    updateTitle();
    if (reading || leavingPhoto) {
      reading = false;
      if (page===name && (hash===lastSection || !hash && lastSection==='hasiera')) return;
    }
    if (leavingPhoto && page==='show' && name==='show')return;
    lastSection = hash;
    if (name !== page) {
      const changing = !!page;
      selectPage(name);
      if (changing) by('main').focus({preventScroll:true});
    }
    if (name==='show') museum.show(hash,photoError);
    if (name==='records') {
      if(hash==='rural'||hash.startsWith('rural/'))Rural.render(lang);
      museum.records(hash.startsWith('bilduma/')?hash.split('/')[1]:undefined);
    }
    if (hash === 'memory') {
      by('storyFilter').value = by('bookGroup').value = '';
      renderStories(); by('memory').open = true;
    }
    if (name==='audio'||name==='specials'||name==='directory'||name==='walks'||name==='show'||name==='records'||['', 'hasiera','istorioak','argazkiak','gordeak','egunez','koadernoak','atlasa','jauziak','historia','industria','siglo-xix','guerra','concejos','iturriak'].includes(hash)) window.scrollTo(0,0);
    else dest?.scrollIntoView();
  }
  function localize() {
    translated.forEach(([n,eu]) => n.textContent = tr(n.dataset.es,eu));
    labels.forEach(([n,eu]) => {
      const value = tr(n.dataset.labelEs,eu);
      n.setAttribute('aria-label',value);
      if (n.tagName === 'INPUT') n.placeholder = value;
      else n.title = value;
    });
    if(by('recordsIndex')&&window.GTRecords)by('recordsIndex').href=GTRecords.path(lang);
    Rural.render(lang);
    if(page==='references')references();
    query.form.elements.lang.value = lang;
    all('[data-atlas],[data-view]').forEach(a => a.href = atlas(Object.fromEntries(new URLSearchParams(a.dataset.view || ''))));
    const zone = by('photoZone'), selected = zone.value;
    zone.replaceChildren(new Option(tr('Todas las zonas','Eremu guztiak'),''));
    Object.entries(areas).sort((a,b)=>a[1][lang].localeCompare(b[1][lang],lang)).forEach(([id,label])=>zone.add(new Option(label[lang],id)));
    zone.value = selected;
    if (page==='guide') Notebooks.show(by(lastSection));
    if (page==='show'&&!viewer.open) museum.show(location.hash.slice(1),photoError);
    if (page==='records') museum.records();
    renderTrip(); renderWalks(); updateTitle();
    if (page === 'photos' && (photos.length || photoError)) showPhotos();
    renderSaved();
  }
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  // A language switch inside a reader changes the query as well as the hash.
  // Some history traversals then emit popstate alone. Handle both exactly once.
  let popped;
  window.addEventListener('popstate', () => {
    popped = location.href;
    route();
  });
  window.addEventListener('hashchange', event => {
    if (popped !== event.newURL) route();
    popped = null;
  });
  window.addEventListener('pageshow',renderSaved);
  document.addEventListener('notebooksready',()=>{
    if (page==='guide') { Notebooks.show(by(lastSection)); updateTitle(); }
    if (finder.open) results();
  });
  let photoRequest;
  function loadPhotos(){
    if(photoRequest)return;
    by('photoCount').textContent = tr('Cargando fotografías…','Argazkiak kargatzen…');
    photoRequest=read('city/photos.json?v=116b').then(data => {
      featurePhotos = data.featurePhotos || {};
      areas = {centro:{es:'Centro',eu:'Erdialdea'},...data.areas};
      photos = data.photos.map(p => ({...p,search:normal([both(p.title),both(p.caption),both(p.date),p.author,p.ref,both(areas[p.group])].join(' '))}));
      photoById = new Map(photos.map(p=>[p.id,p]));
      localize();
      if (finder.open) results();
      if (location.hash.startsWith('#argazkia/')) route();
    }).catch(() => {
      photoError=true; showPhotos();
      if(page==="show")museum.show(location.hash.slice(1),true);
      if (location.hash.startsWith('#argazkia/')) route();
    });
  }
  localize(); route();
})();

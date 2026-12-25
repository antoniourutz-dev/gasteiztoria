const es = {
  streetEntry: 'Street View · Elegir punto',
  menu: 'Navegación',
  langSwitch: 'Idioma',
  chaptersLabel: 'Índice de cuadernos',
  years: 'Selección de año',
  modes: 'Modo de visualización',
  walkNav: 'Navegación entre paradas',
  photoTabsLabel: 'Fotografías históricas de la parada',
  navAtlas: 'Atlas',
  navJumps: '3 saltos',
  navStory: 'Historia',
  navSources: 'Fuentes',
  tag: 'ZARAMAGA · MAYO DE 1959',
  hero: '¿Qué espera tanta gente en un <em>descampado?</em>',
  intro: 'Fíjate en los zapatos. Hay hierba bajo los pies. Pronto se levantarán aquí las primeras viviendas.',
  explore: 'Abrir el atlas',
  navStories: 'Relatos',
  collection: '¿Qué había aquí antes?',
  readStory: 'Leer la historia →',
  allStories: 'Todas las historias',
  lostPlaces: 'La Vitoria desaparecida',
  lostNote: 'Lugares desaparecidos y transformados. Las fechas señalan aperturas, derribos u otros cambios. Algunas ubicaciones del atlas son aproximadas.',
  orderStories: 'Orden de las historias',
  editorialOrder: 'Destacadas',
  timelineOrder: 'Más antiguas primero',
  filterStories: 'Buscar entre las historias',
  noStories: 'Sin resultados. Prueba otro nombre o abre el atlas.',
  routeEntry: 'Hacer la ruta',
  jumpsEntry: 'Los 3 saltos urbanos',
  heroPlace: 'El Ensanche y el ferrocarril · 1958',
  chaptersTag: 'ÍNDICE DE CUADERNOS',
  chaptersHint: 'Un atlas vivo organizado en cuadernos temáticos y recorridos.',
  atlasTag: 'ATLAS HISTÓRICO · CUADERNO 01',
  atlasTitle: 'De La Florida a la estación',
  atlasIntro: 'La estación, La Florida y el Ensanche en el mismo encuadre. Elige un año y compáralo con la vista actual.',
  routeMode: 'Ruta guiada',
  freeMode: 'Atlas libre',
  walkTag: 'RECORRIDO GUIADO',
  walkTitle: 'Elige una parada',
  then: 'Ver antes',
  zoom: 'Acercar a la parada',
  range: 'Mueve la línea divisoria',
  period: 'ELIGE UN AÑO',
  plannedHeading: 'Otras épocas (en el atlas completo)',
  noticeThis: 'Fíjate en el mapa: ',
  deepDiveToggle: 'Profundizar y evidencias',
  prev: 'Anterior',
  next: 'Siguiente',
  photoModuleTag: 'FOTOGRAFÍA HISTÓRICA · GEOLOCALIZADA',
  archiveRecord: 'Ficha de archivo',
  openPhotoInMap: 'Ubicar en el atlas completo',
  geoNote: 'Las imágenes muestran la misma zona a la misma escala. El plano de 1888 puede presentar leves desajustes.',
  jumpsTag: 'CUADERNO 02 · CRECIMIENTO URBANO',
  jumpsTitle: 'Los 3 grandes saltos urbanos',
  jumpsIntro: 'De la colina medieval de 1181 al Ensanche del siglo XIX y a la expansión industrial del XX: tres saltos explican la forma de Vitoria-Gasteiz.',
  storyTag: 'CUADERNO 03 · EDAD MEDIA',
  storyTitle: '¿Qué ocurrió en 1181?',
  storyDek: 'El fuero nos da una fecha. La arqueología, en cambio, muestra las huellas de una población anterior.',
  e1: 'DOCUMENTADO',
  proof1: 'En 1181, Sancho VI el Sabio otorgó el fuero a la villa, que aparece con el nombre de Nova Victoria en el documento.',
  city: 'Ficha del Ayuntamiento',
  e2: '¿QUÉ ACLARA LA ARQUEOLOGÍA?',
  proof2: 'Las excavaciones han sacado a la luz restos de una población anterior a 1181. El fuero no marca la llegada de los primeros habitantes.',
  research: 'Investigación de la UPV/EHU',
  creditsTag: 'PROCEDENCIA DE LAS IMÁGENES',
  creditsTitle: 'Fuentes y créditos',
  photoCredit: 'Fotografía del parque de La Florida (1890–1900)',
  photoChange: 'Imagen redimensionada.',
  routePhotosTag: 'Fotografías de archivo del recorrido',
  routePhotosIntro: 'Photo Araba (<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>, uso no comercial):',
  source1888: 'Plano de Dionisio Casañal',
  geo: 'Georreferenciación: geoEuskadi',
  source1958: 'Ortofoto aérea histórica de Álava de 1958',
  source2024: 'Ortofoto de Álava',
  edition: 'Atlas histórico y cuadernos'
};

const initial = Object.fromEntries([...document.querySelectorAll('[data-t]')].map(e => [e.dataset.t, e.innerHTML]));
const initialLabels = Object.fromEntries([...document.querySelectorAll('[data-label]')].map(e => [e.dataset.label, e.getAttribute('aria-label') || '']));

const ui = {
  eu: {
    seeSource: 'Ikusi iturria',
    openAtlas: 'Ireki atlas osoan',
    plannedBadge: 'Laster koadernoan',
    stopPrefix: 'GELDIALDIA',
    backStart: 'Hasierara itzuli',
    next: 'Hurrengoa',
    showNow: 'Ikusi orain',
    showPast: 'Ikusi lehen',
    fullMap: 'Ikusi mapa osoa',
    zoomStop: 'Hurbildu geldialdira',
    socioTitle: 'Testuinguru historiko-soziala',
    cartoTitle: 'Testuinguru kartografikoa',
    sourcesTitle: 'Iturriak eta bibliografia',
    primaryTitle: 'Lehen mailako aipuak',
    biblioTitle: 'Erreferentziazko bibliografia',
    metaYear: 'Urtea',
    metaAuthor: 'Egilea',
    metaArchive: 'Artxiboa',
    metaSignature: 'Signatura',
    metaLicense: 'Lizentzia',
    nonCommercial: 'erabilera ez-komertziala',
    altCity: 'Gasteiz, '
  },
  es: {
    seeSource: 'Ver la fuente',
    openAtlas: 'Abrir en el atlas',
    plannedBadge: 'Próximamente en portada',
    stopPrefix: 'PARADA',
    backStart: 'Volver al inicio',
    next: 'Siguiente',
    showNow: 'Ver ahora',
    showPast: 'Ver antes',
    fullMap: 'Ver mapa completo',
    zoomStop: 'Acercar a la parada',
    socioTitle: 'Contexto histórico-social',
    cartoTitle: 'Contexto cartográfico',
    sourcesTitle: 'Fuentes y bibliografía',
    primaryTitle: 'Citas de fuentes primarias',
    biblioTitle: 'Bibliografía de referencia',
    metaYear: 'Año',
    metaAuthor: 'Autoría',
    metaArchive: 'Archivo',
    metaSignature: 'Signatura',
    metaLicense: 'Licencia',
    nonCommercial: 'uso no comercial',
    altCity: 'Vitoria-Gasteiz, '
  }
};

const fallbackData = {
  chapters: [],
  atlasLayers: [
    {
      id: '1888',
      shortLabel: '1888',
      status: 'available',
      image: '1888.webp',
      sourceAnchor: '#source1888',
      heading: { eu: 'Hiria plano batean', es: 'La ciudad en un plano' },
      summary: {
        eu: 'Jarraitu trenbidearen marra. Casañalen planoak hiriaren eta inguruko lur irekien arteko kontrastea erakusten du.',
        es: 'Sigue el trazado del ferrocarril. El plano de Casañal muestra el contraste entre la ciudad y los terrenos abiertos de su entorno.'
      }
    },
    {
      id: '1958',
      shortLabel: '1958',
      status: 'available',
      image: '1958.webp',
      sourceAnchor: '#source1958',
      heading: { eu: 'Hiria airetik', es: 'La ciudad desde el aire' },
      summary: {
        eu: 'Bilatu trenbidea irudiaren behealdean. Mugitu banalerroa eta begiratu nola aldatu diren inguruko etxadiak.',
        es: 'Localiza la vía en la parte inferior. Mueve la separación y fíjate en cómo han cambiado las manzanas de alrededor.'
      }
    },
    {
      id: '2024',
      shortLabel: '2024',
      status: 'available',
      image: '2024.webp',
      sourceAnchor: '#source2024',
      heading: { eu: 'Gaur egungo Gasteiz', es: 'La ciudad actual' },
      summary: {
        eu: 'Aztertu gaurko hiria. Itzuli 1888ra edo 1958ra, kaleei eta trenbideari berriro begiratzeko.',
        es: 'Explora la vista de hoy. Vuelve a 1888 o 1958 para comparar el trazado de las calles y del ferrocarril.'
      }
    }
  ],
  urbanJumps: [],
  route: {
    stops: [
      {
        id: 'florida',
        pos: [31.36, 48.13],
        year: '1888',
        name: { eu: 'Florida', es: 'La Florida' },
        title: { eu: 'Hiriaren ertzeko lorategia', es: 'Un jardín en el borde de la ciudad' },
        story: {
          eu: 'Florida parkea 1820an sortu zen. 1855ean handitu zuten, Santa Klara komentuaren baratzeak baliatuta. Ordura arte baratze izandako lurrak paseatzeko eta elkartzeko toki bihurtu ziren.',
          es: 'La Florida nació en 1820 y se amplió en 1855 sobre las huertas del convento de Santa Clara. Un terreno de huertas pasó a ser un lugar de paseo y encuentro.'
        },
        look: {
          eu: 'Bilatu parkearen berdegunea 2024ko irudian, eta alderatu 1888ko planoan ageri den lorategiarekin.',
          es: 'Localiza la mancha verde de 2024 y compárala con el jardín que dibujó Casañal en 1888.'
        },
        source: {
          url: 'https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/92/00/89200.pdf#page=1',
          label: { eu: 'Udalaren parkearen historia', es: 'Historia del parque, Ayuntamiento' }
        },
        photos: [
          {
            id: 'florida-elorza',
            title: { eu: 'Floridako parkea', es: 'Parque de La Florida' },
            year: { eu: '1890–1900', es: '1890–1900' },
            author: 'Lorenzo Elorza',
            archive: { eu: 'Photo Araba · Arabako Lurralde Historikoaren Agiritegia', es: 'Photo Araba · Archivo del Territorio Histórico de Álava' },
            archiveUrl: 'https://photo.araba.eus/s/photoaraba/item/94268',
            signature: 'ATHA-BAR-PV-006-064',
            license: 'CC BY 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
            imageUrl: 'florida-archivo.webp',
            cameraNote: {
              eu: 'Parkeko pasealekuen ikuspegia; kameraren puntu zehatza ez dago artxiboan zehaztuta.',
              es: 'Vista aproximada desde los paseos interiores del parque; el punto exacto de cámara no figura en catálogo.'
            }
          }
        ]
      },
      {
        id: 'zabalgunea',
        pos: [50.05, 52.15],
        year: '1888',
        name: { eu: 'Zabalgunea', es: 'El Ensanche' },
        title: { eu: 'Erdigunea hegoaldera zabaldu zen', es: 'El centro se abrió hacia el sur' },
        story: {
          eu: '1865ean onartu zen zabalgune-plana. Dato kaleak, garai hartan Geltoki kalea izenekoak, gaurko Espainia plaza eta geltokia lotzen ditu.',
          es: 'El plan de ensanche se aprobó en 1865. La calle Dato, entonces calle de la Estación, une la actual plaza de España con el ferrocarril.'
        },
        look: {
          eu: 'Jarraitu kale zuzenari geltokiraino. Planoan ikusten da hirigune zaharraren eta zabalgunearen arteko aldea.',
          es: 'Sigue esa calle recta hasta la estación. En el plano puedes distinguir el trazado del casco antiguo del de las nuevas manzanas.'
        },
        source: {
          url: 'https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/04/63/80463.pdf#page=14',
          label: { eu: 'XIX. mendeko Zabalgunea, Udala', es: 'El Ensanche del siglo XIX, Ayuntamiento' }
        },
        photos: [
          {
            id: 'dato-1911',
            title: { eu: 'Dato, Geltoki kalea zenean', es: 'Dato cuando aún era la calle de la Estación' },
            year: { eu: '1911 (katalogoa)', es: '1911 (catálogo)' },
            author: 'Pío Luis Larrañaga',
            archive: { eu: 'Photo Araba · Arabako Probintziako Agiritegi Historikoa', es: 'Photo Araba · Archivo Histórico Provincial de Álava' },
            archiveUrl: 'https://photo.araba.eus/s/photoaraba/item/117655',
            signature: 'ES.01059.AHPA.POS.02768',
            license: 'CC BY-NC-SA 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
            imageUrl: 'city/photos/dato-1911.webp',
            mapPhotoUrl: 'mapa.html?foto=dato-1911',
            cameraNote: {
              eu: 'Dato kalearen hasieratik gertu, Posta kalean.',
              es: 'Vista aproximada desde el arranque de Dato junto a Postas.'
            }
          }
        ]
      },
      {
        id: 'geltokia',
        pos: [49.47, 70.59],
        year: '1958',
        name: { eu: 'Geltokia', es: 'La estación' },
        title: { eu: 'Hiria trenbidearen bi aldeetan', es: 'La ciudad a ambos lados de la vía' },
        story: {
          eu: 'Trenbidea XIX. mendean iritsi zen; gaur egungo geltokiaren eraikina, ordea, 1934koa da. Ez dira gauza bera trenaren etorrera eta gaur ikusten dugun eraikinaren historia.',
          es: 'El ferrocarril llegó en el siglo XIX, pero el edificio actual de la estación es de 1934. La llegada del tren y la historia del edificio que vemos hoy son dos cosas distintas.'
        },
        look: {
          eu: 'Alderatu trenbidearen bi aldeak 1958ko eta 2024ko irudietan. Zer aldatu da gehien?',
          es: 'Compara ambos lados de la vía en las vistas de 1958 y 2024. ¿Qué ha cambiado más?'
        },
        source: {
          url: 'https://www.adif.es/w/vitoria-gasteiz',
          label: { eu: 'Geltokiaren fitxa, Adif', es: 'Ficha de la estación, Adif' }
        },
        photos: [
          {
            id: 'estacion',
            title: { eu: 'Dato kalea geltokitik', es: 'Dato desde la estación' },
            year: { eu: '1940–1960 (gutxi gorabehera)', es: '1940–1960 (aprox.)' },
            author: 'López de Guereñu',
            archive: { eu: 'Photo Araba · Arabako Lurralde Historikoaren Agiritegia', es: 'Photo Araba · Archivo del Territorio Histórico de Álava' },
            archiveUrl: 'https://photo.araba.eus/s/photoaraba/item/53698',
            signature: 'ES.01059.ATHA.GUE.CD.04229',
            license: 'CC BY-NC-SA 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
            imageUrl: 'city/photos/estacion.webp',
            mapPhotoUrl: 'mapa.html?foto=estacion',
            cameraNote: {
              eu: 'Geltoki barrutik Dato kalerantz begira hartutako irudia.',
              es: 'Vista hacia la calle Dato desde el interior de la estación.'
            }
          }
        ]
      }
    ]
  },
  story1181: null
};

let data = fallbackData;
let lang = 'eu';
let year = '1888';
let stop = 0;
let photoIdx = 0;
let mode = 'route';
let zoom = false;

try {
  const qLang = new URLSearchParams(location.search).get('lang');
  const saved = qLang || localStorage.getItem('gasteizLang') || sessionStorage.getItem('gasteizLang');
  if (saved === 'es' || saved === 'eu') lang = saved;
} catch {}

const $ = id => document.getElementById(id);

function tVal(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.eu || obj.es || '';
}

function withLang(url) {
  if (!url || !url.startsWith('mapa.html')) return url;
  const [pathPart, hashPart] = url.split('#');
  const [base, query] = pathPart.split('?');
  const params = new URLSearchParams(query || '');
  params.set('lang', lang);
  const current = new URLSearchParams({ lang });
  if (params.has('foto')) {
    current.set('place', 'foto/' + params.get('foto'));
    current.set('layer', 'photos');
  } else if (params.has('fase')) {
    current.set('layer', params.get('fase'));
  } else if (params.has('izq') && params.has('der')) {
    current.set('left', params.get('izq'));
    current.set('right', params.get('der'));
    current.set('compare', '1');
  } else {
    return base + '?' + params.toString() + (hashPart ? '#' + hashPart : '');
  }
  return 'atlas-02?' + current;
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function getAvailableLayers() {
  return (data.atlasLayers || []).filter(l => l.status === 'available');
}

function getPlannedLayers() {
  return (data.atlasLayers || []).filter(l => l.status === 'planned');
}

function getLayer(id) {
  return (data.atlasLayers || []).find(l => l.id === id) || getAvailableLayers()[0];
}

function renderChapters() {
  const list = $('chaptersList');
  if (!list) return;
  list.replaceChildren();
  const chapters = data.chapters || [];
  const band = $('koadernoak');
  if (band) band.hidden = chapters.length === 0;
  for (const ch of chapters) {
    const href = withLang(ch.href);
    const link = el('a', { className: 'chapterCard', href }, [
      Pictures.set(el('img', {alt:'', loading:'lazy'}), ch.cover),
      el('div', { className: 'chapterTop' }, [
        el('span', { className: 'chapterNum', textContent: ch.number }),
        el('span', { className: 'chapterPeriod', textContent: tVal(ch.period) })
      ]),
      el('h3', { className: 'chapterTitle', textContent: tVal(ch.title) }),
      el('p', { className: 'chapterSummary', textContent: tVal(ch.summary) })
    ]);
    list.append(el('li', {}, [link]));
  }
}

function renderLayers() {
  const datesBox = $('layerDates');
  const available = getAvailableLayers();
  if (datesBox && available.length) {
    datesBox.replaceChildren();
    for (const layer of available) {
      const btn = el('button', {
        type: 'button',
        'data-year': layer.id,
        'aria-pressed': String(layer.id === year),
        textContent: layer.shortLabel || layer.id,
        onClick: () => {
          year = layer.id;
          if (+$('ratio').value < 10 || +$('ratio').value > 90) {
            $('ratio').value = '55';
            slide();
          }
          render();
          slide();
          drawRoute();
        }
      });
      datesBox.append(btn);
    }
  }

  const plannedBox = $('plannedLayers');
  const plannedList = $('plannedList');
  const planned = getPlannedLayers();
  if (plannedBox && plannedList) {
    plannedList.replaceChildren();
    plannedBox.hidden = planned.length === 0;
    for (const layer of planned) {
      const card = el('a', {
        className: 'plannedChip',
        href: withLang(layer.mapaUrl),
        title: tVal(layer.summary)
      }, [
        el('span', { className: 'plannedLabel', textContent: tVal(layer.label) }),
        el('span', { className: 'plannedMeta', textContent: ui[lang].openAtlas + ' →' })
      ]);
      plannedList.append(card);
    }
  }
}

function renderDeepDive(container, deepDive) {
  if (!container) return;
  container.replaceChildren();
  if (!deepDive) return;
  const words = ui[lang];

  if (deepDive.socioHistorical) {
    container.append(el('section', { className: 'deepBlock' }, [
      el('h4', { textContent: words.socioTitle }),
      el('p', { textContent: tVal(deepDive.socioHistorical) })
    ]));
  }

  if (deepDive.cartographic) {
    const cartoChildren = [
      el('h4', { textContent: words.cartoTitle }),
      el('p', { textContent: tVal(deepDive.cartographic) })
    ];
    if (deepDive.relatedMapLink && deepDive.relatedMapLink.href) {
      cartoChildren.push(el('p', { className: 'deepAction' }, [
        el('a', {
          href: withLang(deepDive.relatedMapLink.href),
          textContent: tVal(deepDive.relatedMapLink.label) + ' →'
        })
      ]));
    }
    container.append(el('section', { className: 'deepBlock' }, cartoChildren));
  }

  const readyPrimary = (deepDive.primaryExcerpts || []).filter(item => item && item.ready && item.quote);
  if (readyPrimary.length) {
    const items = readyPrimary.map(item => el('li', {}, [
      el('blockquote', { textContent: tVal(item.quote) }),
      item.citation ? el('cite', { textContent: tVal(item.citation) }) : null
    ]));
    container.append(el('section', { className: 'deepBlock' }, [
      el('h4', { textContent: words.primaryTitle }),
      el('ul', { className: 'deepList' }, items)
    ]));
  }

  const verifiedSources = (deepDive.sources || []).filter(s => s && s.url);
  const readyBiblio = (deepDive.bibliography || []).filter(b => b && b.ready && b.citation);
  if (verifiedSources.length || readyBiblio.length) {
    const listItems = [];
    for (const src of verifiedSources) {
      listItems.push(el('li', {}, [
        el('a', { href: src.url, textContent: tVal(src.label) })
      ]));
    }
    for (const bib of readyBiblio) {
      listItems.push(el('li', { textContent: tVal(bib.citation) }));
    }
    container.append(el('section', { className: 'deepBlock' }, [
      el('h4', { textContent: words.sourcesTitle }),
      el('ul', { className: 'deepList' }, listItems)
    ]));
  }
}

function renderJumps() {
  const grid = $('jumpsGrid');
  if (!grid) return;
  grid.replaceChildren();
  const jumps = data.urbanJumps || [];
  const band = $('jauziak');
  if (band) band.hidden = jumps.length === 0;

  for (const jump of jumps) {
    const actions = el('div', { className: 'jumpActions' });
    for (const link of jump.links || []) {
      const isMapa = link.kind === 'mapa';
      const a = el('a', {
        className: 'jumpLink' + (isMapa ? ' isAtlas' : ''),
        href: isMapa ? withLang(link.href) : link.href,
        textContent: tVal(link.label)
      });
      if (link.kind === 'atlasStop') {
        a.addEventListener('click', () => {
          if (typeof link.stop === 'number') {
            stop = Math.min(link.stop, data.route.stops.length - 1);
            photoIdx = 0;
          }
          if (link.year) year = link.year;
          mode = 'route';
          $('ratio').value = '55';
          render();
          slide();
          drawRoute();
        });
      }
      actions.append(a);
    }

    grid.append(el('li', { className: 'jumpCard' }, [
      Pictures.set(el('img', {alt:'', loading:'lazy'}), ['city/photos/portalon-1955.webp','1888.webp','city/photos/zaramaga-primera-piedra.webp'][grid.children.length]),
      el('div', { className: 'jumpHead' }, [
        el('span', { className: 'jumpNum', textContent: jump.number }),
        el('span', { className: 'jumpPeriod', textContent: tVal(jump.period) })
      ]),
      el('h3', { textContent: tVal(jump.title) }),
      el('p', { textContent: tVal(jump.summary) }),
      actions
    ]));
  }
}

function renderStopPhoto(item) {
  const photos = item.photos || [];
  if (!photos.length) return;
  if (photoIdx >= photos.length) photoIdx = 0;
  const photo = photos[photoIdx];
  const words = ui[lang];

  const tabs = $('stopPhotoTabs');
  if (tabs) {
    tabs.replaceChildren();
    tabs.hidden = photos.length < 2;
    photos.forEach((p, idx) => {
      const rawYear = tVal(p.year);
      const match = rawYear.match(/\d{4}(?:[–-]\d{4})?/);
      const shortYear = match ? match[0] : rawYear.replace(/\s*\(.*?\)\s*/g, '');
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === photoIdx),
        textContent: shortYear,
        onClick: () => {
          photoIdx = idx;
          renderStopPhoto(item);
          tabs.children[idx]?.focus({preventScroll:true});
        }
      });
      tabs.append(btn);
    });
  }

  const img = $('stopImage');
  if (img) {
    if (img.getAttribute('src') !== photo.imageUrl) img.src = photo.imageUrl;
    img.alt = tVal(photo.title) + ' · ' + tVal(photo.year);
  }

  if ($('stopPhotoTitle')) $('stopPhotoTitle').textContent = tVal(photo.title);
  if ($('stopCameraNote')) $('stopCameraNote').textContent = tVal(photo.cameraNote);

  const meta = $('stopPhotoMeta');
  if (meta) {
    meta.replaceChildren();
    const isNC = (photo.license || '').includes('NC');
    const licenseNode = photo.licenseUrl
      ? el('span', {}, [
          el('a', { href: photo.licenseUrl, textContent: photo.license }),
          isNC ? ' (' + words.nonCommercial + ')' : ''
        ])
      : document.createTextNode(photo.license || '');

    const rows = [
      [words.metaYear, tVal(photo.year)],
      [words.metaAuthor, photo.author],
      [words.metaArchive, tVal(photo.archive)],
      [words.metaSignature, photo.signature],
      [words.metaLicense, licenseNode]
    ];
    for (const [label, value] of rows) {
      if (!value) continue;
      meta.append(
        el('div', { className: 'metaRow' }, [
          el('dt', { textContent: label }),
          el('dd', {}, [typeof value === 'string' ? value : value])
        ])
      );
    }
  }

  const archiveLink = $('stopPhotoArchiveLink');
  if (archiveLink) {
    archiveLink.hidden = !photo.archiveUrl;
    if (photo.archiveUrl) archiveLink.href = photo.archiveUrl;
  }

  const mapLink = $('stopPhotoMapLink');
  if (mapLink) {
    mapLink.hidden = !photo.mapPhotoUrl;
    if (photo.mapPhotoUrl) mapLink.href = withLang(photo.mapPhotoUrl);
  }
}

function syncMapaLinks() {
  document.querySelectorAll('[data-mapa-link]').forEach(a => {
    a.setAttribute('href', withLang(a.dataset.mapaLink));
  });
}

const storyFilter = document.getElementById('storyFilter');
const normalizeStory = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-/]/g, ' ');

const memoryPanel = document.getElementById('memory');
const moreStories = document.getElementById('moreStories');
let shown = 8;

function renderMemory(filter) {
  const list = document.getElementById('memoryList');
  const eu = lang === 'eu';
  const open = [...list.querySelectorAll('details[open]')].map(e=>e.id);
  list.replaceChildren();
  const groups = eu ? ['Lana eta merkataritza','Aisialdia','Elizak eta komentuak','Etxeak eta harresiak']
                    : ['Trabajo y comercio','Ocio','Iglesias y conventos','Casas y murallas'];
  let count = 0;
  groups.forEach((name,index)=>{
    const entries = memoryPlaces.filter(p => p.group === index+1 &&
      [...Object.values(p.name),p.year,...Object.values(p.text)].some(x=>normalizeStory(x).includes(filter)));
    if (!entries.length) return;
    count += entries.length;
    const block = document.createElement('details');
    block.id = 'memory-'+index;
    block.open = Boolean(filter) || open.includes(block.id);
    const heading = document.createElement('summary');
    heading.textContent = name+' · '+entries.length;
    block.append(heading);
    for(const entry of entries){
      const section = document.createElement('article');
      const title = document.createElement('h3');
      title.textContent = entry.name[lang] + (entry.year==='—' ? '' : ' · '+entry.year);
      const body = document.createElement('p');
      body.textContent = entry.text[lang];
      section.append(title,body);
      if(entry.place==='convento-magdalena'){
        const story=document.createElement('a');
        story.href='#kaleak/vg-magdalena';
        story.textContent=eu?'Komentutik ihesi →':'La fuga de las monjas →';
        section.append(story);
      }
      if(entry.place || entry.atlasId){
        const map=document.createElement('a');
        map.href='atlas-02?'+new URLSearchParams({lang,place:entry.place||entry.atlasId,layer:'lost'});
        map.textContent=eu?'Ikusi atlasean →':'Situar en el atlas →';
        section.append(map);
      }
      if(entry.source){
        const a = document.createElement('a');
        a.href = entry.source;
        a.textContent = entry.source ? (eu?'Iturria ↗':'Fuente ↗') : (eu?'Ikusi atlasean →':'Situar en el atlas →');
        section.append(a);
      }
      block.append(section);
    }
    list.append(block);
  });
  memoryPanel.hidden = !count;
  memoryPanel.querySelector('b').textContent = count;
}

function renderStories(){
 const filter=normalizeStory(storyFilter.value.trim());
 renderMemory(filter);
 Ehun.list(lang,filter,shown,normalizeStory);
 $('clearStories').hidden=!filter && !$('bookGroup').value && $('storyOrder').value==='editorial';
}
$('clearStories').onclick=()=>{
 storyFilter.value=$('bookGroup').value='';
 $('storyOrder').value='editorial';shown=8;renderStories();storyFilter.focus();
};
moreStories.onclick=()=>{
 const index=$('storyCards').childElementCount;
 shown+=8;renderStories();
 $('storyCards').children[index]?.querySelector('a')?.focus();
};
for(const id of ['storyFilter','bookGroup','storyOrder']){
 $(id).addEventListener(id==='storyFilter'?'input':'change',()=>{shown=8;renderStories()});
}
if(location.hash==='#memory') memoryPanel.open = true;


function render() {
  renderKaleak(lang);
  Ehun.render(lang);
  renderStories();
  document.documentElement.lang = lang;
  document.title = lang === 'es'
    ? 'Gasteiztoria · Vitoria-Gasteiz en el tiempo'
    : 'Gasteiztoria · Gasteiz denboran';

  document.querySelectorAll('[data-t]').forEach(e => {
    const v = (lang === 'es' ? es : initial)[e.dataset.t];
    if (v !== undefined) e.innerHTML = v;
  });
  document.querySelectorAll('[data-label]').forEach(e => {
    const label = lang === 'es' ? es[e.dataset.label] : initialLabels[e.dataset.label];
    if (label) e.setAttribute('aria-label', label);
  });
  document.querySelectorAll('[data-lang]').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  });

  renderNotebookData();
}

function renderNotebookData() {
  syncMapaLinks();
  renderChapters();
  renderLayers();
  renderJumps();

  const currentLayer = getLayer(year);
  const single = year === '2024';
  $('past').hidden = single;
  $('divider').hidden = single;
  $('pastYear').hidden = single;
  document.querySelector('.slider').hidden = single;

  if (!single && currentLayer && currentLayer.image && $('past').getAttribute('src') !== currentLayer.image) {
    $('past').src = currentLayer.image;
  }
  $('past').alt = ui[lang].altCity + year;
  $('today').alt = ui[lang].altCity + '2024';
  $('pastYear').textContent = year;

  if (currentLayer) {
    $('yearTitle').textContent = tVal(currentLayer.heading);
    $('yearText').textContent = tVal(currentLayer.summary);
    const carto = $('yearCarto');
    if (carto) {
      const note = tVal(currentLayer.cartographicContext);
      carto.textContent = note;
      carto.hidden = !note;
    }
    $('yearSource').textContent = ui[lang].seeSource;
    $('yearSource').href = currentLayer.sourceAnchor || '#iturriak';

    const rel = $('yearRelated');
    if (rel) {
      if (currentLayer.relatedLayerUrl) {
        rel.hidden = false;
        rel.href = withLang(currentLayer.relatedLayerUrl);
        rel.textContent = tVal(currentLayer.relatedLayerLabel) + ' →';
      } else {
        rel.hidden = true;
      }
    }
  }

  if (data.story1181 && data.story1181.deepDive) {
    renderDeepDive($('storyDeepDiveBody'), data.story1181.deepDive);
  }
}

function slide() {
  const v = $('ratio').value;
  $('map').style.setProperty('--cut', v + '%');
  $('pct').textContent = v + '%';
  if (year !== '2024') {
    $('pastYear').hidden = +v < 9;
    $('todayYear').hidden = +v > 91;
  } else {
    $('todayYear').hidden = false;
  }
}

function updateSwitch() {
  const showingPast = +$('ratio').value === 100;
  $('thenNow').textContent = showingPast ? ui[lang].showNow : ui[lang].showPast;
  $('thenNow').setAttribute('aria-pressed', String(showingPast));
}

function drawRoute() {
  const stops = data.route.stops;
  if (!stops || !stops.length) return;
  const live = mode === 'route';
  const item = stops[stop] || stops[0];
  const words = ui[lang];

  ['routeTop', 'routeDetail', 'pins', 'zoomStop'].forEach(x => {
    $(x).hidden = !live;
  });
  $('thenNow').hidden = year === '2024';
  $('zoomStop').textContent = zoom ? words.fullMap : words.zoomStop;
  $('zoomStop').setAttribute('aria-pressed', String(zoom));

  const focus = live && zoom;
  $('mapPlane').style.setProperty('--magnification', focus ? '1.45' : '1');
  $('mapPlane').style.setProperty('--fx', item.pos[0] + '%');
  $('mapPlane').style.setProperty('--fy', item.pos[1] + '%');

  updateSwitch();

  document.querySelectorAll('[data-mode]').forEach(x => {
    x.setAttribute('aria-pressed', String(x.dataset.mode === mode));
  });
  document.querySelectorAll('[data-stop]').forEach(x => {
    const i = +x.dataset.stop;
    const stopItem = stops[i];
    if (!stopItem) return;
    const label = tVal(stopItem.name);
    if (i === stop) x.setAttribute('aria-current', 'step');
    else x.removeAttribute('aria-current');
    if (x.classList.contains('pin')) x.setAttribute('aria-label', label);
    else x.textContent = (i + 1) + ' · ' + label;
  });

  const stopName = tVal(item.name);
  $('stopProgress').textContent = words.stopPrefix + ' ' + (stop + 1) + ' / ' + stops.length + ' · ' + stopName.toUpperCase();
  $('stopTitle').textContent = tVal(item.title);
  $('stopStory').textContent = tVal(item.story);
  $('stopLook').textContent = tVal(item.look);
  $('stopSource').textContent = tVal(item.source && item.source.label);
  $('stopSource').href = (item.source && item.source.url) || '#iturriak';

  const dd = $('stopDeepDive');
  if (dd) {
    dd.hidden = !item.deepDive;
    if (item.deepDive) renderDeepDive($('stopDeepDiveBody'), item.deepDive);
  }

  renderStopPhoto(item);

  if ($('stepCounter')) $('stepCounter').textContent = (stop + 1) + ' / ' + stops.length;
  $('prev').disabled = stop === 0;
  $('next').textContent = stop === stops.length - 1 ? words.backStart : words.next;
}

function pickStop(i) {
  const stops = data.route.stops;
  stop = Math.max(0, Math.min(i, stops.length - 1));
  photoIdx = 0;
  year = stops[stop].year;
  mode = 'route';
  if ($('stopDeepDive')) $('stopDeepDive').open = false;
  $('ratio').value = '55';
  render();
  slide();
  drawRoute();
}

document.querySelectorAll('[data-lang]').forEach(b => {
  b.addEventListener('click', () => {
    lang = b.dataset.lang;
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
    try {
      localStorage.setItem('gasteizLang', lang);
      sessionStorage.setItem('gasteizLang', lang);
    } catch {}
    render();
    slide();
    drawRoute();
  });
});

// The on-map divider and its keyboard-accessible range control stay in sync.
const compareSurface = $('map');
function moveSplit(e) {
  const box = $('mapPlane').getBoundingClientRect();
  const fraction = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
  $('ratio').value = Math.round(fraction * 100);
  slide(); updateSwitch();
}
compareSurface.addEventListener('pointerdown', e=>{
  if (!e.isPrimary || e.button!==0 || year==='2024' || e.target.closest('button')) return;
  compareSurface.setPointerCapture(e.pointerId);
  moveSplit(e);
});
compareSurface.addEventListener('pointermove', e=>{
  if (compareSurface.hasPointerCapture(e.pointerId) && e.isPrimary && !e.target.closest('button')) moveSplit(e);
});
$('ratio').addEventListener('input', () => {
  slide();
  updateSwitch();
});

document.querySelectorAll('[data-stop]').forEach(x => {
  x.addEventListener('click', () => pickStop(+x.dataset.stop));
});

document.querySelectorAll('[data-mode]').forEach(x => {
  x.addEventListener('click', () => {
    mode = x.dataset.mode;
    zoom = false;
    drawRoute();
  });
});

$('thenNow').addEventListener('click', () => {
  $('ratio').value = +$('ratio').value === 100 ? '0' : '100';
  slide();
  drawRoute();
});

$('zoomStop').addEventListener('click', () => {
  zoom = !zoom;
  drawRoute();
});

$('prev').addEventListener('click', () => {
  if (stop > 0) pickStop(stop - 1);
});

$('next').addEventListener('click', () => {
  pickStop((stop + 1) % data.route.stops.length);
});

render();
slide();
drawRoute();

fetch('cuadernos.json')
  .then(r => (r.ok ? r.json() : null))
  .then(loaded => {
    if (!loaded || !Array.isArray(loaded.route?.stops)) throw Error('cuadernos.json');
    data = loaded;
    renderNotebookData(); slide(); drawRoute();
    document.dispatchEvent(new Event('notebooksready'));
  })
  .catch(() => {
    for (const id of ['koadernoak','jauziak']) {
      const area = $(id);
      area.hidden = false;
      area.querySelector('.wrap').append(el('button',{className:'actionLink',
        textContent:lang==='eu'?'Kargatu berriro':'Volver a cargar', onClick:()=>location.reload()}));
    }
  });


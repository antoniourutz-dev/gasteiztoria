/* La Biografía de tu Esquina · Interactive bilingual time-machine for any corner in Vitoria-Gasteiz */
(() => {
  'use strict';

  const B3857 = [-303568.25139325694, 5283233.975546054, -290877.8294428238, 5295561.814012188];
  const [X0, Y0, X1, Y1] = B3857;
  const SCALE_X_M = (X1 - X0) * Math.cos(42.847 * Math.PI / 180); // ~9304 m
  const SCALE_Y_M = (Y1 - Y0) * Math.cos(42.847 * Math.PI / 180); // ~9038 m
  const ORIGIN = 'https://gasteiztoria.vercel.app';

  const PAST_YEARS = [
    { id: '1888', label: '1888', full: false, creditEs: 'Plano de D. Casañal · IGN/CNIG', creditEu: 'D. Casañalen planoa · IGN/CNIG' },
    { id: '1932', label: '1932', full: true, creditEs: 'Vuelo 1932 · Diputación Foral de Álava', creditEu: '1932ko hegaldia · Arabako Foru Aldundia' },
    { id: '1958', label: '1958', full: true, creditEs: 'Vuelo 1958 · geoEuskadi / Gobierno Vasco', creditEu: '1958ko hegaldia · geoEuskadi / Eusko Jaurlaritza' },
    { id: '1977-78', label: '1977', full: true, creditEs: 'Vuelo 1977–78 · geoEuskadi / Gobierno Vasco', creditEu: '1977–78ko hegaldia · geoEuskadi / Eusko Jaurlaritza' },
    { id: '1991', label: '1991', full: true, creditEs: 'Ortofoto 1991 · geoEuskadi / Gobierno Vasco', creditEu: '1991ko ortofotoa · geoEuskadi / Eusko Jaurlaritza' },
  ];

  const PHASE_TO_3D_ERA = {
    origenes: '1025',
    medieval: '1431',
    neoclasica: '1812',
    ensanche: '1888',
    industrial: '1977',
    reciente: '2025',
  };

  const CURATED_CORNERS = [
    { id: 'virgen-blanca', es: 'Virgen Blanca', eu: 'Andre Maria Zuria' },
    { id: 'dato', es: 'Calle Dato', eu: 'Dato kalea' },
    { id: 'catedral-vieja', es: 'Catedral de Santa María', eu: 'Santa Maria katedrala' },
    { id: 'plaza-nueva', es: 'Plaza Nueva', eu: 'Plaza Berria' },
    { id: 'zaramaga', es: 'Zaramaga', eu: 'Zaramaga' },
    { id: 'salburua', es: 'Salburua', eu: 'Salburua' },
    { id: 'florida', es: 'La Florida', eu: 'Florida parkea' },
  ];

  const UI = {
    es: {
      pageTitle: 'La biografía de tu esquina · Vitoria-Gasteiz | Gasteiztoria',
      eyebrow: 'Máquina del tiempo calle a calle',
      h1: 'La biografía de tu esquina',
      lead: 'Escribe cualquier calle, plaza o barrio de Vitoria-Gasteiz —o usa tu ubicación— y descubre qué había en ese punto exacto en 1888, 1932, 1958, 1977 y hoy, con fuentes históricas verificadas y postal descargable.',
      placeholder: 'Escribe una calle, plaza o lugar (ej. Dato, Zaramaga, Santa María)…',
      searchLabel: 'Buscar una esquina en Vitoria-Gasteiz',
      gpsBtn: 'Estoy aquí',
      gpsLoading: 'Localizando…',
      gpsUnsupported: 'Tu navegador no ofrece geolocalización. Busca tu calle arriba.',
      gpsDenied: 'No hemos podido leer tu ubicación. Puedes escribir cualquier calle o elegir una esquina destacada.',
      gpsOutside: 'Tu ubicación actual queda fuera del mapa de Vitoria-Gasteiz. Te mostramos la Plaza de la Virgen Blanca o busca cualquier calle arriba.',
      gpsFound: 'Ubicación detectada cerca de',
      picksLabel: 'Prueba una esquina:',
      kindStreet: 'Calle',
      kindBarrio: 'Barrio',
      kindPlace: 'Lugar histórico',
      zoomClose: 'Esquina (~460 m)',
      zoomWide: 'Barrio (~920 m)',
      openAtlas: 'Abrir en Atlas 2D',
      open3d: 'Ver en 3D',
      copyLink: 'Copiar enlace',
      linkCopied: 'Enlace copiado',
      downloadCard: 'Crear postal PNG (1200×630)',
      downloadSave: 'Descargar PNG',
      shareCard: 'Compartir postal',
      postcardReady: 'Postal lista para guardar o compartir.',
      nearbyTitle: 'Qué había aquí y a pocos metros',
      photosTitle: 'Fotografías históricas cerca de aquí',
      noPhotos: 'No hay fotografías de archivo georreferenciadas a menos de 800 m de este punto. Explora la fototeca completa.',
      allPhotos: 'Abrir fototeca completa →',
      hereExact: 'En este punto',
      distM: (m) => `a ${m} m`,
      distKm: (km) => `a ${km} km`,
      verified: 'Hecho documentado',
      howWeKnow: 'Cómo sabemos esto',
      copyCite: 'Copiar cita',
      citeCopied: 'Cita copiada',
      openRecord: 'Abrir ficha completa →',
      openRecord3d: 'Ver en 3D →',
      openPhoto: 'Ver en fototeca →',
      streetBefore: 'Historia del nombre:',
      barrioUnknown: 'Término municipal de Vitoria-Gasteiz',
      sliderAria: 'Divisor temporal entre el pasado y 2025',
      strip3dTitle: 'Viaja por esta misma esquina en 3D',
      strip3dDesc: 'Abre la maqueta tridimensional centrada exactamente en este punto en distintas etapas de la ciudad:',
      creditFoot: 'Ortofoto 2025: geoEuskadi / Eusko Jaurlaritza / Gobierno Vasco (CC BY 4.0).',
      postcardSubtitle: (barrio, past) => `${barrio} · Vitoria-Gasteiz (${past} vs 2025)`,
      postcardFooter: 'gasteiztoria.vercel.app/esquina · Cartografía: geoEuskadi / Gobierno Vasco / Diputación Foral de Álava / IGN (CC BY 4.0)',
      navHome: 'Inicio',
      navAtlas: 'Atlas 2D',
      nav3d: 'Atlas 3D',
      navDocs: 'Documentos',
      navRecords: 'Fichas',
    },
    eu: {
      pageTitle: 'Zure izkinaren biografia · Vitoria-Gasteiz | Gasteiztoria',
      eyebrow: 'Denboraren makina kalez kale',
      h1: 'Zure izkinaren biografia',
      lead: 'Idatzi Gasteizko edozein kale, plaza edo auzo —edo erabili zure kokapena— eta ezagutu puntu zehatz horretan zer zegoen 1888an, 1932an, 1958an, 1977an eta gaur, iturri egiaztatuekin eta postal deskargagarriarekin.',
      placeholder: 'Idatzi kale, plaza edo leku bat (adib. Dato, Zaramaga, Santa Maria)…',
      searchLabel: 'Bilatu izkina bat Gasteizen',
      gpsBtn: 'Hemen nago',
      gpsLoading: 'Kokatzen…',
      gpsUnsupported: 'Zure nabigatzaileak ez du geolokalizaziorik. Bilatu zure kalea goian.',
      gpsDenied: 'Ezin izan dugu zure kokapena irakurri. Idatzi edozein kale edo aukeratu izkina bat.',
      gpsOutside: 'Zure egungo kokapena Gasteizko mapatik kanpo dago. Andre Maria Zuriaren plaza erakusten dizugu; nahi baduzu, bilatu beste kale bat.',
      gpsFound: 'Kokapena hemen inguruan aurkitu da:',
      picksLabel: 'Probatu izkina bat:',
      kindStreet: 'Kalea',
      kindBarrio: 'Auzoa',
      kindPlace: 'Leku historikoa',
      zoomClose: 'Izkina (~460 m)',
      zoomWide: 'Auzoa (~920 m)',
      openAtlas: 'Ireki 2D Atlasean',
      open3d: 'Ikusi 3Dn',
      copyLink: 'Kopiatu esteka',
      linkCopied: 'Esteka kopiatuta',
      downloadCard: 'Sortu PNG postala (1200×630)',
      downloadSave: 'Deskargatu PNGa',
      shareCard: 'Partekatu postala',
      postcardReady: 'Postala gordetzeko edo partekatzeko prest.',
      nearbyTitle: 'Zer zegoen hemen eta metro gutxira',
      photosTitle: 'Inguruko argazki historikoak',
      noPhotos: 'Ez dago puntu honetatik 800 m baino gertuago georreferentziatutako artxibo-argazkirik. Arakatu argazkitegi osoa.',
      allPhotos: 'Ireki argazkitegi osoa →',
      hereExact: 'Puntu honetan bertan',
      distM: (m) => `${m} m-ra`,
      distKm: (km) => `${km} km-ra`,
      verified: 'Dokumentatutako gertakaria',
      howWeKnow: 'Nola dakigu hau?',
      copyCite: 'Kopiatu aipua',
      citeCopied: 'Aipua kopiatuta',
      openRecord: 'Ireki fitxa osoa →',
      openRecord3d: 'Ikusi 3Dn →',
      openPhoto: 'Ikusi argazkitegian →',
      streetBefore: 'Izenaren historia:',
      barrioUnknown: 'Vitoria-Gasteizko udalerria',
      sliderAria: 'Iraganaren eta 2025aren arteko banatzailea',
      strip3dTitle: 'Bidaiatu izkina honetan bertan 3Dn',
      strip3dDesc: 'Ireki hiru dimentsioko maketa puntu honetan bertan zentratuta, hiriaren hainbat etapatan:',
      creditFoot: '2025eko ortofotoa: geoEuskadi / Eusko Jaurlaritza / Gobierno Vasco (CC BY 4.0).',
      postcardSubtitle: (barrio, past) => `${barrio} · Vitoria-Gasteiz (${past} vs 2025)`,
      postcardFooter: 'gasteiztoria.vercel.app/esquina · Kartografia: geoEuskadi / Eusko Jaurlaritza / Arabako Foru Aldundia / IGN (CC BY 4.0)',
      navHome: 'Hasiera',
      navAtlas: '2D Atlasa',
      nav3d: '3D Atlasa',
      navDocs: 'Dokumentuak',
      navRecords: 'Fitxak',
    },
  };

  const params = new URLSearchParams(location.search);
  let lang = params.get('lang') === 'es' ? 'es' : params.get('lang') === 'eu' ? 'eu' : 'eu';
  const T = () => UI[lang];
  const $ = (id) => document.getElementById(id);

  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function uvToWgs84(u, v) {
    const mx = X0 + u * (X1 - X0);
    const my = Y1 - v * (Y1 - Y0);
    const lon = mx * 180 / Math.PI / 6378137;
    const lat = Math.atan(Math.sinh(my / 6378137)) * 180 / Math.PI;
    return [lat, lon];
  }

  function wgs84ToUv(lat, lon) {
    const mx = lon * Math.PI * 6378137 / 180;
    const my = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 6378137;
    return [(mx - X0) / (X1 - X0), (Y1 - my) / (Y1 - Y0)];
  }

  function distMeters(u1, v1, u2, v2) {
    return Math.hypot((u2 - u1) * SCALE_X_M, (v2 - v1) * SCALE_Y_M);
  }

  function fmtDist(m) {
    if (m < 35) return T().hereExact;
    if (m < 1000) return T().distM(Math.round(m / 5) * 5 || 5);
    return T().distKm((m / 1000).toFixed(1).replace('.', ','));
  }

  function pointInRing(u, v, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      const hit = ((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / ((yj - yi) || 1e-12) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function in1888Coverage(u, v) {
    return u >= 0.30 && u <= 0.64 && v >= 0.35 && v <= 0.82;
  }

  // Shared loaded datasets
  let places = [];
  let barrios = [];
  let records = [];
  let sourcesMap = {};
  let photos = [];
  let streetHistory = [];
  let searchPool = [];

  // Active corner state
  let current = null; // { id, es, eu, u, v, kind, record? }
  let pastYear = '1958';
  let spanMeters = 460;
  let splitPct = 50;
  let renderSeq = 0;
  const imgCache = new Map();

  function loadImage(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  async function drawYearToCanvas(canvas, year, u, v, spanM, showReticle) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(320, Math.round((rect.width || 640) * dpr));
    const ch = Math.max(220, Math.round((rect.height || 400) * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    await paintMapView(ctx, cw, ch, year, u, v, spanM, showReticle);
  }

  async function paintMapView(ctx, cw, ch, year, u, v, spanM, showReticle) {
    const aspect = cw / ch;
    const spanU = spanM / SCALE_X_M;
    const spanV = (spanM / aspect) / SCALE_Y_M;
    const uMin = u - spanU / 2;
    const uMax = u + spanU / 2;
    const vMin = v - spanV / 2;
    const vMax = v + spanV / 2;

    ctx.fillStyle = '#ddd8c6';
    ctx.fillRect(0, 0, cw, ch);

    // Draw overview immediately as base so there are never empty seams
    const overview = await loadImage(`/city/${year}.webp`);
    if (overview) {
      const dx = (0 - uMin) / spanU * cw;
      const dy = (0 - vMin) / spanV * ch;
      const dw = (1 / spanU) * cw;
      const dh = (1 / spanV) * ch;
      ctx.drawImage(overview, dx, dy, dw, dh);
    }

    // Overlay crisp 5x5 detail tiles overlapping [uMin..uMax] x [vMin..vMax]
    const c0 = Math.max(0, Math.min(4, Math.floor(uMin * 5)));
    const c1 = Math.max(0, Math.min(4, Math.floor(uMax * 5)));
    const r0 = Math.max(0, Math.min(4, Math.floor(vMin * 5)));
    const r1 = Math.max(0, Math.min(4, Math.floor(vMax * 5)));
    const tileJobs = [];
    for (let c = c0; c <= c1; c++) {
      for (let r = r0; r <= r1; r++) {
        tileJobs.push({ c, r, p: loadImage(`/city/detail/${year}/${c}-${r}.webp`) });
      }
    }
    const tiles = await Promise.all(tileJobs.map(async (j) => ({ c: j.c, r: j.r, im: await j.p })));
    for (const { c, r, im } of tiles) {
      if (!im) continue;
      const tu0 = c / 5;
      const tv0 = r / 5;
      const dx = (tu0 - uMin) / spanU * cw;
      const dy = (tv0 - vMin) / spanV * ch;
      const dw = (0.2 / spanU) * cw + 0.75;
      const dh = (0.2 / spanV) * ch + 0.75;
      ctx.drawImage(im, dx, dy, dw, dh);
    }

    if (showReticle) {
      const cx = cw / 2;
      const cy = ch / 2;
      const rad = Math.max(10, Math.min(cw, ch) * 0.032);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 253, 245, 0.95)';
      ctx.lineWidth = Math.max(3, cw * 0.005);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#9b3f22';
      ctx.lineWidth = Math.max(1.8, cw * 0.0028);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.moveTo(cx - rad * 1.65, cy);
      ctx.lineTo(cx - rad * 0.65, cy);
      ctx.moveTo(cx + rad * 0.65, cy);
      ctx.lineTo(cx + rad * 1.65, cy);
      ctx.moveTo(cx, cy - rad * 1.65);
      ctx.lineTo(cx, cy - rad * 0.65);
      ctx.moveTo(cx, cy + rad * 0.65);
      ctx.lineTo(cx, cy + rad * 1.65);
      ctx.stroke();
      ctx.fillStyle = '#9b3f22';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.5, cw * 0.004), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function updateSplit(pct) {
    splitPct = Math.max(5, Math.min(95, Number(pct) || 50));
    $('esqCanvasPast').style.clipPath = `inset(0 ${100 - splitPct}% 0 0)`;
    $('esqDivider').style.left = splitPct + '%';
    $('esqRange').value = String(Math.round(splitPct));
    $('esqRange').setAttribute('aria-valuenow', String(Math.round(splitPct)));
  }

  async function renderComparator() {
    if (!current) return;
    const seq = ++renderSeq;
    const yrMeta = PAST_YEARS.find((y) => y.id === pastYear) || PAST_YEARS[2];
    $('esqPastBadge').textContent = yrMeta.label;
    $('esqNowBadge').textContent = '2025';
    $('esqScale').textContent = spanMeters <= 500 ? '100 m' : '200 m';
    $('esqCredit').textContent = `${lang === 'es' ? yrMeta.creditEs : yrMeta.creditEu} · ${T().creditFoot}`;

    await Promise.all([
      drawYearToCanvas($('esqCanvasPast'), pastYear, current.u, current.v, spanMeters, true),
      drawYearToCanvas($('esqCanvasNow'), '2025', current.u, current.v, spanMeters, true),
    ]);
    if (seq !== renderSeq) return;
    updateSplit(splitPct);
  }

  function detectBarrio(u, v) {
    for (const b of barrios) {
      if (pointInRing(u, v, b.ring)) return b;
    }
    return null;
  }

  function findStreetEvolution(u, v, nameEs) {
    const targetNorm = norm(nameEs);
    for (const st of streetHistory) {
      if (norm(st.now.es) === targetNorm || norm(st.now.eu) === targetNorm) return st;
      if (distMeters(u, v, st.anchor[0], st.anchor[1]) < 140) return st;
    }
    return null;
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatCitation(rec) {
    const title = rec.name[lang];
    const url = `${ORIGIN}${lang === 'es' ? '/es/fichas/' : '/eu/fitxak/'}${rec.id}`;
    const srcKey = rec.source;
    const srcLabel = sourcesMap[srcKey]?.[1]?.[lang] || '';
    const extra = rec.citation ? ` ${rec.citation}.` : '';
    return lang === 'es'
      ? `Gasteiztoria, «${title}» (${rec.period?.es || rec.phaseName.es}). Fuente: ${srcLabel}.${extra} Disponible en ${url}`
      : `Gasteiztoria, «${title}» (${rec.period?.eu || rec.phaseName.eu}). Iturria: ${srcLabel}.${extra} Eskuragarri hemen: ${url}`;
  }

  function build3dLink(u, v, era, placeId) {
    const q = new URLSearchParams({ lang, era });
    if (placeId) q.set('place', placeId);
    else {
      q.set('u', u.toFixed(5));
      q.set('v', v.toFixed(5));
    }
    return '/3d?' + q.toString();
  }

  function renderCornerDossier() {
    if (!current) return;
    const ui = T();
    $('esqDossier').hidden = false;
    $('esqPostcardBox').hidden = true;
    $('esqShareStatus').textContent = '';

    const title = lang === 'es' ? current.es : current.eu;
    const altTitle = lang === 'es' ? current.eu : current.es;
    $('esqCornerName').textContent = title;
    const barrio = detectBarrio(current.u, current.v);
    const barrioName = barrio ? (lang === 'es' ? barrio.es : barrio.eu) : ui.barrioUnknown;
    const [lat, lon] = uvToWgs84(current.u, current.v);

    const metaParts = [
      `<span class="esq-pill-barrio">${esc(barrioName)}</span>`,
      `<span>${lat.toFixed(5)}° N, ${Math.abs(lon).toFixed(5)}° W</span>`,
    ];
    if (altTitle && norm(altTitle) !== norm(title)) {
      metaParts.push(`<span>${esc(altTitle)}</span>`);
    }
    $('esqCornerMeta').innerHTML = metaParts.join('');

    // Optional street-name history banner
    const stHist = findStreetEvolution(current.u, current.v, current.es);
    const stEl = $('esqStreetHist');
    if (stHist && stHist.names?.length > 1) {
      const steps = stHist.names.map((n) => `${n[0]}–${n[1]}: «${n[2]}»`).join(' → ');
      stEl.innerHTML = `<strong>${esc(ui.streetBefore)}</strong> ${esc(steps)}. ${esc(stHist.caption?.[lang] || '')}`;
      stEl.hidden = false;
    } else {
      stEl.hidden = true;
    }

    // Nearest historical records
    const nearRecords = records
      .map((r) => ({ r, dist: distMeters(current.u, current.v, r.anchor[0], r.anchor[1]) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);

    const bestEra = nearRecords[0] ? (PHASE_TO_3D_ERA[nearRecords[0].r.phaseId] || '1888') : '1888';

    // Action buttons (Atlas 2D + Atlas 3D)
    const camStr = `${lon.toFixed(6)},${lat.toFixed(6)},16.600,0.00,0.00`;
    $('esqOpenAtlas').href = `/atlas-02?lang=${lang}&compare=1&left=${encodeURIComponent(pastYear)}&right=2025&v=${encodeURIComponent(camStr)}`;
    $('esqOpenAtlas').textContent = `${ui.openAtlas} (${PAST_YEARS.find((y) => y.id === pastYear)?.label || pastYear}/2025) ↗`;
    $('esqOpen3d').href = build3dLink(current.u, current.v, bestEra, null);
    $('esqOpen3d').textContent = `${ui.open3d} ↗`;

    // Year tabs (disable 1888 if outside Casañal coverage)
    const allow1888 = in1888Coverage(current.u, current.v);
    if (pastYear === '1888' && !allow1888) pastYear = '1958';
    const tabsRoot = $('esqYearTabs');
    tabsRoot.replaceChildren();
    for (const yr of PAST_YEARS) {
      if (yr.id === '1888' && !allow1888) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = yr.label;
      btn.setAttribute('aria-pressed', String(yr.id === pastYear));
      btn.onclick = () => {
        pastYear = yr.id;
        renderCornerDossier();
      };
      tabsRoot.append(btn);
    }

    // Zoom tabs
    const zClose = $('esqZoomClose');
    const zWide = $('esqZoomWide');
    zClose.textContent = ui.zoomClose;
    zWide.textContent = ui.zoomWide;
    zClose.setAttribute('aria-pressed', String(spanMeters <= 500));
    zWide.setAttribute('aria-pressed', String(spanMeters > 500));

    // Render nearby historical records cards
    $('esqNearbyTitle').textContent = ui.nearbyTitle;
    const recList = $('esqNearbyList');
    recList.replaceChildren();
    for (const { r, dist } of nearRecords) {
      const card = document.createElement('article');
      card.className = 'esq-card';
      const recUrl = `${lang === 'es' ? '/es/fichas/' : '/eu/fitxak/'}${encodeURIComponent(r.id)}`;
      const recEra = PHASE_TO_3D_ERA[r.phaseId] || '1888';
      const rec3d = build3dLink(r.anchor[0], r.anchor[1], recEra, null);
      const srcLinks = [];
      for (const sk of [r.source, r.source2, ...(r.moreSources || [])]) {
        if (sk && sourcesMap[sk]) {
          const [sUrl, sLabels] = sourcesMap[sk];
          srcLinks.push(`<li><a href="${esc(sUrl)}" target="_blank" rel="noopener">${esc(sLabels[lang])} ↗</a></li>`);
        }
      }
      if (r.citation) srcLinks.push(`<li>${esc(r.citation)}</li>`);
      const citeText = formatCitation(r);
      card.innerHTML = `
        <div class="esq-card-top">
          <span class="esq-dist">${esc(fmtDist(dist))}</span>
          <span class="gt-traffic is-documented"><i aria-hidden="true"></i>${esc(ui.verified)}</span>
        </div>
        <h3><a href="${recUrl}">${esc(r.name[lang])}</a></h3>
        <p class="esq-card-era">${esc(r.phaseName[lang])}${r.period?.[lang] ? ' · ' + esc(r.period[lang]) : ''}</p>
        <p>${esc(r.desc[lang])}</p>
        <details class="gt-evidence">
          <summary>${esc(ui.howWeKnow)}</summary>
          <div class="gt-evidence-body">
            <ul>${srcLinks.join('')}</ul>
            <button type="button" class="gt-cite-btn" data-copy-cite="${esc(citeText)}" data-copied-label="${esc(ui.citeCopied)}">${esc(ui.copyCite)}</button>
          </div>
        </details>
        <div class="esq-card-links">
          <a href="${recUrl}">${esc(ui.openRecord)}</a>
          <a href="${rec3d}">${esc(ui.openRecord3d)}</a>
        </div>`;
      recList.append(card);
    }

    // Nearest historical photographs
    $('esqPhotosTitle').textContent = ui.photosTitle;
    const nearPhotos = photos
      .map((p) => ({ p, dist: distMeters(current.u, current.v, p.anchor[0], p.anchor[1]) }))
      .filter((x) => x.dist <= 800)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 4);

    const photoList = $('esqPhotoList');
    photoList.replaceChildren();
    if (!nearPhotos.length) {
      const empty = document.createElement('div');
      empty.className = 'esq-card';
      empty.innerHTML = `<p>${esc(ui.noPhotos)}</p><div class="esq-card-links"><a href="/?lang=${lang}#argazkiak">${esc(ui.allPhotos)}</a></div>`;
      photoList.append(empty);
    } else {
      for (const { p, dist } of nearPhotos) {
        const card = document.createElement('article');
        card.className = 'esq-photo-card';
        const author = p.author && p.author !== 'autor no indicado'
          ? p.author
          : (lang === 'es' ? 'Autor no indicado' : 'Egilea zehaztu gabe');
        const paUrl = `https://photo.araba.eus/s/photoaraba/item/${encodeURIComponent(p.archive)}`;
        card.innerHTML = `
          <a href="/?lang=${lang}#argazkia/${encodeURIComponent(p.id)}">
            <img src="/city/photos/${encodeURIComponent(p.id)}.webp" alt="${esc(p.title[lang])}" loading="lazy">
          </a>
          <div class="esq-photo-body">
            <span class="esq-dist">${esc(fmtDist(dist))} · ${esc(p.date[lang])}</span>
            <h3>${esc(p.title[lang])}</h3>
            <p>${esc(p.caption[lang])}</p>
            <p class="esq-photo-credit">${esc(author)} · <a href="${paUrl}" target="_blank" rel="noopener">Photo Araba · ${esc(p.ref)}</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></p>
          </div>`;
        photoList.append(card);
      }
    }

    // 3D eras jump strip anchored strictly on this corner
    $('esq3dStripTitle').textContent = ui.strip3dTitle;
    $('esq3dStripDesc').textContent = ui.strip3dDesc;
    const strip = $('esqEraChips');
    strip.replaceChildren();
    const stripEras = [
      ['1181', lang === 'es' ? '1181 · Villa foral' : '1181 · Foru-hiribildua'],
      ['1431', lang === 'es' ? '1431 · Ciudad medieval' : '1431 · Erdi Aroko hiria'],
      ['1848', lang === 'es' ? '1848 · Antes del tren' : '1848 · Trenaren aurretik'],
      ['1888', lang === 'es' ? '1888 · Ensanche' : '1888 · Zabalgunea'],
      ['1956', lang === 'es' ? '1956 · Antes de la industria' : '1956 · Aldaketa handia'],
      ['2025', lang === 'es' ? '2025 · Ciudad actual' : '2025 · Gaurko hiria'],
    ];
    for (const [eraCode, label] of stripEras) {
      const a = document.createElement('a');
      a.href = build3dLink(current.u, current.v, eraCode, null);
      a.textContent = label + ' →';
      strip.append(a);
    }

    // Update curated pills pressed state
    document.querySelectorAll('.esq-pick').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.pickId === current.id));
    });

    // Update URL cleanly
    const nextUrl = new URL(location.href);
    nextUrl.searchParams.set('lang', lang);
    if (current.id && !current.id.startsWith('gps:')) {
      nextUrl.searchParams.set('place', current.id);
      nextUrl.searchParams.delete('u');
      nextUrl.searchParams.delete('v');
      nextUrl.searchParams.delete('name');
    } else {
      nextUrl.searchParams.delete('place');
      nextUrl.searchParams.set('u', current.u.toFixed(5));
      nextUrl.searchParams.set('v', current.v.toFixed(5));
      nextUrl.searchParams.set('name', title);
    }
    history.replaceState(null, '', nextUrl.pathname + '?' + nextUrl.searchParams.toString());

    renderComparator();
  }

  // Generate 1200x630 museum-grade archival postcard PNG on Canvas
  let lastPostcardBlob = null;
  let lastPostcardUrl = '';

  async function generatePostcard() {
    if (!current) return null;
    const W = 1200, H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Warm parchment background + subtle inner border
    ctx.fillStyle = '#f8f6ef';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d6d5c8';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Header strip
    const yrLabel = PAST_YEARS.find((y) => y.id === pastYear)?.label || pastYear;
    const title = lang === 'es' ? current.es : current.eu;
    const barrio = detectBarrio(current.u, current.v);
    const barrioName = barrio ? (lang === 'es' ? barrio.es : barrio.eu) : T().barrioUnknown;

    ctx.fillStyle = '#8b462f';
    ctx.font = '700 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(lang === 'es' ? 'LA BIOGRAFÍA DE TU ESQUINA' : 'ZURE IZKINAREN BIOGRAFIA', 44, 56);
    const logo = new Image(270, 50);
    logo.src = '/logo.svg';
    await logo.decode().then(() => ctx.drawImage(logo, W - 44 - 238, 36, 238, 44), () => {});

    ctx.fillStyle = '#122722';
    ctx.font = '600 38px Georgia, "Newsreader", serif';
    const clippedTitle = title.length > 42 ? title.slice(0, 41) + '…' : title;
    ctx.fillText(clippedTitle, 44, 102);

    ctx.fillStyle = '#44544b';
    ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText(T().postcardSubtitle(barrioName, yrLabel), 44, 130);

    // Two side-by-side map frames (Past vs 2025)
    const mapY = 152;
    const mapW = 544;
    const mapH = 356;
    const leftX = 44;
    const rightX = 612;

    const cPast = document.createElement('canvas');
    cPast.width = mapW; cPast.height = mapH;
    const cNow = document.createElement('canvas');
    cNow.width = mapW; cNow.height = mapH;

    await Promise.all([
      paintMapView(cPast.getContext('2d'), mapW, mapH, pastYear, current.u, current.v, spanMeters, true),
      paintMapView(cNow.getContext('2d'), mapW, mapH, '2025', current.u, current.v, spanMeters, true),
    ]);

    ctx.drawImage(cPast, leftX, mapY);
    ctx.drawImage(cNow, rightX, mapY);

    ctx.strokeStyle = '#122722';
    ctx.lineWidth = 2;
    ctx.strokeRect(leftX, mapY, mapW, mapH);
    ctx.strokeRect(rightX, mapY, mapW, mapH);

    // Year badges inside frames
    function drawBadge(x, y, text) {
      ctx.fillStyle = 'rgba(18, 39, 34, 0.9)';
      ctx.beginPath();
      ctx.roundRect(x, y, 88, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#fffdf5';
      ctx.font = '700 16px "DM Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x + 44, y + 21);
      ctx.textAlign = 'left';
    }
    drawBadge(leftX + 14, mapY + 14, yrLabel);
    drawBadge(rightX + 14, mapY + 14, '2025');

    // Nearest landmark teaser line
    const nearest = records
      .map((r) => ({ r, dist: distMeters(current.u, current.v, r.anchor[0], r.anchor[1]) }))
      .sort((a, b) => a.dist - b.dist)[0];

    if (nearest) {
      ctx.fillStyle = '#122722';
      ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
      const factPrefix = lang === 'es' ? 'Hito más cercano: ' : 'Hurbileneko mugarria: ';
      const fact = `${factPrefix}${nearest.r.name[lang]} (${fmtDist(nearest.dist)}) · ${nearest.r.period?.[lang] || nearest.r.phaseName[lang]}`;
      ctx.fillText(fact.length > 98 ? fact.slice(0, 97) + '…' : fact, 44, 544);
    }

    // Colophon & legal credits
    ctx.fillStyle = '#44544b';
    ctx.font = '500 13.5px "DM Sans", system-ui, sans-serif';
    ctx.fillText(T().postcardFooter, 44, 586);

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    lastPostcardBlob = blob;
    lastPostcardUrl = dataUrl;
    return { dataUrl, blob };
  }

  function triggerDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
  }

  // Autocomplete search
  let activeIndex = -1;
  let shownResults = [];

  function runSearch(query) {
    const q = norm(query);
    const list = $('esqDropdown');
    $('esqClearBtn').hidden = !query;
    if (!q) {
      list.hidden = true;
      shownResults = [];
      activeIndex = -1;
      return;
    }
    const tokens = q.split(' ').filter(Boolean);
    const hits = [];
    for (const item of searchPool) {
      if (!tokens.every((tok) => item.hay.includes(tok))) continue;
      let score = 0;
      const primary = lang === 'es' ? item.esNorm : item.euNorm;
      if (primary === q) score += 120;
      else if (primary.startsWith(q)) score += 70;
      else if (item.hay.startsWith(q)) score += 50;
      if (item.kind === 'place') score += 18;
      if (item.kind === 'barrio') score += 10;
      hits.push({ item, score });
    }
    hits.sort((a, b) => b.score - a.score || (a.item[lang] || a.item.es).localeCompare(b.item[lang] || b.item.es, lang));
    shownResults = hits.slice(0, 12).map((h) => h.item);
    activeIndex = -1;
    list.replaceChildren();
    if (!shownResults.length) {
      list.hidden = true;
      return;
    }
    const ui = T();
    shownResults.forEach((item, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');
      const badge = item.kind === 'place' ? ui.kindPlace : item.kind === 'barrio' ? ui.kindBarrio : ui.kindStreet;
      btn.innerHTML = `<span>${esc(lang === 'es' ? item.es : item.eu)}</span><small>${esc(badge)}</small>`;
      btn.onclick = () => selectCorner(item);
      li.append(btn);
      list.append(li);
      if (idx === 0) btn.dataset.first = '1';
    });
    list.hidden = false;
  }

  function selectCorner(item) {
    current = item;
    $('esqInput').value = lang === 'es' ? item.es : item.eu;
    $('esqClearBtn').hidden = false;
    $('esqDropdown').hidden = true;
    $('esqStatus').textContent = '';
    $('esqStatus').classList.remove('is-error');
    renderCornerDossier();
  }

  function selectById(id) {
    const exact = searchPool.find((x) => x.id === id);
    if (exact) {
      selectCorner(exact);
      return true;
    }
    return false;
  }

  function handleGps() {
    const ui = T();
    const status = $('esqStatus');
    const btn = $('esqGpsBtn');
    if (!navigator.geolocation) {
      status.textContent = ui.gpsUnsupported;
      status.classList.add('is-error');
      return;
    }
    btn.disabled = true;
    status.classList.remove('is-error');
    status.textContent = ui.gpsLoading;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        btn.disabled = false;
        const [u, v] = wgs84ToUv(pos.coords.latitude, pos.coords.longitude);
        if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) {
          status.textContent = ui.gpsOutside;
          status.classList.add('is-error');
          selectById('virgen-blanca');
          return;
        }
        // Find nearest named street or landmark
        let best = null, bestD = Infinity;
        for (const item of searchPool) {
          const d = distMeters(u, v, item.u, item.v);
          if (d < bestD) { bestD = d; best = item; }
        }
        const labelEs = best ? `Tu esquina · cerca de ${best.es}` : 'Tu esquina actual';
        const labelEu = best ? `Zure izkina · ${best.eu} inguruan` : 'Zure egungo izkina';
        status.textContent = `${ui.gpsFound} ${best ? (lang === 'es' ? best.es : best.eu) : 'Vitoria-Gasteiz'}.`;
        selectCorner({ id: 'gps:here', es: labelEs, eu: labelEu, u, v, kind: 'gps' });
      },
      () => {
        btn.disabled = false;
        status.textContent = ui.gpsDenied;
        status.classList.add('is-error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function applyStaticCopy() {
    const ui = T();
    document.documentElement.lang = lang;
    document.title = ui.pageTitle;
    $('esqHomeLogo').href = `/?lang=${lang}#hasiera`;
    $('esqNavHome').href = `/?lang=${lang}`;
    $('esqNavHome').textContent = ui.navHome;
    $('esqNavAtlas').href = `/atlas-02?lang=${lang}`;
    $('esqNavAtlas').textContent = ui.navAtlas;
    $('esqNav3d').href = `/3d?lang=${lang}`;
    $('esqNav3d').textContent = ui.nav3d;
    $('esqNavDocs').href = lang === 'es' ? '/es/documentos' : '/eu/dokumentuak';
    $('esqNavDocs').textContent = ui.navDocs;
    $('esqNavRecords').href = lang === 'es' ? '/es/fichas' : '/eu/fitxak';
    $('esqNavRecords').textContent = ui.navRecords;

    $('esqEyebrow').textContent = ui.eyebrow;
    $('esqH1').textContent = ui.h1;
    $('esqLead').textContent = ui.lead;
    $('esqInput').placeholder = ui.placeholder;
    $('esqInput').setAttribute('aria-label', ui.searchLabel);
    $('esqGpsText').textContent = ui.gpsBtn;
    $('esqPicksLabel').textContent = ui.picksLabel;
    $('esqRange').setAttribute('aria-label', ui.sliderAria);
    $('esqCopyLink').textContent = ui.copyLink;
    $('esqMakePostcard').textContent = ui.downloadCard;
    $('esqSavePng').textContent = ui.downloadSave;
    $('esqSharePng').textContent = ui.shareCard;

    $('langEuBtn').setAttribute('aria-pressed', String(lang === 'eu'));
    $('langEsBtn').setAttribute('aria-pressed', String(lang === 'es'));

    // Render curated buttons
    const picksRoot = $('esqPicks');
    picksRoot.querySelectorAll('.esq-pick').forEach((n) => n.remove());
    for (const c of CURATED_CORNERS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'esq-pick';
      b.dataset.pickId = c.id;
      b.textContent = lang === 'es' ? c.es : c.eu;
      b.setAttribute('aria-pressed', String(current?.id === c.id));
      b.onclick = () => selectById(c.id);
      picksRoot.append(b);
    }

    if (current) {
      $('esqInput').value = lang === 'es' ? current.es : current.eu;
      renderCornerDossier();
    }
  }

  async function init() {
    applyStaticCopy();

    const [placesData, barriosData, layersData, photosData, streetData] = await Promise.all([
      fetch('/city/places.json').then((r) => r.json()),
      fetch('/city/barrios.json').then((r) => r.json()),
      fetch('/city/history-layers.json').then((r) => r.json()),
      fetch('/city/photos.json').then((r) => r.json()),
      fetch('/city/street-history.json').then((r) => r.json()).catch(() => []),
    ]);

    places = placesData;
    barrios = barriosData.map(([eu, es, path]) => ({
      eu,
      es,
      ring: Array.from(path.matchAll(/([\d.]+),([\d.]+)/g), (m) => [+m[1] / 1000, +m[2] / 1000]),
    }));
    sourcesMap = layersData.sources || {};
    records = layersData.phases.flatMap((p) =>
      p.features.map((f) => ({ ...f, phaseId: p.id, phaseName: p.name }))
    );
    photos = photosData.photos || [];
    streetHistory = Array.isArray(streetData) ? streetData : [];

    // Build unified search pool (310 records first + 1,008 streets & barrios)
    const seenKeys = new Set();
    for (const r of records) {
      if (!Array.isArray(r.anchor) || r.anchor.length !== 2) continue;
      const es = r.name.es, eu = r.name.eu;
      seenKeys.add(r.id);
      searchPool.push({
        id: r.id,
        es,
        eu,
        u: r.anchor[0],
        v: r.anchor[1],
        kind: 'place',
        esNorm: norm(es),
        euNorm: norm(eu),
        hay: norm(`${es} ${eu} ${r.id} ${r.period?.es || ''} ${r.period?.eu || ''}`),
      });
    }
    places.forEach((p, idx) => {
      const [eu, es, u, v, kindCode] = p;
      const kind = kindCode === 'b' ? 'barrio' : 'street';
      searchPool.push({
        id: `p-${idx}`,
        es,
        eu,
        u,
        v,
        kind,
        esNorm: norm(es),
        euNorm: norm(eu),
        hay: norm(`${es} ${eu}`),
      });
    });

    // Wire events
    const input = $('esqInput');
    input.addEventListener('input', () => runSearch(input.value));
    input.addEventListener('keydown', (e) => {
      const btns = [...$('esqDropdown').querySelectorAll('button')];
      if (!btns.length) {
        if (e.key === 'Enter' && input.value.trim()) {
          runSearch(input.value);
          if (shownResults[0]) selectCorner(shownResults[0]);
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % btns.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + btns.length) % btns.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        selectCorner(shownResults[activeIndex >= 0 ? activeIndex : 0]);
        return;
      } else if (e.key === 'Escape') {
        $('esqDropdown').hidden = true;
        return;
      } else {
        return;
      }
      btns.forEach((b, i) => b.setAttribute('aria-selected', String(i === activeIndex)));
      btns[activeIndex]?.scrollIntoView({ block: 'nearest' });
    });

    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.esq-input-wrap')) $('esqDropdown').hidden = true;
    });

    $('esqClearBtn').onclick = () => {
      input.value = '';
      $('esqClearBtn').hidden = true;
      $('esqDropdown').hidden = true;
      input.focus();
    };

    $('esqGpsBtn').onclick = handleGps;

    $('esqRange').addEventListener('input', (e) => updateSplit(e.target.value));
    $('esqZoomClose').onclick = () => { spanMeters = 460; renderCornerDossier(); };
    $('esqZoomWide').onclick = () => { spanMeters = 920; renderCornerDossier(); };

    $('esqCopyLink').onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        $('esqShareStatus').textContent = T().linkCopied;
        setTimeout(() => { $('esqShareStatus').textContent = ''; }, 2400);
      } catch {
        $('esqShareStatus').textContent = location.href;
      }
    };

    $('esqMakePostcard').onclick = async () => {
      const btn = $('esqMakePostcard');
      btn.disabled = true;
      const res = await generatePostcard();
      btn.disabled = false;
      if (!res) return;
      $('esqPostcardImg').src = res.dataUrl;
      $('esqPostcardImg').alt = `${lang === 'es' ? current.es : current.eu} · ${pastYear} vs 2025`;
      $('esqPostcardBox').hidden = false;
      $('esqSharePng').hidden = !(navigator.share && navigator.canShare);
      $('esqShareStatus').textContent = T().postcardReady;
      $('esqPostcardBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    $('esqSavePng').onclick = () => {
      if (!lastPostcardUrl || !current) return;
      const slug = norm(lang === 'es' ? current.es : current.eu).replace(/\s+/g, '-') || 'esquina';
      triggerDownload(lastPostcardUrl, `gasteiztoria-${slug}-${pastYear}-2025.png`);
    };

    $('esqSharePng').onclick = async () => {
      if (!lastPostcardBlob || !navigator.share) return;
      const slug = norm(lang === 'es' ? current.es : current.eu).replace(/\s+/g, '-') || 'esquina';
      const file = new File([lastPostcardBlob], `gasteiztoria-${slug}-${pastYear}-2025.png`, { type: 'image/png' });
      try {
        await navigator.share({
          title: `${lang === 'es' ? current.es : current.eu} · Gasteiztoria`,
          text: `${lang === 'es' ? current.es : current.eu} (${pastYear} vs 2025)`,
          url: location.href,
          files: navigator.canShare({ files: [file] }) ? [file] : undefined,
        });
      } catch { /* user cancelled share */ }
    };

    $('langEuBtn').onclick = () => { lang = 'eu'; applyStaticCopy(); };
    $('langEsBtn').onclick = () => { lang = 'es'; applyStaticCopy(); };

    window.addEventListener('resize', () => { if (current) renderComparator(); });

    // Resolve initial corner from URL params or default to Virgen Blanca
    const qPlace = params.get('place');
    const qU = parseFloat(params.get('u'));
    const qV = parseFloat(params.get('v'));
    const qQuery = params.get('q');

    if (qPlace && selectById(qPlace)) {
      return;
    }
    if (Number.isFinite(qU) && Number.isFinite(qV) && qU >= 0 && qU <= 1 && qV >= 0 && qV <= 1) {
      const label = params.get('name') || (lang === 'es' ? 'Punto seleccionado' : 'Hautatutako puntua');
      selectCorner({ id: 'custom', es: label, eu: label, u: qU, v: qV, kind: 'place' });
      return;
    }
    if (qQuery) {
      input.value = qQuery;
      runSearch(qQuery);
      if (shownResults[0]) {
        selectCorner(shownResults[0]);
        return;
      }
    }
    selectById('virgen-blanca');
  }

  init().catch((err) => {
    console.error(err);
    const st = $('esqStatus');
    if (st) {
      st.textContent = lang === 'es'
        ? 'No se pudieron cargar los datos cartográficos. Recarga la página.'
        : 'Ezin izan dira kartografia-datuak kargatu. Kargatu orria berriro.';
      st.classList.add('is-error');
    }
  });
})();

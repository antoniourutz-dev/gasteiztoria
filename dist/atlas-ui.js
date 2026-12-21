// Display state is added only when sharing or switching languages. Coordinates
// are never continuously written to history while using "near me".
const AtlasUI = (() => {
  function parseCamera(raw) {
    if (!raw) return null;
    const values = raw.split(',').map(Number);
    const [lon,lat,zoom,bearing,pitch] = values;
    if (values.length!==5 || !values.every(Number.isFinite) || zoom<12 || zoom>19 ||
        pitch<0 || pitch>55 || Math.abs(bearing)>180 ||
        photoXY(lon,lat).some(n=>!Number.isFinite(n)||n<0||n>1)) return null;
    return {center:[lon,lat],zoom,bearing,pitch};
  }
  function viewLink(language) {
    const target = new URL(location.pathname,location.origin);
    const c = camera();
    target.search = location.search;
    const query = target.searchParams;
    query.delete('revision');
    query.set('lang',language);
    query.set('v',[c.center.lng.toFixed(6),c.center.lat.toFixed(6),c.zoom.toFixed(3),
      c.bearing.toFixed(2),c.pitch.toFixed(2)].join(','));
    if (compare) query.set('split',grip.getAttribute('aria-valuenow'));
    return target.href;
  }
  function clusterBadge(m,id) {
    if (!/^count-\d+$/.test(id) || m.hasImage(id)) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 76;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(38,38,34,0,Math.PI*2);
    ctx.fillStyle = '#143e36'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fffaf1'; ctx.stroke();
    ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fffaf1'; ctx.fillText(id.slice(6),38,47,59);
    m.addImage(id,ctx.getImageData(0,0,76,76),{pixelRatio:2});
  }
  function collections() {
    const root = $('mapTrips');
    root.append(tag('h3',t('Antes y ahora','Lehen eta orain')));
    for (const stop of TimeTrip.stops) {
      const row = tag('a',''), img = tag('img','');
      img.alt = ''; img.loading = 'lazy';
      img.src = 'city/'+stop.id+'-'+stop.year+'.webp';
      row.href = 'atlas-02?'+new URLSearchParams({lang,compare:1,left:stop.year,right:2025,v:stop.camera});
      row.append(img,tag('span',stop[lang][0]),tag('small',stop.year+' / 2025'));
      root.append(row);
    }
    const saved = tag('a',t('Mis guardados','Gordetakoak')+' →');
    saved.href = './?lang='+lang+'#gordeak';
    root.append(saved);
  }
  // Centre on the part of the map left between the toolbar and the open sheet.
  function cardOffset() {
    const w=frame.clientWidth, h=frame.clientHeight;
    if (w<=760 && h>560) {
      const top=$('options').getBoundingClientRect().bottom;
      return [0, Math.round((top + h*.51)/2 - h/2 + 12)];
    }
    const width=Math.min(info.offsetWidth || 360, w*.55);
    return [Math.round(-width/2 + (h>560?22:0)),h>560?0:26];
  }
  function mount() {
    collections();
    const paths = tag('div','','atlasLinks');
    const go3d = tag('a',t('Ver este punto en 3D','Ikusi puntu hau 3Dn')+' ↗');
    go3d.href = '/3d?lang='+lang;
    go3d.addEventListener('click', () => {
      const c = camera();
      const [u,v] = photoXY(c.center.lng, c.center.lat);
      const yr = parseInt(right.value, 10) || 2025;
      const era = yr <= 1848 ? '1848' : yr <= 1900 ? '1888' : yr <= 1945 ? '1932' : yr <= 1965 ? '1956' : yr <= 1983 ? '1977' : yr <= 1998 ? '1991' : '2025';
      go3d.href = '/3d?'+new URLSearchParams({lang,era,u:u.toFixed(5),v:v.toFixed(5)});
    });
    const goCorner = tag('a',t('Biografía de esta esquina','Izkina honen biografia')+' →');
    goCorner.href = '/esquina?lang='+lang;
    goCorner.addEventListener('click', () => {
      const c = camera();
      const [u,v] = photoXY(c.center.lng, c.center.lat);
      goCorner.href = '/esquina?'+new URLSearchParams({lang,u:u.toFixed(5),v:v.toFixed(5)});
    });
    paths.append(go3d, goCorner);
    for (const [hash,es,eu] of [['istorioak','Historias','Istorioak'],['argazkiak','Fototeca','Argazkitegia'],
      ['erakusketa','Exposición','Erakusketa'],['bilduma','Fichas','Fitxak'],
      ['egunez','Hemeroteca','Hemeroteka'],['koadernoak','Cuadernos','Koadernoak']]) {
      const a=tag('a',t(es,eu));a.href='./?lang='+lang+'#'+hash;paths.append(a);
    }
    $('mapTrips').after(paths);
    $('language').setAttribute('aria-label',t('Euskara','Castellano'));
    $('language').lang=t('eu','es');
    const icons = {
      full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
      home:'M3 11l9-8 9 8M6 9v11h12V9M10 20v-6h4v6',
      plus:'M5 12h14M12 5v14',minus:'M5 12h14',north:'M12 3l7 17-7-4-7 4z',
      prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'
    };
    for(const [id,d] of Object.entries(icons)){
      $(id).innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" width="20" height="20" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
    }
    $('grip').innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l-5 5 5 5m8-10 5 5-5 5M3 12h18"/></svg>';
    const mobile = matchMedia('(max-width: 1050px), (max-height: 560px)');
    function layout() {
      if (mobile.matches) $('mobileLayers').append(dock,guide);
      else if (dock.parentElement!==stage) $('find').before(dock,guide);
    }
    mobile.addEventListener('change',layout); layout();
    $('layers').setAttribute('aria-controls','drawer');
    $('layers').setAttribute('aria-expanded','false');
    $('go').setAttribute('aria-label',t('Buscar','Bilatu'));
    $('go').innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
    const share = $('copyMap'), status = $('copyStatus');
    let timer;
    share.setAttribute('aria-label', share.title=t('Copiar enlace de esta vista','Kopiatu ikuspegi honen esteka'));
    share.onclick = async () => {
      const url = viewLink(lang);
      clearTimeout(timer);
      status.hidden = false;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = t('Enlace copiado','Esteka kopiatuta');
        timer = setTimeout(()=>status.hidden=true,2300);
      } catch {
        const input = document.createElement('input');
        input.value = url; input.readOnly = true; input.setAttribute('aria-label',share.title);
        status.replaceChildren(input); input.focus(); input.select();
        input.onblur = ()=>status.hidden=true;
      }
    };
    $('language').addEventListener('click',event=>{
      const dest = new URL(viewLink(t('eu','es')));
      if (params.has('revision')) dest.searchParams.set('revision','1');
      event.currentTarget.href = dest.href;
    });
    $('drawer').addEventListener('click',e=>{
      if (e.target.closest('#showPhotos,#nearMe')) panel(false);
    });
    document.addEventListener('pointerdown',e=>{
      if (!$('drawer').hidden && !e.target.closest('#drawer,#layers')) panel(false);
    });
    $('drawer').addEventListener('keydown',e=>{
      if (e.key==='Escape') $('layers').focus();
    });
  }
  return {mount,parseCamera,clusterBadge,cardOffset};
})();

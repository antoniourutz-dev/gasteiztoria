// All images and captions remain visible with scripting disabled.
(() => {
  // Local scans stay in the archive. Keep the original links as fallbacks.
  const node=(type,label='',cls='')=>{
    const n=document.createElement(type);n.className=cls;n.textContent=label;return n;
  };
  const tr=(es,eu)=>document.documentElement.lang==='eu'?eu:es;
  function showScan(source){
    const dialog=node('dialog','','scan');
    const header=node('div','','scanBar');
    const full=node('button',tr('Ampliar','Handitu')), exit=node('button','×');
    dialog.setAttribute('aria-label',tr('Imagen ampliada','Irudi handitua'));
    exit.setAttribute('aria-label',tr('Cerrar','Itxi'));
    full.setAttribute('aria-pressed','false');
    const area=node('div','','scanPane');
    const img=node('img');img.src=source.currentSrc || source.src;img.alt=source.alt;
    area.tabIndex=0;
    area.append(img);
    header.append(node('strong','Gasteiztoria'),full,exit);
    dialog.append(header,area,node('p',img.alt));
    document.body.append(dialog);
    dialog.onclose=()=>dialog.remove();
    exit.onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
    function zoom(e){
      const rect=img.getBoundingClientRect();
      const x=e ? (e.clientX-rect.left)/rect.width : .5;
      const y=e ? (e.clientY-rect.top)/rect.height : .5;
      const expanded=area.classList.toggle('magnified');
      full.textContent=expanded?tr('Reducir','Txikitu'):tr('Ampliar','Handitu');
      full.setAttribute('aria-pressed',String(expanded));
      area.scrollTo(img.clientWidth*x-area.clientWidth/2,img.clientHeight*y-area.clientHeight/2);
    }
    full.onclick=()=>zoom();
    img.onclick=zoom;
    dialog.showModal();
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
    const link=e.target.closest('.egText a, #egunez figure a, .cutting a, a.kPaper, .scanLink');
    if(!link||link.origin!==location.origin||!/\.(webp|jpg|jpeg|png)$/i.test(link.pathname)) return;
    const img=link.querySelector('img');
    if(!img)return;
    e.preventDefault();showScan(img);
  });
  const reader=document.body.classList.contains('reader');
  for(const image of document.querySelectorAll('.album .frame img, #stopImage')){
    const link=node('a','','scanLink');
    const update=()=>{
      link.href=image.getAttribute('src');
      link.setAttribute('aria-label',tr('Ampliar','Handitu')+' · '+image.alt);
    };
    image.replaceWith(link);
    link.append(image);update();
    if(!reader)new MutationObserver(update).observe(image,{attributes:true,attributeFilter:['src','alt']});
  }
  if(!reader)return;
  document.querySelector(".crumb").append(Bookmarks.button("story/" + document.body.dataset.story, document.documentElement.lang, document.querySelector("h1").textContent));
  const tabs = document.getElementById('tabs');
  const links = document.querySelectorAll('header nav a');
  const sources = document.getElementById('sources');
  const params = new URLSearchParams(location.search);
  const figures = [...document.querySelectorAll('figure')];
  const lang = document.documentElement.lang;
  const header=document.querySelector('header .shell');
  const menu=node('nav','','readingNav');
  menu.id='readingNav';
  menu.setAttribute('aria-label',tr('Navegación','Nabigazioa'));
  for(const [path,es,eu] of [
    ['','Inicio','Hasiera'],['atlas','Atlas','Atlasa'],['3d','3D','3D'],['istorioak','Historias','Istorioak'],
    ['argazkiak','Fototeca','Argazkitegia'],['podcast','Pódcast','Podcastak'],['relatos','Relatos especiales','Kontakizun bereziak'],['koadernoak','Cuadernos','Koadernoak']
  ]){
    const a=node('a',tr(es,eu));
    a.href=path==='3d'?'../3d?lang='+lang:path==='atlas'?'../atlas-02?lang='+lang:'../?lang='+lang+(path?'#'+path:'');
    if(path==='istorioak')a.setAttribute('aria-current','page');
    menu.append(a);
  }
  const toggle=node('button','','readingToggle');
  toggle.setAttribute('aria-controls',menu.id);
  toggle.setAttribute('aria-label',tr('Menú','Menua'));
  const shelf=node('a','','readingShelf');shelf.href='../?lang='+lang+'#gordeak';
  shelf.setAttribute('aria-label',tr('Guardados','Gordetakoak'));
  shelf.append(document.querySelector('.crumb .saveItem svg').cloneNode(true));
  header.querySelector('nav').before(menu,shelf);
  header.append(toggle);
  const expanded=on=>{
    toggle.setAttribute('aria-expanded',String(on));
    menu.classList.toggle('isOpen',on);
    if(on)menu.querySelector('[aria-current]').focus({preventScroll:true});
  };
  expanded(false);
  toggle.onclick=()=>expanded(!menu.classList.contains('isOpen'));
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && menu.classList.contains('isOpen')) {expanded(false);toggle.focus();}
  });
  for (const event of ['focusin','click']) document.addEventListener(event,e=>{
    if(menu.classList.contains('isOpen') && !header.contains(e.target))expanded(false);
  });
  // Put the article heading above the album on a narrow screen.
  const title=node('div','','readingTitle');
  const copy=document.querySelector('.copy');
  const article=copy.parentElement;
  title.append(copy.querySelector('.label'),copy.querySelector('h1'));
  const narrow=matchMedia('(max-width:850px)');
  function moveTitle(){(narrow.matches?article:copy).prepend(title);}
  narrow.addEventListener('change',moveTitle);moveTitle();
  const number=document.querySelector('.crumb>span');
  if(number)number.textContent=tr('Historias ilustradas','Istorio irudidunak')+' · '+number.textContent;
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
    for (const link of links) {
      link.search = url.search;
      link.hash = url.hash;
    }
    const back = document.querySelector('.returnShow');
    const original = figures[view]?.querySelector('.openPrint');
    if(back && original)back.hash=original.hash.replace('#argazkia/','#erakusketa/');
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

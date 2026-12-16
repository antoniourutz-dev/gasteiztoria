"""Build a static edition that links to the original press and GeoAraba resources."""
import re,json
from pathlib import Path
from collections import Counter

GEO={'1970':'https://geo.araba.eus/es/-/cartografia-1-5000-1970-una-imagen-con-subtitulos',
     '1998':'https://geo.araba.eus/es/-/reedicion-de-la-ortofoto-de-1998-de-alava'}

def exclude_media(manifest):
    out={}
    for path,row in manifest.items():
        if row['bucket']=='gasteiz-press':out[path]='press'
        if re.fullmatch(r'city/(?:detail/)?(?:1970|1998)(?:/[0-4]-[0-4])?[.]webp',path):out[path]='geo'
        # Four contact sheets include both protected frames.
        if path.startswith('city/timeline-preview') and path.endswith('.webp'):out[path]='sheet'
    if Counter(out.values())!={'press':13,'geo':52,'sheet':4}:raise ValueError('Recheck rights inventory')
    return set(out)

def references_only(out,excluded):
    if any((out/p).exists() for p in excluded):raise ValueError('Uncleared media in output')
    def replace(name,old,new,count=1):
        p=out/name
        s=p.read_text()
        if s.count(old)!=count:raise ValueError((name,old[:40],s.count(old)))
        p.write_text(s.replace(old,new))
    def section(name,first,last,new):
        p=out/name
        s=p.read_text()
        if s.count(first)!=1:raise ValueError((name,first))
        j=s.index(first)
        p.write_text(s[:j]+new+s[s.index(last,j):])
    p=out/'egunez-data.js'
    prefix,values=p.read_text().split('=',1)
    events=json.loads(values.strip().rstrip(';'))
    for event in events:
        if event.get('image') in excluded:
            if not event['url'].startswith('https://'):raise ValueError('Missing document')
            event.pop('image')
    p.write_text(prefix+'= '+json.dumps(events,ensure_ascii=False,indent=2)+';\n')
    replace('egunez.js',"   if(!item.printed)text.append", """   if(item.release){
    actions.lastElementChild.remove();
    if(item.key==='juderia')actions.prepend(link(tr('Nueva Dentro · Judería','Barnekale Berria')+' →','#bilduma/juderia'));
    if(item.key==='verde')actions.prepend(link('Green Capital 2012 →','#bilduma/capital-verde'));
    if(item.key==='memoria'||item.key==='martxoak'){
     const key=item.key==='memoria'?'martxoak':'memoria';
     const other=entries.find(e=>e.key===key);
     actions.append(link(other.title[lang]+' →','?lang='+lang+'&dia='+key+'#egunez'));
    }
   }
   if(!item.printed)text.append""")
    with (out/'egunez.css').open('a') as f:
        f.write('\n#egunez .egRecord{padding:18px;border-block:3px double #847456;text-align:center}#egunez .egRecord strong{font:normal clamp(40px,7vw,88px)/1 var(--serif);letter-spacing:-.055em}#egunez .egRecord a{padding:10px 6px;background:transparent;color:inherit;font-weight:600;text-decoration:underline}#egunez .egRecord figcaption{overflow-wrap:anywhere;font-size:14px}@media(max-width:760px){#egunez .egRecord{padding:8px;display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}}\n')
    for p in (out/'istorioak').glob('*.html'):
        s=p.read_text()
        p.write_text(re.sub(r'<a href="[.][.]/(?:hemeroteka/[^"]+[.]jpg|cronica-1880.jpg)"><img [^>]*></a>','',s))
    replace('index.html','<img src="cronica-1880.jpg" alt="">','<span aria-hidden="true" class="pressStamp">1880<br>1906<br>1922</span>')
    with (out/'egunez.css').open('a') as f:
        f.write('\n.portals .pressStamp{position:absolute;z-index:-2;inset:0;background:#294942;color:#cfd5ae;text-align:right;padding:8px 16px;font:italic 600 clamp(30px,4vw,66px)/.98 Georgia,serif;letter-spacing:-.04em}#egunez figure p{margin:8px 0;font:italic 18px/1.35 var(--serif)}\n')
    section('egunez.js',"   const img=el('img');","   const text=el('div','','egText');","""   const fig=el('figure');
   if(item.release){
    fig.className='egRecord';
    const year=item.day.slice(0,4);
    fig.append(el('strong',year),el('figcaption',item.name),link(tr('Consultar la fuente','Iturria kontsultatu')+' ↗',item.url));
   }else if(item.printed){
    fig.append(el('figcaption',item.name+' · '+display(item.printed)+(eu?' · '+item.page+'. or.':' · p. '+item.page)),
      el('p',tr('El recorte se consulta en el ejemplar original.','Jatorrizko alean irakur daiteke pasartea.')));
   }else{
    const img=el('img');img.loading='lazy';img.src=s.cover||s.aerial||'city/photos/'+s.photo+'.webp';img.alt=s.alt[lang];
    const photo=link('',img.getAttribute('src'));photo.append(img,el('span',tr('Ampliar','Handitu')));
    fig.append(photo,el('figcaption',s.date[lang]+' · '+creditText(s.credit,lang)));
   }
""")
    section('egunez.js',"    const pic=el('img');pic.alt=other","   }\n   const direct=","""    const source=link(other.name+' · '+display(other.printed)+(eu?' · '+other.page+'. or.':' · p. '+other.page)+' ↗',other.url);
    compare.append(source,el('p',other.body[lang]));text.append(compare);
""")
    section('ehun.js',"   const pic=node('img');pic.alt=n?","   detail.append(node('small',date", """   if(n){const pic=node('img');pic.alt=s.alt[l];pic.loading='lazy';pic.src=image(s);facsimile.append(pic)}
   else facsimile.append(node('p',tr('Portada disponible en el archivo original.','Jatorrizko artxiboan dago azala.')));
""")
    section('kaleak.js','   if(e.image){','  }\n  if(item.end)main.append',"""   if(e.printed)main.append(link(e.name+' · '+e.printed+tr(' · p. '+e.page,' · '+e.page+'. or.')+' ↗',e.url));
""")
    section('kaleak.js',"    const page=el('img');page.src=", '    main.append(paper);',"""    const source=egunezData.find(e=>e.key==='garayo');
    paper.append(link('La Crónica Meridional · 17/04/1880 ↗',source.url),el('span',tr('Busca «Los procesos» en la columna de la derecha.','Bilatu «Los procesos» eskuineko zutabean.')));
""")
    links=' · '.join('<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+y+' ↗</a>' for y,u in GEO.items())
    for name in ('city.js','atlas-02.html'):
        replace(name,',"1970",',',')
        replace(name,',"1998",',',')
        for place in ['fabrica-ajuria','fabrica-aranzabal']:
            replace(name,"['"+place+"','1970']","['"+place+"','1968']")
    replace('atlas-02.html',' · GeoAraba · IGN · ',' · IGN · GeoAraba '+links+' · ')
    replace('atlas-02.html','#credit{position:absolute;','#credit{max-width:100%;box-sizing:border-box;position:absolute;')
    for name in ('mapa.html','atlas-lab.html'):
        replace(name,'<div class="yearsbar"','<p>GeoAraba · '+links+'</p><div class="yearsbar"')
    replace('city.js',"['right','der','1998']","['right','der','2001']")
    replace('city.js','compareDates.slice(8,21)','compareDates.slice(8,19)')
    replace('city.js','compareDates.slice(21)','compareDates.slice(19)')
    section('city.js',"function warmTimeline()", "function stopPreview()", """function warmTimeline(){}
function paintTime(){
 if(!previewOn||mode!=='time'||previewYear===timeYear)return;
 previewYear=timeYear;
 const img=new Image();
 img.onload=()=>{
  if(!previewOn||mode!=='time'||previewYear!==timeYear||img.dataset.year!==timeYear||!geometry)return;
  context.drawImage(img,0,0,canvas.width,canvas.height);
  const [w,h,iw,ih,x,y]=geometry;
  canvas.dataset.year=timeYear;canvas.style.width=iw+'px';canvas.style.height=ih+'px';
  canvas.style.transform='translate('+x+'px,'+y+'px)';canvas.hidden=false;
 };
 img.dataset.year=timeYear;img.src='city/'+timeYear+'.webp';
}
""")
    # Do not advertise a comparison with a year that is now external.
    for name in ('mapa.html','atlas-lab.html','city.js'):
        p=out/name
        s=p.read_text()
        for old,new in (('izq=1970','izq=1968'),('der=1970','der=1968'),('der=1998','der=2001'),('1970 eta 2025','1968 eta 2025'),('1970 y 2025','1968 y 2025'),('1956–57 / 1970','1956–57 / 1968'),('1997–98 / 1998','1997–98 / 2001')):
            s=s.replace(old,new)
        p.write_text(s)
    for language in ('es','eu'):
        p=out/'istorioak'/('naiperas-'+language+'.html')
        s=p.read_text()
        if 'right=1998' in s:
            s=s.replace('right=1998','right=2025').replace('1958 / 1998','1958 / 2025')
            s=s.replace('<a class="compare"', '<p><a href="'+GEO['1998']+'">GeoAraba · 1998 ↗</a></p><a class="compare"')
            p.write_text(s)
    for f in out.rglob('*'):
        if f.suffix in ('.html','.js','.json','.css'):
            s=f.read_text()
            if any(path in s for path in excluded):raise ValueError('Held URL in '+str(f))

def linked_comparisons(root):
    # Only adjust the generated comparison, preserving the historical period.
    file=root/'editorial/stories.json'
    stories=json.loads(file.read_text())
    for story in stories:
        for n,year in enumerate(story['years']):
            if year not in GEO:continue
            if story['id']!='naiperas' or n!=1:raise ValueError('Review comparison '+story['id'])
            story['years'][n]='2025'
            story['sources'].append([{'es':'GeoAraba · Ortofoto de 1998','eu':'GeoAraba · 1998ko ortoargazkia'},GEO[year]])
    file.write_text(json.dumps(stories,ensure_ascii=False))

def build_static(source,target):
    import shutil
    from storage_photos import PHOTOS
    remote={'city/photos/'+slug+'.webp' for slug in PHOTOS}
    from storage_maps import FILES, NEW_FILES, FILES_2021, FILES_1932
    remote.update(FILES)
    remote.update(NEW_FILES)
    remote.update(FILES_2021)
    remote.update(FILES_1932)
    files={p.relative_to(source).as_posix():p for p in source.rglob('*') if p.is_file()}
    excluded=exclude_media({k:{'bucket':'gasteiz-press' if k=='cronica-1880.jpg' or k.startswith('hemeroteka/') else ''} for k in files})
    target.mkdir(exist_ok=False)
    for name,p in files.items():
        if name in excluded or name in remote:continue
        if p.is_symlink():raise ValueError('Unexpected symlink')
        dst=target/name
        dst.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(p,dst)
    references_only(target,excluded)
    if len(list((target/'istorioak').glob('*.html')))!=50:raise ValueError('Missing stories')
    print('Gasteiztoria: linked originals, omitted',len(excluded),'assets')

if __name__=='__main__':
    build_static(Path('dist'),Path('site-output'))

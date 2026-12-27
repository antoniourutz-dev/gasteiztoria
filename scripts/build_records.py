"""Generate static catalogue pages only from the validated public build.

ROUTES is shared with the static collection builder.
Never read raw editorial tables, draft objects or private media here.
"""
import json
from math import atan, pi, sinh
import os
import re
from html import escape as esc
from pathlib import Path
from urllib.parse import urlsplit
import reading
import discovery
from build_monument_guides import apply_atlas_guides, load_guides, render_image, render_sections, render_summary

ORIGIN = os.environ.get('SITE_ORIGIN', 'https://gasteiztoria.vercel.app').rstrip('/')
ATLAS_B3857 = (-303568.25139325694, 5283233.975546054, -290877.8294428238, 5295561.814012188)
ROUTES = {
    'streets': {'es':'/es/callejero-historico','eu':'/eu/kale-izendegi-historikoa'},
    'memory': {'es':'/es/memoria-fotografica','eu':'/eu/argazki-memoria'},
    'timeline': {'es':'/es/cronologia', 'eu':'/eu/denbora-lerroa'},
    'records': {'es':'/es/fichas', 'eu':'/eu/fitxak'},
    'stories': {'es':'/es/historias', 'eu':'/eu/istorioak'},
    'photos': {'es':'/es/fototeca', 'eu':'/eu/argazkitegia'},
    'events': {'es':'/es/efemerides', 'eu':'/eu/efemerideak'},
    'villages': {'es':'/es/nucleos', 'eu':'/eu/herriguneak'},
    'councils': {'es':'/es/concejos', 'eu':'/eu/kontzejuak'},
    'notebooks': {'es':'/es/cuadernos', 'eu':'/eu/koadernoak'},
    'walks': {'es':'/es/paseos', 'eu':'/eu/ibilaldiak'},
    'documentos': {'es':'/es/documentos', 'eu':'/eu/dokumentuak'},
    'modelos': {'es':'/es/modelos-3d', 'eu':'/eu/3d-ereduak'},
}
BASE = ROUTES['records']
PILLARS = [
    ('Atlas','Atlasa',[
        ('atlas-02','Explorar el atlas','Arakatu atlasa'),
        ('streets','Callejero histórico','Kale-izendegi historikoa'),
        ('/3d','De aldea a ciudad en 3D','Herrixkatik hirira 3Dn'),
        ('modelos','Edificios en 3D','Eraikinak 3Dn'),
        ('/esquina','La biografía de tu esquina','Zure izkinaren biografia'),
        ('#lehen','Antes y ahora','Lehen eta orain')]),
    ('Historias','Istorioak',[
        ('#istorioak','Historias','Istorioak'),
        ('records','Buscar por barrio o tema','Bilatu auzoka edo gaika'),
        ('#podcast','Pódcast','Podcastak'),
        ('#relatos','Relatos especiales','Kontakizun bereziak'),
        ('documentos','Documentos que hicieron la ciudad','Hiriak egin zituzten dokumentuak')]),
    ('Archivo','Artxiboa',[
        ('#archivo-entradas','Abrir el archivo','Ireki artxiboa'),
        ('#bilduma','Fichas históricas','Historia fitxak'),
        ('#erakusketa','Exposición','Erakusketa'),
        ('#argazkiak','Fototeca','Argazkitegia'),
        ('memory','Memoria fotográfica','Argazki-memoria'),
        ('#egunez','Hemeroteca','Hemeroteka'),
        ('#rural','Núcleos rurales','Herriguneak'),
        ('#iturriak','Fuentes','Iturriak')]),
    ('Cuadernos y paseos','Koadernoak eta ibilaldiak',[
        ('#koadernoak','Cuadernos','Koadernoak'),('#ibilaldiak','Paseos','Ibilaldiak')])
]

# Ficha del lugar y modelo 3D que la acompaña. `build_modelos.py` publica las páginas.
MODEL_SLUGS = {
    'casco': {'es': 'casco-viejo', 'eu': 'alde-zaharra'},
    'catedral': {'es': 'catedral-nueva', 'eu': 'katedral-berria'},
    'buesa-arena': {'es': 'buesa-arena', 'eu': 'buesa-arena'},
    'mendizorrotza': {'es': 'mendizorrotza', 'eu': 'mendizorrotza'},
}
MODEL_RECORDS = {
    'catedral-vieja': 'casco',
    'muralla': 'casco',
    'catedral-nueva': 'catedral',
    'estadio-mendizorrotza': 'mendizorrotza',
    'piscinas-mendizorrotza-recinto-1976': 'mendizorrotza',
}

MODEL_STORIES = {'vg-catedral-nueva': 'catedral', 'vg-estadio-mendizorrotza': 'mendizorrotza'}


def model_url(key, lang):
    return ROUTES['modelos'][lang] + '/' + MODEL_SLUGS[key][lang]


def model_button(record_id, lang):
    """Botón hacia el modelo 3D del edificio, o nada si el lugar no tiene."""
    key = MODEL_RECORDS.get(record_id)
    if not key:
        return ''
    label = 'Recorrer el modelo 3D' if lang == 'es' else 'Ibili 3D ereduan'
    return f'<a class="gt-action-btn" href="{model_url(key, lang)}">{label} →</a>'


PHASE_3D_ERA = {
    'origenes': '1025',
    'medieval': '1431',
    'neoclasica': '1812',
    'ensanche': '1888',
    'industrial': '1977',
    'reciente': '2025',
}

LANDMARKS_3D = {
    'hallazgos', 'muralla', 'fray', 'santa', 'escuelas', 'correria', 'zapateria',
    'herreria', 'cuchilleria', 'pintoreria', 'juderia', 'catedral-vieja', 'san-miguel',
    'san-pedro', 'san-vicente', 'convento-san-francisco-restos', 'plaza-nueva',
    'arquillos', 'virgen-blanca', 'florida', 'provincia', 'dato', 'estacion',
    'catedral-nueva', 'zaramaga', 'ariznabarra', 'abetxuko', 'plaza-fueros',
    'fabrica-michelin', 'salburua', 'zabalgana', 'ataria', 'artium',
}


def anchor_to_wgs84(anchor):
    """Convert normalized EPSG:3857 Atlas anchor [u, v] to (lat, lon) in WGS84."""
    if not isinstance(anchor, (list, tuple)) or len(anchor) != 2:
        return None
    u, v = anchor
    x0, y0, x1, y1 = ATLAS_B3857
    lon = (x0 + u * (x1 - x0)) * 180.0 / pi / 6378137.0
    lat = atan(sinh((y1 - v * (y1 - y0)) / 6378137.0)) * 180.0 / pi
    return round(lat, 6), round(lon, 6)


def jsonld_tag(payload):
    if not payload:
        return ''
    raw = json.dumps(payload, ensure_ascii=False).replace('<', r'\u003c')
    return f'\n<script type="application/ld+json">{raw}</script>'


def nav(lang=None):
    def label(es,eu):
        return esc(es if lang=='es' else eu) if lang else f'<span data-es="{esc(es)}">{esc(eu)}</span>'
    parts=[]
    for es,eu,items in PILLARS:
        links=[]
        for path,a,b in items:
            if path=='atlas-02':
                href=f'/atlas-02?lang={lang}' if lang else 'atlas-02'
                attr='' if lang else ' data-atlas'
            elif path=='/3d':
                href=f'/3d?lang={lang}' if lang else '/3d?lang=eu'
                attr='' if lang else ' data-lang-es-href="/3d?lang=es"'
            elif path=='/esquina':
                href=f'/esquina?lang={lang}' if lang else '/esquina?lang=eu'
                attr='' if lang else ' data-lang-es-href="/esquina?lang=es"'
            elif path in ROUTES:
                href=ROUTES[path][lang] if lang else ROUTES[path]['eu']
                attr='' if lang else f' data-lang-es-href="{ROUTES[path]["es"]}"'
            else:
                href=f'/?lang={lang}{path}' if lang else path
                attr=''
            links.append(f'<a href="{href}"{attr}>{label(a,b)}</a>')
        body=''.join(links)
        if len(items)>1:
            body=f'<details><summary>{label(es,eu)}</summary><div>{body}</div></details>'
        parts.append(body)
    for code in ([lang] if lang else ['es','eu']):
        title='Línea de tiempo' if code=='es' else 'Denbora-lerroa'
        parts.append(f'<a class="time-{code}" href="{ROUTES["timeline"][code]}">{title}</a>')
    return '\n'.join(parts)


def frame(lang,slug,title,summary,body,image='',family='records',route_return=False,ld_json=None):
    other='eu' if lang=='es' else 'es'
    def t(a,b): return a if lang=='es' else b
    urls={k:base+('/'+slug if slug else '') for k,base in ROUTES[family].items()}
    canonical=ORIGIN+urls[lang]
    alternates='\n'.join(f'<link rel="alternate" hreflang="{k}" href="{ORIGIN}{path}">' for k,path in urls.items())
    meta=f'<meta property="og:image" content="{ORIGIN}/{image}">' if image else ''
    tw_card='summary_large_image' if image else 'summary'
    locale='es_ES' if lang=='es' else 'eu_ES'
    return_script='<script defer src="/route-return.js"></script>' if route_return else ''
    title=esc(title)+' · Gasteiztoria'
    summary=esc(summary)
    return f"""<!doctype html>
<html lang="{lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{summary}">
<link rel="canonical" href="{canonical}">
{alternates}
<meta property="og:title" content="{title}"><meta property="og:description" content="{summary}">
<meta property="og:url" content="{canonical}"><meta property="og:locale" content="{locale}"><meta property="og:type" content="{'article' if slug and family not in ('walks','councils','notebooks') else 'website'}">{meta}
<meta name="twitter:card" content="{tw_card}">
<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icono-180.png"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/toponimia.css">
<link rel="stylesheet" href="/records.css"><script defer src="/pillars.js"></script><script defer src="/global-search.js"></script><script defer src="/evidence.js"></script>{return_script}{jsonld_tag(ld_json)}
</head><body class="record-page">
<a href="#content" class="jump">{t('Saltar al contenido','Edukira joan')}</a>
<header><div class="record-bar"><a class="wordmark" href="/?lang={lang}#hasiera"><img class="gt-logo" src="/logo.svg" width="189" height="35" alt="Gasteiztoria"></a>
<nav id="navigation" aria-label="{t('Navegación','Nabigazioa')}">{nav(lang)}</nav>
<div class="record-actions"><button type="button" class="gt-search-trigger" data-global-search aria-label="{t('Buscar en Gasteiztoria','Bilatu Gasteiztorian')}" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg><span>{t('Buscar','Bilatu')}</span><kbd>Ctrl K</kbd></button><a class="switch" hreflang="{other}" lang="{other}" href="{urls[other]}">{t('Euskara','Castellano')}</a></div></div></header>
<main id="content">{body}</main></body></html>
"""


def record(lang,phase,row,sources,photo,names,guide=None,route_return=False):
    def t(a,b): return a if lang=='es' else b
    def val(field): return esc(row[field][lang])
    slug=row['id']
    text=row['history'][lang]
    if not text or not all(isinstance(p,str) and p.strip() for p in text):
        raise ValueError('Missing history '+slug)
    intro=' '.join(text[0].split())
    if len(intro)>165: intro=intro[:162].rsplit(' ',1)[0]+'…'
    shown=set()
    refs=[]
    ref_labels=[]
    for key in (row['source'],row.get('source2'),*row.get('moreSources',[])):
        if not key: continue
        url,label=sources[key]
        if url in shown: continue
        if urlsplit(url).scheme!='https' or not urlsplit(url).hostname:
            raise ValueError('Review source '+key)
        shown.add(url)
        ref_labels.append(label[lang])
        refs.append(f'<li><a href="{esc(url)}">{esc(label[lang])} ↗︎</a></li>')
    if row.get('citation'): refs.append('<li>'+esc(row['citation'])+'</li>')
    figure=image=''
    if guide:
        figure,image=render_image(lang,guide.get('image'))
    elif photo:
        item,asset=photo
        image=asset['path']
        credit=asset['credit'].replace('autor no indicado',t('autor no indicado','egilea zehaztu gabe'))
        figure=f"""<figure><a href="/?lang={lang}#argazkia/{item['id']}"><img src="/{image}" alt="{esc(item['title'][lang])}"></a>
<figcaption>{esc(item['caption'][lang])} {esc(item['date'][lang])} · {esc(credit)} ·
<a href="{esc(asset['source'])}">Photo Araba · {esc(asset['reference'])}</a> ·
<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">{esc(asset['license'])}</a></figcaption></figure>"""
    plates=row.get('gallery',[])
    secondary=''
    if plates:
        # Keep the curated lead of a monument guide; skip identical images.
        remaining=[p for p in plates if p['path']!=image]
        if not figure:
            first,*remaining=plates
            figure=reading.figure(first,lang,lazy=False)
            image=first['path']
        secondary=''.join(reading.figure(p,lang) for p in remaining)
    paragraphs=text[:-1] if 'chapter' in row else text
    guide_summary=render_summary(lang,guide) if guide else ''.join('<p>'+esc(p)+'</p>' for p in paragraphs)
    guide_sections=render_sections(lang,guide) if guide else ''
    era3d=PHASE_3D_ERA.get(phase['id'],'1888')
    anchor=row.get('anchor')
    if slug in LANDMARKS_3D:
        url_3d=f'/3d?lang={lang}&amp;era={era3d}&amp;place={slug}'
    elif isinstance(anchor,(list,tuple)) and len(anchor)==2:
        url_3d=f'/3d?lang={lang}&amp;era={era3d}&amp;u={anchor[0]:.5f}&amp;v={anchor[1]:.5f}'
    else:
        url_3d=f'/3d?lang={lang}&amp;era={era3d}'
    atlas_link=(
        f'<div class="gt-record-actions">'
        f'<a class="atlas-btn" href="/atlas-02?lang={lang}&amp;place={slug}&amp;layer={phase["id"]}">'
        f'{t("Ver en el atlas","Ikusi atlasean")} ↗︎</a>'
        f'<a class="gt-action-btn" href="{url_3d}">{t("Ver en 3D","Ikusi 3Dn")} ↗︎</a>'
        f'<a class="gt-action-btn" href="/esquina?lang={lang}&amp;place={slug}">{t("Biografía de esta esquina","Izkina honen biografia")} →</a>'
        f'</div>'
    )
    actions=[model_button(slug,lang)] if slug in MODEL_RECORDS else []
    if row.get('compareYear'):
        year=row['compareYear']
        actions.append(f'<a class="gt-action-btn" href="/atlas-02?lang={lang}&amp;place={slug}&amp;left={year}&amp;right=2025&amp;compare=1">{t("Comparar","Alderatu")} {year} / 2025</a>')
    if row.get('eventKey'):
        actions.append(f'<a class="gt-action-btn" href="{ROUTES["events"][lang]}/{row["eventKey"]}">{t("Tal día como hoy","Gaurko egunez")} →</a>')
    if actions:
        atlas_link=atlas_link.replace('</div>',''.join(actions)+'</div>')
    traffic_pills=[f'<span class="gt-traffic is-documented"><i aria-hidden="true"></i>{t("Hecho documentado","Dokumentatutako gertakaria")}</span>']
    if row.get('kind')=='approx':
        traffic_pills.append(f'<span class="gt-traffic is-interpretation"><i aria-hidden="true"></i>{t("Posición orientativa","Gutxi gorabeherako kokapena")}</span>')
    traffic_html=f'<div class="gt-traffic-row">{"".join(traffic_pills)}</div>'
    url=ORIGIN+BASE[lang]+'/'+slug
    primary_src='; '.join(ref_labels[:2])
    cite_extra=(' '+row['citation']+'.') if row.get('citation') else ''
    cite_text=(
        f"Gasteiztoria, «{row['name'][lang]}» ({row['period'][lang]}). Fuente: {primary_src}.{cite_extra} Disponible en {url}"
        if lang=='es' else
        f"Gasteiztoria, «{row['name'][lang]}» ({row['period'][lang]}). Iturria: {primary_src}.{cite_extra} Eskuragarri hemen: {url}"
    )
    src_count=len(shown)
    evidence_summary=t(
        f'Esta ficha cruza {src_count} {"fuente pública verificada" if src_count==1 else "fuentes públicas verificadas"} y cartografía histórica georreferenciada.',
        f'Fitxa honek egiaztatutako {src_count} iturri publiko eta georreferentziatutako kartografia historikoa gurutzatzen ditu.'
    )
    evidence_box=(
        f'<details class="gt-evidence"><summary>{t("Cómo sabemos esto","Nola dakigu hau?")}</summary>'
        f'<div class="gt-evidence-body"><p>{esc(evidence_summary)}</p>'
        f'<p><strong>{t("Criterio cartográfico","Kartografia-irizpidea")}:</strong> {val("note")}</p>'
        f'<button type="button" class="gt-cite-btn" data-copy-cite="{esc(cite_text)}" '
        f'data-copied-label="{t("Cita copiada","Aipua kopiatuta")}">{t("Copiar cita académica","Kopiatu aipu akademikoa")}</button>'
        f'</div></details>'
    )
    guide_class=' class="monument-guide"' if guide else ''
    body=f"""<article data-record-id="{slug}"{guide_class}><a class="return" data-record-back href="{BASE[lang]}">← {t('Fichas históricas','Historia fitxak')}</a>
<p class="era">{esc(phase['name'][lang])} · {val('period')}</p>
{traffic_html}
<h1>{val('name')}</h1>
{guide_summary + atlas_link + figure if guide else atlas_link + figure + guide_summary}
{guide_sections}
{names}
{secondary}
<aside><strong>{t('En qué fijarse','Zeri erreparatu')}</strong><p>{val('look')}</p></aside>
{reading.originals(row,lang)}
{reading.crosslinks(row,lang,BASE[lang])}
<p class="note">{t('Mapa y fotografía','Mapa eta argazkia')} · {val('note')}</p>
<h2>{t('Fuentes','Iturriak')}</h2>{evidence_box}<ul>{''.join(refs)}</ul>
<a class="return" href="/?lang={lang}&amp;ref={slug}#bibliografia">{t('Consultar bibliografía','Kontsultatu bibliografia')} →</a>
</article>"""
    entity={'@type':'LandmarksOrHistoricalBuildings','name':row['name'][lang],'url':url,
            'inLanguage':lang,'description':intro,
            'isPartOf':{'@type':'CollectionPage','name':t('Fichas históricas','Historia fitxak'),'url':ORIGIN+BASE[lang]}}
    if image: entity['image']=ORIGIN+'/'+image
    coords=anchor_to_wgs84(row.get('anchor'))
    if coords:
        entity['geo']={'@type':'GeoCoordinates','latitude':coords[0],'longitude':coords[1]}
    breadcrumbs={'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':1,'name':'Gasteiztoria','item':ORIGIN+'/'},
        {'@type':'ListItem','position':2,'name':t('Fichas históricas','Historia fitxak'),'item':ORIGIN+BASE[lang]},
        {'@type':'ListItem','position':3,'name':row['name'][lang],'item':url},
    ]}
    ld={'@context':'https://schema.org','@graph':[entity,breadcrumbs]}
    return frame(lang,slug,row['name'][lang],intro,body,image,route_return=route_return,ld_json=ld)


def publish_records(out,links,snippets):
    def read(path): return (out/path).read_text()
    def data(path): return json.loads(read(path))
    def patch(path,old,new):
        text=read(path)
        if text.count(old)!=1: raise ValueError('Template changed: '+path)
        (out/path).write_text(text.replace(old,new))
    manifest=data('origen-publicacion.json')
    atlas=data('city/history-layers.json')
    photos=data('city/photos.json')
    assets={p['path']:p for p in manifest['photos']}
    pictures={p['id']:p for p in photos['photos']}
    ids=[r['id'] for p in atlas['phases'] for r in p['features']]
    if (len(ids)!=len(set(ids)) or len(ids)!=manifest['historicalRecords']['totalPublished']
        or not all(re.fullmatch('[a-z0-9-]+',s) for s in ids)):
        raise ValueError('Invalid public record routes')
    guides=load_guides(out,ids)
    apply_atlas_guides(out,atlas,guides)
    if photos['photos']:
        reading.connect(out,atlas,photos,assets,guides)
    route_return=(out/'route-return.js').is_file()
    count=0
    for lang,base in BASE.items():
        directory=out/base.lstrip('/')
        directory.mkdir(parents=True,exist_ok=True)
        title='Fichas históricas' if lang=='es' else 'Historia fitxak'
        collection='Explorar la colección con filtros' if lang=='es' else 'Arakatu bilduma iragazkiekin'
        intro=(f'{len(ids)} fichas de Vitoria-Gasteiz por época, con mapas y fuentes.' if lang=='es'
               else f'Gasteizko {len(ids)} historia fitxa garaika, mapekin eta iturriekin.')
        index=[f'<h1>{title}</h1>{discovery.shell("record",lang)}<p>{intro}</p><a class="atlas-btn" href="/?lang={lang}#bilduma">{collection} →</a>']
        for phase in atlas['phases']:
            index.append('<h2>'+esc(phase['name'][lang])+'</h2><ul class="directory">')
            for row in phase['features']:
                slug=row['id']
                index.append(f'<li><a href="{base}/{slug}">{esc(row["name"][lang])}</a></li>')
                photo=None
                photo_ids=photos['featurePhotos'].get(slug)
                if photo_ids:
                    p=pictures[photo_ids[0]]
                    asset=assets['city/photos/'+p['id']+'.webp']
                    if (asset['source']!='https://photo.araba.eus/s/photoaraba/item/'+str(p['archive'])
                        or asset['license']!='CC BY-NC-SA 4.0' or not (out/asset['path']).is_file()):
                        raise ValueError('Check photo '+slug)
                    photo=(p,asset)
                names=''.join(snippets[lang][key] for key in links.get(slug,[]))
                html=record(lang,phase,row,atlas['sources'],photo,names,guides.get(slug),route_return)
                (directory/(slug+'.html')).write_text(html)
                count+=1
            index.append('</ul>')
        index_ld={'@context':'https://schema.org','@type':'CollectionPage','name':title,
                  'url':ORIGIN+base,'inLanguage':lang,'description':intro}
        directory.with_suffix('.html').write_text(frame(lang,'',title,intro,''.join(index),ld_json=index_ld))
    # External hash arrivals change only this history entry. In-app filters,
    # modal returns and old fragment navigation continue through the SPA.
    route_js="""window.GTRecords = (()=>{
 const bases=%s, ids=new Set(%s);
 const path=(lang,id)=>bases[lang]+(id?'/'+id:'');
 function arrive(lang){
   if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')return false;
   const match=location.hash.match(/^#bilduma\\/([a-z0-9-]+)$/);
   if(!match||!ids.has(match[1]))return false;
   const url=new URL(location.href);
   url.pathname=path(lang,match[1]);url.searchParams.delete('lang');url.hash='';
   location.replace(url.href);
   return true;
 }
 return {path,arrive};
})();""" % (json.dumps(BASE),json.dumps(ids))
    (out/'record-routes.js').write_text(route_js)
    home=read('index.html')
    start=home.index('>',home.index('<nav id="navigation"'))+1
    end=home.index('</nav>',start)
    patch('index.html',home[start:end],nav())
    patch('index.html','</head>','<link rel="stylesheet" href="/records.css"><script defer src="/pillars.js"></script></head>')
    marker='<script defer src="museum.js">'
    patch('index.html',marker,'<script defer src="/record-routes.js"></script>'+marker)
    patch('index.html','<noscript>',f'<noscript><p class="wrap"><a href="{BASE["es"]}">Fichas históricas</a> · <a href="{BASE["eu"]}">Historia fitxak</a></p>')
    marker='<a class="gt-index-link" id="namesIndex"'
    patch('index.html',marker,f'<a class="gt-index-link" id="recordsIndex" href="{BASE["eu"]}" data-es="Filtrar por barrio, época y fotografía →">Iragazi auzoka, garaika eta argazkien arabera →</a> '+marker)
    manifest['recordPages']=dict(paths=BASE,perLanguage=len(ids),pages=count,edition=manifest['texts']['edition'])
    (out/'origen-publicacion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print('Static historical records:',count)
    if guides:
        print('Monument guides:',len(guides),'in both languages')

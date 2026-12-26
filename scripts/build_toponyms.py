"""Render the approved Oposik place names into the catalogue, notebook and Atlas."""
from collections import defaultdict, Counter
from hashlib import sha256
from html import escape
import json
from pathlib import Path
from urllib.parse import urlsplit

from build_calendar import fetch
from build_publication import replace_once

VERSION = 'toponimia-es-eu-01'
DIGEST = '3a08df2e26a692780cf1c6dcdb54526fe58b87c85a1b6271c943e64797d021b9'
GROUPS = dict(city=('Ciudad','Hiria'),district=('Barrios y núcleos','Auzoak eta herriguneak'),
              street=('Calles y lugares','Kaleak eta lekuak'))
GRADES = {'documentado':'dokumentatua','hipótesis':'arrazoizko hipotesia',
          'hipótesis sólida':'hipotesi sendoa','discutido':'eztabaidan','sin aclarar':'argitu gabe'}
CSS = """
.gt-name {border-left:3px solid #b47d39;padding:0.2rem 0 0.2rem 1rem;margin:1.2rem 0;
  text-align:left;line-height:1.52;overflow-wrap:anywhere;min-width:0;max-width:100%;box-sizing:border-box}
.gt-name .gt-label,.gt-name .gt-cites {display:block;font:600 .8rem/1.55 system-ui;letter-spacing:.02em}
.gt-name .gt-label {text-transform:uppercase}
.gt-name .gt-title {display:block;font:bold 1.23rem/1.3 Georgia,serif;margin:.3rem 0}
.gt-name .gt-grade {display:block;font:bold .91rem/1.55 system-ui;margin:.55rem 0}
.gt-name .gt-copy {display:block;font:inherit;line-height:1.55;margin:.45rem 0}
.gt-name .gt-cites a,.gt-index-link {color:inherit;text-decoration:underline;text-underline-offset:.17em;display:inline;white-space:normal}
.gt-name .gt-cites a:focus-visible,.gt-index-link:focus-visible {outline:2px solid currentColor}
.gt-index-link {display:inline-block;margin:0 0 1em;font:600 .92rem/1.5 system-ui}
"""
PAGE = """
body{background:#f8f5ec;color:#22382f;margin:auto;max-width:46rem;padding:1.4rem;font:1.1rem/1.55 Georgia,serif}
header,nav{display:flex;gap:1.2rem;flex-wrap:wrap;font:600 .95rem/1.6 system-ui}
header{justify-content:space-between;border-bottom:1px solid #887e62;padding-bottom:1.2rem}
a{color:#265547;text-underline-offset:.2em}
h1{font-size:clamp(2rem,7vw,3.5rem);line-height:1.1;margin:2.7rem 0 1.6rem}
h2{font-size:1.8rem;margin-top:3rem;border-bottom:1px solid #887e62}
section{padding:1rem 0;border-bottom:1px dotted #9c997e;scroll-margin-top:1rem}
section:target{background:#eee8d5}
section .gt-name{margin:.4rem 0}
section .gt-title{font-size:1.55rem}
section>a{font:600 .85rem/1.5 system-ui}
"""

def card(slug, row, lang, street):
    es = lang == 'es'
    def t(a,b): return a if es else b
    degree = row['degree']
    grade = ('hipótesis razonable' if degree=='hipótesis' else degree) if es else GRADES[degree]
    parts = [f'<div class="gt-name" data-toponym="{slug}">',
             '<span class="gt-label">'+t('Origen del nombre','Izenaren jatorria')+'</span>',
             '<strong class="gt-title">'+escape(row['name'][lang])+'</strong>']
    if row['name']['es'] != row['name']['eu']:
        parts.append('<span class="gt-cites">'+t('EU','ES')+' · '+escape(row['name']['eu' if es else 'es'])+'</span>')
    if street and street.casefold() not in row['name']['eu'].casefold():
        parts.append('<span class="gt-cites">'+t('Callejero del atlas','Atlaseko kale izendegia')+' · '+escape(street)+'</span>')
    if row['old']:
        parts.append('<span class="gt-copy">'+t('Formas históricas','Forma historikoak')+' · '+escape(row['old'])+'</span>')
    if row['attestation']:
        parts.append('<span class="gt-copy">'+t('Primera mención documentada','Dokumentatutako lehen aipamena')+
                     ' · '+escape(row['attestation'][lang])+'</span>')
    criterion = t('Origen','Jatorria')
    if slug=='victoriacum': criterion=t('Identificación con Vitoria','Gasteizekin identifikatzea')
    if slug=='coronacion': criterion=t('Iglesia y cronología','Eliza eta kronologia')
    parts.append('<strong class="gt-grade">'+criterion+' · '+grade+'</strong>')
    if row['evidence'] and slug not in ('victoriacum','coronacion'):
        parts.append('<span class="gt-cites">'+escape(row['evidence'][0 if es else 1])+'</span>')
    parts.append('<span class="gt-copy">'+escape(row['origin'][lang])+'</span>')
    refs = [escape(row['bibliography'])] if row['bibliography'] else []
    for source in row['sources']:
        url = urlsplit(source['url'])
        if url.scheme not in ('https','http') or not url.hostname or url.username:
            raise ValueError('Invalid source')
        title = source['title']
        if title.startswith('Wikipedia'): title += t(' (contraste)',' (alderaketa)')
        refs.append('<a target="_blank" rel="noopener noreferrer" href="'+escape(source['url'])+'">'+escape(title)+' ↗</a>')
    parts.append('<span class="gt-cites">'+t('Fuentes','Iturriak')+' · '+' · '.join(refs)+'</span></div>')
    return ''.join(parts)


def publish(out, rows):
    data = {r['slug']:r['value'] for r in rows}
    if len(rows)!=42 or sha256(json.dumps(data,ensure_ascii=False,sort_keys=True).encode()).hexdigest()!=DIGEST:
        raise ValueError('Unexpected Oposik edition')
    def read(path): return (out/path).read_text()
    def patch(path, old, new):
        (out/path).write_text(replace_once(read(path),old,new))
    records = {x['id'] for phase in json.loads(read('city/history-layers.json'))['phases'] for x in phase['features']}
    districts = {'barrio/'+r['key'] for r in json.loads(read('neighborhoods.json'))}
    if districts!={'barrio/'+x[1] for x in json.loads(read('city/barrios.json'))} or 'barrio/Txile' in districts:
        raise ValueError('Check districts')
    streets = [p for p in json.loads(read('city/places.json')) if p[4]=='s']
    links = defaultdict(list)
    aliases = {}
    for slug,r in data.items():
        for target in r['targets']:
            if target.startswith('street/'):
                street, = [p for p in streets if p[1]==target[7:]]
                aliases[slug] = street[0]
            elif target.startswith('rural/'):
                if read('rural.js').count('["'+target[6:]+'","u')!=1:
                    raise ValueError('Unknown municipal entry '+target)
            elif target not in districts | records | {'story1181'}:
                raise ValueError('Unknown target '+target)
            links[target].append(slug)
    links['story1181']=['gasteiz','vitoria','victoriacum']
    if data['txile']['targets']!=['street/Chile'] or aliases['txile']!='Txile Kalea':
        raise ValueError('Txile is a street')
    snippets = {}
    for lang in ['es','eu']:
        es = lang=='es'
        title = 'Topónimos de Vitoria-Gasteiz' if es else 'Gasteizko leku-izenak'
        alt = 'eu' if es else 'es'
        snippets[lang]={k:card(k,v,lang,aliases.get(k)) for k,v in data.items()}
        page=[f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
              f'<title>{title} · Gasteiztoria</title><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/toponimia.css"><style>{PAGE}</style>',
              f'<body id="top"><header><a href="/?lang={lang}#bilduma"><img class="gt-logo" src="/logo.svg" width="189" height="35" alt="Gasteiztoria"></a>',
              f'<a id="other" hreflang="{alt}" href="/toponimia-{alt}">'+('Euskara' if es else 'Castellano')+'</a></header>',
              f'<main><h1>{title}</h1><nav>']
        for group,names in GROUPS.items():
            page.append(f'<a href="#{group}">{names[not es]}</a>')
        page.append('</nav>')
        for group,names in GROUPS.items():
            page.append(f'<h2 id="{group}">{names[not es]}</h2>')
            for slug in (links['story1181'] if group=='city' else sorted(k for k,r in data.items() if r['section']==group)):
                page.append(f'<section id="{slug}">'+snippets[lang][slug]+'<a href="#top">↑ '+('Índice' if es else 'Aurkibidea')+'</a></section>')
        page.append('</main><script>function sync(){document.getElementById("other").hash=location.hash}sync();addEventListener("hashchange",sync)</script></body></html>')
        (out/f'toponimia-{lang}.html').write_text('\n'.join(page))
    # Markup is escaped by card(). Only existing stable identifiers are used at runtime.
    js = 'window.GTNames = (()=>{\nconst links='+json.dumps(links,ensure_ascii=False)+';\nconst cards='+json.dumps(snippets,ensure_ascii=False)+r""";
    return (root,id,lang)=>{
      if(!root || !Object.hasOwn(links,id))return;
      const list=links[id];
      for(const key of list)root.insertAdjacentHTML('beforeend',cards[lang][key]);
      const a=document.createElement('a');
      a.className='gt-index-link';
      a.href='/toponimia-'+lang+'#'+list[0];
      a.textContent=lang==='es'?'Todos los topónimos →':'Leku-izen guztiak →';
      root.append(a);
    }
})();
"""
    (out/'toponimia.js').write_text(js)
    (out/'toponimia.css').write_text(CSS)
    for filename,marker,attr in [('index.html','<script defer src="app.js">',' defer'),('atlas-02.html','<script src="memory.js">','')]:
        patch(filename,marker,'<link rel="stylesheet" href="toponimia.css"><script'+attr+' src="toponimia.js"></script>\n'+marker)
    marker='<details class="deepDive storyDeep" id="storyDeepDive">'
    patch('index.html',marker,'<div id="charterNames"></div>\n'+marker)
    marker='<details id="rural">'
    patch('index.html',marker,'<a class="gt-index-link" id="namesIndex" href="/toponimia-eu">Gasteizko leku-izenak →</a>\n'+marker)
    marker='document.documentElement.lang = lang;'
    patch('app.js',marker,marker+"""
  $('namesIndex').href='/toponimia-'+lang;
  $('namesIndex').textContent=lang==='es'?'Topónimos de Vitoria-Gasteiz →':'Gasteizko leku-izenak →';
  $('charterNames').replaceChildren();
  window.GTNames?.($('charterNames'),'story1181',lang);""")
    for file,marker,call in [
        ('rural.js',"add('p',tr(es,eu));","row,'rural/'+name"),
        ('museum.js',"const body=make('div','','recordBody');","body,item.id"),
        ('atlas-02.html',"info.append(tag('h2',nameOf(e)));","info,e.id")]:
        patch(file,marker,marker+'\n  window.GTNames?.('+call+',lang);')
    patch('atlas-02.html','function locate(xy,name,desc,years){','function locate(xy,name,desc,years,streetKey){')
    marker='nearby(xy);if(years){'
    patch('atlas-02.html',marker,"if(streetKey)window.GTNames?.(info,'street/'+streetKey,lang);\n "+marker)
    marker="locate:row=>locate(row.slice(2,4),row[lang==='es'?1:0])"
    patch('atlas-02.html',marker,marker[:-1]+",null,null,row[4]==='s'?row[1]:null)")
    manifest = json.loads(read('origen-publicacion.json'))
    manifest['toponyms']=dict(edition=VERSION, counts=Counter(r['section'] for r in data.values()), sha256=DIGEST)
    (out/'origen-publicacion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    from build_records import publish_records
    publish_records(out,links,snippets)
    print('Oposik',VERSION,len(data),'names',len(links),'targets')


if __name__=='__main__':
    publish(Path('site-output'),fetch('gasteiz_publication_patch',VERSION))

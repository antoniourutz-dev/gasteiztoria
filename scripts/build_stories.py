"""Generate bilingual, independently addressable articles and their shared atlas index."""
from html import escape as h
import json
from pathlib import Path
import sys
from build_egunez import articles
newspaper = articles()
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
CITY = DIST / 'city'
CHECK = '--check' in sys.argv
BASE = 'https://gasteiztoria.vercel.app'
stories = json.loads((ROOT / 'editorial/stories.json').read_text())
photos = {p['id']: p for p in json.loads((CITY / 'photos.json').read_text())['photos']}
features = {f['id'] for p in json.loads((CITY / 'history-layers.json').read_text())['phases'] for f in p['features']}
districts = {'barrio/' + b[1] for b in json.loads((CITY / 'barrios.json').read_text())}
ids = {s['id']:s for s in stories}


def write(name, value):
    path = DIST / name
    if CHECK:
        if not path.exists() or path.read_text() != value:
            sys.exit(f'Out of date: {path}. Run python3 scripts/build_stories.py')
    else:
        path.parent.mkdir(exist_ok=True)
        path.write_text(value)


def image(pid):
    return 'city/' + (pid if pid.isdigit() else 'photos/' + pid) + '.webp'


def article(s, lang, number):
    def tr(eu, es):
        return eu if lang == 'eu' else es

    def t(key):
        return h(s[key][lang])

    def url(locale):
        return f"{s['id']}-{locale}.html"

    home = f'../?lang={lang}#istorioak'
    other = tr('es', 'eu')
    lang_links = ''.join(f'<a lang="{l}" hreflang="{l}" aria-current="{str(l==lang).lower()}" href="{url(l)}">{l.upper()}</a>' for l in ['eu','es'])
    media = []
    tabs = []
    for i, pid in enumerate(s['photos']):
        if pid in photos:
            p = photos[pid]
            author = p['author'].replace('autor no indicado / egilea zehaztu gabe', 'autor no indicado')
            author = author.replace('autor no indicado', tr('egilea zehaztu gabe', 'autor no indicado'))
            if s.get('world') and lang == 'eu' and author.startswith('Fondo '):
                author = author[6:]+' funtsa'
            credit = f"""{h(author)} · <a href="https://photo.araba.eus/s/photoaraba/item/{p['archive']}">Photo Araba</a> · {h(p['ref'])}
            · <a rel="license" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>"""
            alt = h(p['caption'][lang])
            label = h(p['date'][lang])
            precision = h(p['precision'][lang])
        else:
            label = pid
            credit = '<a href="https://www.geo.euskadi.eus/">geoEuskadi</a> · ' + tr('Eusko Jaurlaritza', 'Gobierno Vasco')
            alt = tr('Gasteizko ekialdea airetik', 'Vista aérea del este de Vitoria') + ' · ' + pid
            precision = tr('Salburuko auzoaren ingurua · irudia moztuta.', 'Entorno del barrio de Salburua · recorte.')
        year_label = str(p['years'][0]) if pid in photos else pid
        if pid in photos and p['years'][0] != p['years'][1]:
            year_label += '–' + str(p['years'][1])
        tabs.append(f'<button aria-controls="view{i}" aria-pressed="{str(not i).lower()}">{i+1:02} · {year_label}</button>')
        media.append(f"""<figure id="view{i}"><div class="frame{' aerial' if pid.isdigit() else ''}"><img src="../{image(pid)}" alt="{alt}"></div>
        <figcaption>{alt} <span>{label} · {credit}</span><small>{precision}</small></figcaption></figure>""")
    pager = '<div id="tabs" hidden>' + ''.join(tabs) + '</div>' if len(tabs)>1 else ''
    clippings = ''
    for entry in newspaper:
        if entry['story'] != s['id']:
            continue
        page = entry['page']
        caption = entry['name']+' · '+'.'.join(reversed(entry['printed'].split('-')))+tr(f' · {page}. or.',f' · p. {page}')
        clippings += f"""<section class="cutting"><h2>{h(entry['title'][lang])}</h2>
<p>{h(entry['body'][lang])}</p>
<a href="../{entry['image']}"><img loading="lazy" src="../{entry['image']}" alt="{caption}"></a>
<a href="{entry['url']}">{caption} ↗</a></section>"""
    sources = ''.join(f'<li><a href="{h(link)}">{h(name[lang] if isinstance(name,dict) else name)} ↗</a></li>' for name,link in s['sources'])
    documents = ''
    world = ''
    if s.get('world'):
        u,v = photos[s['photos'][0]]['anchor']
        year = int(s['world'])
        target = f"/3d?lang={lang}&amp;era={year}&amp;u={u}&amp;v={v}"
        world = f'<a class="compare" href="{target}">{tr("Ikusi ingurua 3Dn","Ver el entorno en 3D")} · {year} ↗</a>'
        documents = f'<a class="returnShow" href="../?lang={lang}#erakusketa/{s["photos"][0]}">← {tr("Gasteiz gertutik · Erakusketa", "Vitoria de cerca · Exposición")}</a>'
    if s.get('documents'):
        records = []
        for doc in s['documents']:
            target = f"https://photo.araba.eus/s/photoaraba/item/{doc['archive']}"
            records.append(f"""<a href="{target}" target="_blank" rel="noopener noreferrer">
<strong>{h(doc['title'][lang])} ↗</strong>
<span>{h(doc['note'][lang])}</span><small>Photo Araba · {h(doc['ref'])}</small></a>""")
        documents = f"""<section class="documents" id="documents">
<h2>{tr("Artxiboan ikertzen jarraitu", "Sigue la pista en el archivo")}</h2>
{''.join(records)}
<a class="returnShow" href="../?lang={lang}#erakusketa/{s['photos'][0]}">← {tr("Gasteiz gertutik · Erakusketa", "Vitoria de cerca · Exposición")}</a>
</section>"""
    place = s['places'][0]
    layer = 'photos' if place.startswith('foto/') else 'lost' if place=='plaza-fueros' else 'heritage'
    a,b = s['years']
    query = h(urlencode(dict(lang=lang,place=place,layer=layer,left=a,right=b,compare=1)))
    related = ids[s['related']]
    heading = t('title')
    memory = ''
    if s['id']=='salburua':
        memory = f'''<p><a href="../?lang={lang}#bilduma/capital-verde">{tr('Europako Hiriburu Berdea 2012','Capital Verde Europea 2012')} →</a></p>'''
    if 'memory' in s:
        memory = f'''<h2>{tr('Auzoaren memoria · 1976','Memoria del barrio · 1976')}</h2><p>{t('memory')}</p>'''
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{heading} · {t('name')} · Gasteiztoria</title>
<meta name="description" content="{t('lead')}">
<meta property="og:title" content="{heading}"><meta property="og:description" content="{t('lead')}">
<meta property="og:image" content="{BASE}/{image(s['photos'][0])}">
<link rel="alternate" hreflang="{other}" href="{url(other)[:-5]}">
<link rel="icon" href="../favicon.svg"><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="../stories.css"><link rel="stylesheet" href="../type.css">
</head>
<body class="reader" data-story="{s['id']}">
<header><div class="shell"><a class="wordmark" href="../?lang={lang}"><img class="gt-logo" src="/logo.svg" width="189" height="35" alt="Gasteiztoria"></a>
<nav aria-label="{tr('Hizkuntza','Idioma')}">{lang_links}</nav></div></header>
<main class="shell">
<div class="crumb"><a href="{home}">← {tr('Istorio guztiak','Todas las historias')}</a><span>{number:02} / {len(stories):02}</span></div>
<article><div class="album">{pager}{''.join(media)}</div>
<div class="copy">
<p class="label">{t('name')} · {s['period']}</p><h1>{heading}</h1>
<p class="lead">{t('lead')}</p><h2>{t('heading')}</h2>
<p>{t('first')}</p><p>{t('second')}</p>{memory}{clippings}
<section><h2>{t('aside')}</h2><p>{t('detail')}</p></section>{documents}{world}
<a class="compare" href="../atlas-02?{query}">{tr('Alderatu atlasean','Comparar en el atlas')} · {a} / {b} ↗</a>
<details id="sources"><summary>{tr('Iturriak eta dokumentuak','Fuentes y documentos')}</summary><ul>{sources}</ul></details>
</div></article>
<footer><a href="{related['id']}-{lang}.html"><span class="label">{tr('Lotutako istorioa','Historia relacionada')} · {h(related['name'][lang])}</span>
<strong>{h(related['title'][lang])} →</strong></a><a href="{home}">{tr('Itzuli bildumara','Volver a la colección')} ↑</a></footer>
</main><script src="../bookmarks.js"></script><script src="../reader.js"></script></body></html>
"""


def build():
    assert len(ids)==len(stories)
    cards = []
    used = set()
    for n,s in enumerate(stories,1):
        for key in ('title','lead','heading','first','second','aside','detail','name'):
            assert all(s[key][lang].strip() for lang in ('es','eu')), key
        for y in s['years']:
            assert (CITY / (y+'.webp')).exists(), y
        for p in s['photos']:
            assert (DIST / image(p)).is_file() and (p in photos or p.isdigit()), p
        for place in s['places']:
            assert place in features or place in districts or (place.startswith('foto/') and place[5:] in photos), place
            assert place not in used, place
            used.add(place)
        assert s['sources'] and all(link.startswith('https://') for _,link in s['sources'])
        for lang in ('es','eu'):
            write(f"istorioak/{s['id']}-{lang}.html", article(s,lang,n))
        card = {k:s[k] for k in ('id','title','lead','places','name','period','start','aliases')}
        pic = s['photos'][0]
        card['cover'] = image(pic)
        card['featured'] = s.get('featured', False)
        card['credit'] = photos[pic]['author']+' · Photo Araba' if pic in photos else 'geoEuskadi'
        if s.get('documents'):
            for doc in s['documents']:
                assert isinstance(doc['archive'], int) and doc['ref']
                assert all(doc[k][lang].strip() for lang in ('es', 'eu') for k in ('title','note'))
            card['exhibit'] = s['photos']
            card['documents'] = s['documents']
        elif s.get('exhibit'):
            card['exhibit'] = s['photos']
            card['documents'] = []
        cards.append(card)
    memory = json.loads((ROOT / 'editorial/memory.json').read_text())
    for item in memory:
        if 'place' in item:
            key = item['place']
            assert key in features or (key.startswith('foto/') and key[5:] in photos), key
        for lang in ('eu','es'):
            assert item['name'][lang] and item['text'][lang]
    write('memory.js','// Generated by scripts/build_stories.py\nconst memoryPlaces = '+json.dumps(memory,ensure_ascii=False,indent=2)+';\n')
    write('story-index.js','// Generated by scripts/build_stories.py\nconst cityStories = '+json.dumps(cards,ensure_ascii=False,indent=2)+';\n')


if __name__ == '__main__':
    build()

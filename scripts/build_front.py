"""Publish the two entry documents and the existing audio edition outside WebGL."""
from html import escape, unescape
import json
from pathlib import Path
import re
import shutil
import sys
from build_records import ORIGIN, ROUTES

WEB = Path(__file__).resolve().parents[1] / 'mundo3d/web'
RECORDS = {
    'estadio-mendizorrotza':31,
    'capital-verde':29, 'fournier-primer-taller-plaza-nueva':30,
    'fabrica-fournier-san-cristobal-1948':30, 'fournier-manuel-iradier':30,
    'plazuela-de-los-naipes-adurtza':30,
    'hallazgos':2, 'muralla':3, 'catedral-vieja':4, 'convento-san-francisco-restos':5,
    'hospital-santiago-olaguibel':7, 'juderia':8, 'judimendi-parque-memoria':8,
    'casa-cordon':9, 'convento-magdalena':12, 'plaza-nueva':13, 'arquillos':13,
    'montehermoso':14, 'florida':18, 'virgen-blanca':19, 'catedral-nueva':20,
    'basilica-san-prudencio-san-andres-armentia':22, 'machete':25, 'zaramaga':26,
}
STORIES = {
    'vg-estadio-mendizorrotza':31,
    'vg-muralla':3, 'vg-francisco':5, 'vg-convento-san-francisco-restos':5,
    'vg-hospital-santiago-olaguibel':7, 'vg-hospital':7, 'vg-magdalena':12,
    'vg-plaza-nueva':13, 'vg-montehermoso':14, 'vg-florida':18,
    'vg-pozo':19, 'vg-virgen-blanca':19, 'vg-catedral-nueva':20, 'espetxea':21,
    'armentia':22, 'vg-celedon':23, 'vg-celedones':23, 'vg-berenguela':24, 'vg-juramento':25,
}
ALBUM = {'naiperas':30, 'santa-maria':4, 'judimendi':8, 'san-prudentzio':22, 'zeledon':23, 'zaramaga':26}
STOPS = {'santa-maria':28, 'palacios':9, 'arquillos':13, 'florida-tren':18, 'zaramaga-salburua':26}

AUDIO = json.loads((WEB.parents[1] / 'editorial/audio.json').read_text())
SPECIALS = AUDIO['specials']

def episodes():
    return json.loads((WEB / 'data/episodes.json').read_text()) + AUDIO['newEpisodes']

def write_resolver(folder, name, tracks):
    # A null target means the catalogue entry is visible but audio is not released.
    payload = json.dumps({k:v for k,v in tracks.items() if v is not None}, ensure_ascii=False, indent=2)
    (folder/name).write_text("import { createResolver } from './storage.mjs';\n"
                             f"export const voiceURL = createResolver({payload});\n")

def publish_catalogue(out):
    folder = out / 'podcast'
    folder.mkdir(exist_ok=True)
    for old in folder.glob('[0-9]*.json'):
        old.unlink()
    shutil.copyfile(WEB / 'src/storage.mjs', folder / 'storage.mjs')
    tracks = AUDIO['episodes']
    # The original web copies share a directory with tours. Check the actual filename.
    for source, target in tracks.items():
        match = re.fullmatch(r'episodes/([0-9]{2})\.mp3', source)
        if not match or (target is not None and source != target and not re.fullmatch(
                rf'freetours/web-v1/episodes-{match[1]}-[0-9a-f]{{10}}\.mp3', target)):
            raise ValueError(f'Unexpected podcast track {source}')
    other = {s['id']:s['path'] for s in SPECIALS}
    published = [path for path in other.values() if path is not None]
    if (len(other) != len(SPECIALS) or len(set(published)) != len(published)
            or any(not re.fullmatch('[a-z][a-z-]+', k) or (v is not None and not re.fullmatch(r'leyends/[A-Za-z0-9-]+\.mp3', v))
                   for k,v in other.items())):
        raise ValueError('Check special recordings')
    write_resolver(folder, 'voice.mjs', tracks)
    write_resolver(folder, 'special-voice.mjs', other)
    catalogue = {}
    if set(AUDIO['index']) != {str(i) for i in range(1,len(tracks)+1)}:
        raise ValueError('Missing episode classification')
    for row in [*AUDIO['index'].values(), *SPECIALS]:
        if (row['topic'] not in AUDIO['topics'] or not row['eu'].strip() or not row['eras']
                or set(row['eras']) - AUDIO['eras'].keys()):
            raise ValueError('Missing or unknown audio category')
    for item in episodes():
        key = item['id']
        if f'episodes/{key:02d}.mp3' not in tracks or key in catalogue:
            raise ValueError(f'Check audio track {key}')
        parts = item['parts']
        if not parts or parts[0][2] != 0 or parts[-1][2] >= item['duration'] or any(a[2]>=b[2] for a,b in zip(parts,parts[1:])):
            raise ValueError(f'Check chapter times {key}')
        catalogue[key] = dict(id=key,title=item['title'],duration=round(item['duration']),
                              available=bool(tracks[f'episodes/{key:02d}.mp3']),
                              places=[p for p,v in RECORDS.items() if v==key], **AUDIO['index'][str(key)])
    if list(catalogue) != list(range(1,len(tracks)+1)):
        raise ValueError('Check episode numbering')
    payload = json.dumps(list(catalogue.values()),ensure_ascii=False,separators=(',',':'))
    fields = ('id','es','eu','introEs','introEu','place','duration','topic','eras')
    public = [dict({k:s[k] for k in fields}, available=bool(s['path'])) for s in SPECIALS]
    exports = {'specials':public, 'topics':AUDIO['topics'], 'eras':AUDIO['eras']}
    (folder/'catalogue.mjs').write_text('export default '+payload+';\n'+''.join(
        f'export const {k} = {json.dumps(v,ensure_ascii=False)};\n' for k,v in exports.items()))
    return catalogue

PLAYER='<link rel="stylesheet" href="/podcast.css"><script type="module" src="/podcast.mjs?v=3"></script>'

def publish_audio(out):
    catalogue=publish_catalogue(out)
    reader=out/'kaleak.js'
    reader.write_text(reader.read_text().replace('/*STORY_AUDIO*/{}',json.dumps(STORIES)))
    def panel(n):
        title=escape(catalogue[n]['eu' if lang=='eu' else 'title'])
        t=catalogue[n]['duration']
        listen='Escuchar' if lang=='es' else 'Entzun'
        label='Pódcast en castellano' if lang=='es' else 'Podcasta gaztelaniaz'
        control=(f'<button type="button" data-episode="{n}">{listen} · {t//60}:{t%60:02}</button>'
                 if catalogue[n]['available'] else pending)
        return (f'<div class="story-audio">{control}'
                f'<a href="/?lang={lang}#podcast/{n}"><small>{label}</small><span lang="{lang}">{title} →</span></a></div>')
    def install(path, html):
        path.write_text(html.replace('</head>',PLAYER+'</head>',1))
    world = out/'3d.html'
    install(world,world.read_text())
    for lang in ('es','eu'):
        pending='<span>'+('Audio pendiente de publicación' if lang=='es' else 'Audioa argitaratu gabe')+'</span>'
        for family, mapping in [('records',RECORDS),('stories',STORIES),('album',ALBUM)]:
            for slug,n in mapping.items():
                path=(out/'istorioak'/f'{slug}-{lang}.html' if family=='album' else
                      out/ROUTES[family][lang].lstrip('/')/(slug+'.html'))
                html=path.read_text()
                if html.count('</h1>')!=1: raise ValueError(path)
                install(path,html.replace('</h1>','</h1>'+panel(n),1))
        for special in SPECIALS:
            path=out/ROUTES['records'][lang].lstrip('/')/(special['place']+'.html')
            key=special['id']
            label='Relato especial en castellano' if lang=='es' else 'Kontakizun berezia gaztelaniaz'
            listen='Escuchar' if lang=='es' else 'Entzun'
            control=(f'<button type="button" data-special="{key}">{listen}</button>'
                     if special['path'] else pending)
            card=(f'<div class="story-audio">{control}'
                  f'<a href="/?lang={lang}#relatos/{key}"><small>{label}</small>{escape(special[lang])} →</a></div>')
            install(path,path.read_text().replace('</h1>','</h1>'+card,1))
        path=out/('es/vitoria-en-10-minutos.html' if lang=='es' else 'eu/gasteiz-10-minutuan.html')
        html=path.read_text()
        for slug,n in STOPS.items():
            pos=html.index('<div class="visit-related">',html.index(f'id="{slug}" data-stop'))
            html=html[:pos]+panel(n)+html[pos:]
        install(path,html)
    print(f'Audio catalogue · {len(catalogue)} podcasts and {len(SPECIALS)} specials (metadata only)')

def spanish(html):
    # Preserve the Basque originals for in-place switching, including localized links.
    def translate(m):
        tag,attrs,es,tail,eu=m.groups()
        original=escape(unescape(eu))
        return f'<{tag}{attrs}data-eu="{original}" data-es="{es}"{tail}>{es}</{tag}>'
    html=re.sub(r'<([\w-]+)([^<>]*?\s)data-es="([^"]*)"([^<>]*)>([^<]*)</\1>',translate,html)
    def attrs(m):
        tag=m.group()
        for source,target,save in [('data-lang-es-href','href','data-lang-eu-href'),('data-label-es','aria-label','data-label-eu')]:
            new=re.search(' '+source+'="([^"]*)"',tag)
            if new:
                tag=re.sub(' '+target+'="([^"]*)"',lambda v:f' {save}="{v[1]}" {target}="{new[1]}"',tag)
        return tag
    html=re.sub(r'<[a-z][^<>]* (?:data-lang-es-href|data-label-es)="[^"]*"[^<>]*>',attrs,html)
    return (html.replace('<html lang="eu">','<html lang="es">',1)
        .replace('aria-pressed="true" data-lang="eu"','aria-pressed="false" data-lang="eu"')
        .replace('aria-pressed="false" data-lang="es"','aria-pressed="true" data-lang="es"')
        .replace('href="/eu/gasteiz-10-minutuan#','href="/es/vitoria-en-10-minutos#')
        .replace('action="/eu/fitxak"','action="/es/fichas"')
        .replace('placeholder="Adib. Dato kalea"','placeholder="Ej. Virgen Blanca"')
        .replace('>Andre Maria Zuriaren plaza · 1920</span>', '>Plaza de la Virgen Blanca · 1920</span>')
        .replace('href="/atlas-02?lang=eu"','href="/atlas-02?lang=es"'))

def themed(html):
    # The published place-name catalogue uses HTML's optional head tags.
    # In that case the first body tag is the end of the document metadata.
    return re.sub(r'(?=</head\s*>|<body\b)', '<link rel="stylesheet" href="/edition.css">',
                  html, count=1, flags=re.I)


def publish(out):
    publish_audio(out)
    template=(out/'index.html').read_text()
    template=template.replace('</head>','<link rel="stylesheet" href="/podcast.css"></head>')
    for code,filename,title,summary in [
        ('eu','index.html','Gasteiztoria · Gasteiz, kalez kale',
         'Arakatu Gasteizko historia mapa, argazki, dokumentu eta podcasten bidez. Bilatu leku bat edo hasi bost geldialdiko bisita digitala.'),
        ('es','inicio-es.html','Gasteiztoria · Vitoria-Gasteiz, calle a calle',
         'Explora Vitoria-Gasteiz con mapas, fotos, documentos y pódcast. Busca un lugar o empieza una visita digital de cinco paradas.')]:
        html=spanish(template) if code=='es' else template
        url=ORIGIN+'/?lang='+code
        html=re.sub(r'<title>.*?</title>',f'<title>{title}</title>',html,1)
        for key,text in [('name="description"',summary),('property="og:description"',summary),('property="og:title"',title)]:
            html=re.sub(f'<meta {key} content="[^"]*">',f'<meta {key} content="{text}">',html,1)
        meta=(f'<link rel="canonical" href="{url}">\n'
              f'<link rel="alternate" hreflang="eu" href="{ORIGIN}/?lang=eu">\n'
              f'<link rel="alternate" hreflang="es" href="{ORIGIN}/?lang=es">\n'
              f'<meta property="og:url" content="{url}"><meta property="og:locale" content="{code}_ES">')
        (out/filename).write_text(html.replace('</head>',meta+'\n</head>'))

    # Apply the same type and visual language to all static and interactive
    # readers, including the atlas, photo essays and bilingual collections.
    for path in out.rglob('*.html'):
        html=themed(path.read_text()).replace('href="/podcast.css"', 'href="/podcast.css?v=3"')
        if 'href="/edition.css"' not in html:
            raise ValueError(f'Missing document structure in {path}')
        path.write_text(html)


if __name__=='__main__':
    publish(Path(sys.argv[1] if len(sys.argv)>1 else 'site-output'))

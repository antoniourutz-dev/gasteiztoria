"""Modelos 3D de edificios: el Casco Viejo, la Catedral Nueva, Mendizorrotza y el Buesa Arena, en ES/EU.

Publica a partir de `modelos3d/`:

- el índice `/es/modelos-3d` y `/eu/3d-ereduak`;
- una página por modelo e idioma;
- los recursos comunes (fotos, texturas, sonido) bajo `/3d-assets/modelos-<huella>/`,
  que Vercel sirve como inmutables: la huella cambia cuando cambia algún archivo.

El castellano es el idioma de trabajo: está escrito en `pagina.html` y en `js/`.
El euskera sale de `eu.json`, que relaciona cada texto con su traducción. Si un
texto cambia en el código y no en el diccionario, la publicación se detiene.
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from html import escape as h
from pathlib import Path

from build_front import PLAYER, themed
from build_records import ORIGIN, ROUTES, frame, jsonld_tag, model_url as url

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'modelos3d'
LANGS = ('es', 'eu')
MEDIA = ('fotos', 'materia', 'fuentes')
POSTERS = '/modelos-3d/'  # vistas previas, en dist/modelos-3d/

FICHA = {'es': '/es/fichas/', 'eu': '/eu/fitxak/'}
MODELS = {
    'casco': {
        'title': {'es': 'El Casco Viejo y Santa María en 3D, siglo a siglo', 'eu': 'Alde Zaharra eta Santa Maria 3Dn, mendez mende'},
        'name': {'es': 'El Casco Viejo, siglo a siglo', 'eu': 'Alde Zaharra, mendez mende'},
        'years': '740–2026',
        'summary': {
            'es': 'Mueve un solo mando y mira crecer la colina durante doce siglos: la aldea, las murallas, cada casa en '
                  'su parcela y la catedral de Santa María, piedra a piedra, por dentro y por fuera.',
            'eu': 'Mugitu aginte bakarra eta ikusi muinoa hamabi mendez hazten: herrixka, harresiak, etxe bakoitza bere '
                  'lursailean eta Santa Maria katedrala, harriz harri, barrutik eta kanpotik.'},
        'points': {
            'es': ['Doce siglos en una línea de tiempo continua', 'Santa María por fases, con interior y sección',
                   'Dos años cualesquiera, frente a frente', 'Qué está medido y qué es hipótesis, en color'],
            'eu': ['Hamabi mende denbora-lerro jarraitu batean', 'Santa Maria fasez fase, barrualdea eta ebakidura',
                   'Edozein bi urte, aurrez aurre', 'Zer dagoen neurtuta eta zer den hipotesia, kolorez']},
        'links': [
            ('/es/fichas/catedral-vieja', '/eu/fitxak/catedral-vieja', 'Ficha de Santa María', 'Santa Mariaren fitxa'),
            ('/es/fichas/muralla', '/eu/fitxak/muralla', 'Ficha de la muralla', 'Harresiaren fitxa'),
            ('/3d?lang=es', '/3d?lang=eu', 'La ciudad entera en 3D', 'Hiri osoa 3Dn'),
        ],
        'scripts': ['app'],
        'vendor': [],
        'html_class': '',
        # build_city.py fija la dirección definitiva del motor y de los datos del paseo.
        'body': ' data-ciudad="/3d-assets/ciudad/" data-paseo="/3d-assets/paseo/"',
        'record': 'catedral-vieja',
    },
    'mendizorrotza': {
        'title': {'es': 'Mendizorrotza en 3D, 1922–2026', 'eu': 'Mendizorrotza 3Dn, 1922–2026'},
        'name': {'es': 'Mendizorrotza', 'eu': 'Mendizorrotza'},
        'years': '1922–2026',
        'summary': {
            'es': 'Entra en el campo del Alavés en diez momentos de su historia, siéntate en cualquier butaca y '
                  'camina por el barrio, del trigal de 1922 al estadio de 2026.',
            'eu': 'Sartu Alavesen zelaian haren historiako hamar unetan, eseri nahi duzun aulkian eta ibili '
                  'auzoan zehar, 1922ko garisorotik 2026ko estadiora.'},
        'points': {
            'es': ['Diez épocas con el mismo encuadre', 'Vista real desde cada sector, fila y asiento',
                   'Vestuarios, palcos y sala de prensa', 'Fotografías de archivo de cada momento',
                   'El Glorioso, pódcast sobre la historia del Deportivo Alavés'],
            'eu': ['Hamar garai, enkoadraketa berarekin', 'Sektore, ilara eta eserleku bakoitzeko ikuspegia',
                   'Aldagelak, palkoak eta prentsa-aretoa', 'Une bakoitzeko artxiboko argazkiak',
                   'El Glorioso, Deportivo Alavesen historiari buruzko podcasta gaztelaniaz']},
        'links': [
            ('/es/fichas/estadio-mendizorrotza', '/eu/fitxak/estadio-mendizorrotza',
             'Ficha del estadio', 'Estadioaren fitxa'),
            ('/es/historias/vg-estadio-mendizorrotza', '/eu/istorioak/vg-estadio-mendizorrotza',
             'La historia del estadio', 'Estadioaren istorioa'),
            ('/es/fichas/piscinas-mendizorrotza-recinto-1976', '/eu/fitxak/piscinas-mendizorrotza-recinto-1976',
             'Las piscinas', 'Igerilekuak'),
        ],
        'scripts': ['recursos', 'luz', 'renderer', 'luz-real', 'barrio', 'personas', 'grada', 'actual', 'model',
                    'historia', 'export', 'archivo', 'lugares', 'interiores', 'visit', 'visor-fotos', 'tour',
                    'movimiento', 'paseos', 'tiempo', 'asientos'],
        'vendor': [],
        'html_class': 'opening',
        'record': 'estadio-mendizorrotza',
    },
    'buesa-arena': {
        'title': {'es': 'Fernando Buesa Arena en 3D, 1989–2026', 'eu': 'Fernando Buesa Arena 3Dn, 1989–2026'},
        'name': {'es': 'Fernando Buesa Arena', 'eu': 'Fernando Buesa Arena'},
        'years': '1989–2026',
        'summary': {
            'es': 'De la feria de ganado a la cancha del Baskonia. Elige una butaca desde fuera, vuela hasta ella y '
                  'camina por dentro del pabellón, del vestíbulo a la pista.',
            'eu': 'Abere-azokatik Baskoniaren jokalekura. Aukeratu eserleku bat kanpotik, joan hegan haraino eta '
                  'ibili pabilioi barruan, ataritik kantxara.'},
        'points': {
            'es': ['Once épocas con el mismo encuadre', 'Vuelo de dron hasta cualquiera de las 15.504 localidades',
                   'Vestuarios, túnel, sala de prensa y zona VIP', 'El viaje de la antigua cúpula al aparcamiento',
                   'Fotografías, vuelos históricos y medidas documentadas'],
            'eu': ['Hamaika garai, enkoadraketa berarekin', 'Dron-hegaldia 15.504 eserlekuetako edozeinetara',
                   'Aldagelak, tunela, prentsa-aretoa eta VIP gunea', 'Kupula zaharraren bidaia aparkalekura',
                   'Argazkiak, aireko irudi historikoak eta neurri dokumentatuak']},
        'links': [
            ('https://buesa-arena.com/historia/', 'https://buesa-arena.com/historia/',
             'Historia del recinto', 'Pabilioiaren historia (ES)'),
            ('/es/modelos-3d/mendizorrotza', '/eu/3d-ereduak/mendizorrotza', 'Mendizorrotza', 'Mendizorrotza'),
        ],
        'scripts': ['historia', 'grada', 'luz', 'obra', 'entorno', 'gente', 'arquitectura', 'pista', 'salas', 'dron',
                    'paneles', 'visita'],
        'vendor': ['/vendor/three-0.147.0/three.min.js'],
        'html_class': '',
        'about_url': 'https://buesa-arena.com/',
    },
    'catedral': {
        'title': {'es': 'La Catedral Nueva en 3D, obra a obra', 'eu': 'Katedral Berria 3Dn, obraz obra'},
        'name': {'es': 'La Catedral Nueva, obra a obra', 'eu': 'Katedral Berria, obraz obra'},
        'years': '1907–2026',
        'summary': {
            'es': 'Levanta la Catedral Nueva año a año, de la primera piedra de 1907 a hoy, entra en las naves y '
                  'compárala con el proyecto original, el de las torres de 97 metros.',
            'eu': 'Eraiki Katedral Berria urtez urte, 1907ko lehen harritik gaur arte, sartu habearteetan eta '
                  'alderatu jatorrizko proiektuarekin, 97 metroko dorreak zituenarekin.'},
        'points': {
            'es': ['La obra completa en una línea de tiempo', 'Interior, sección y medidas',
                   'El proyecto que no se construyó', 'Diez puntos de interés de hoy'],
            'eu': ['Obra osoa denbora-lerro batean', 'Barrualdea, ebakidura eta neurriak',
                   'Eraiki ez zen proiektua', 'Gaur egungo hamar interesgune']},
        'links': [
            ('/es/fichas/catedral-nueva', '/eu/fitxak/catedral-nueva', 'Ficha de la catedral', 'Katedralaren fitxa'),
            ('/es/historias/vg-catedral-nueva', '/eu/istorioak/vg-catedral-nueva',
             'La historia de la catedral', 'Katedralaren istorioa'),
            ('/es/documentos/la-catedral-de-dos-generaciones', '/eu/dokumentuak/la-catedral-de-dos-generaciones',
             'La catedral de dos generaciones', 'Bi belaunaldiren katedrala'),
        ],
        'scripts': ['model', 'city', 'app'],
        'vendor': ['/vendor/three-0.147.0/three.min.js', '/vendor/three-0.147.0/OrbitControls.js'],
        'html_class': '',
        'record': 'catedral-nueva',
    },
}
# El documental de la batalla lo publica `build_batalla.py`; aquí solo se enlaza.
BATTLE = {'es': '/es/batalla-de-vitoria-1813', 'eu': '/eu/gasteizko-gudua-1813'}
CITY_MODELS = [
    ('/3d', 'De aldea a ciudad', 'Herrixkatik hirira', 'Siglo IX–2025', 'IX. mendea–2025',
     'La colina y la ciudad entera en quince etapas, con las murallas, los ensanches y los barrios de hoy.',
     'Muinoa eta hiri osoa hamabost etapatan, harresiekin, zabalguneekin eta gaur egungo auzoekin.'),
    ('/3d?modo=pie&amp;era=2025', 'Recorre la ciudad a pie', 'Ibili hirian oinez', 'Casco Medieval', 'Alde Zaharra',
     'Pasea por el Casco Medieval a la altura de la calle.', 'Ibili Erdi Aroko Hirigunean, kalearen mailan.'),
]


def translate(text: str, words: dict[str, str], name: str, html: bool) -> str:
    """Sustituye textos completos, nunca fragmentos dentro de una frase."""
    for es, eu in sorted(words.items(), key=lambda kv: -len(kv[0])):
        if not eu.strip():
            raise ValueError(f'Traducción vacía en {name}: {es[:80]}')
        if html:
            pattern = re.compile(r'(?<=[>"])(\s*)' + re.escape(es) + r'(\s*)(?=[<"])')
            text, found = pattern.subn(lambda m: m[1] + eu + m[2], text)
        else:
            found = 0
            for quote in '\'"`':
                if quote + es + quote not in text:
                    continue
                if quote in eu or '\\' in eu or '\n' in eu:
                    raise ValueError(f'Traducción con comillas no válidas en {name}: {eu[:80]}')
                found += text.count(quote + es + quote)
                text = text.replace(quote + es + quote, quote + eu + quote)
        if not found:
            raise ValueError(f'Texto sin uso en el diccionario de {name}: {es[:80]}')
    return text


def links_html(key: str, lang: str) -> str:
    items = [f'<li><a href="{row[LANGS.index(lang)]}">{h(row[2 + LANGS.index(lang)])}</a></li>'
             for row in MODELS[key]['links']]
    label = 'Todos los modelos 3D' if lang == 'es' else '3D eredu guztiak'
    items.append(f'<li><a href="{ROUTES["modelos"][lang]}">{label}</a></li>')
    return '<ul class="seguir">' + ''.join(items) + '</ul>'


def fill(html: str, key: str, lang: str, base: str) -> str:
    other = 'eu' if lang == 'es' else 'es'
    label = 'Euskaraz irakurri' if lang == 'es' else 'Leer en castellano'
    values = {
        'recursos': base,
        'modelos': ROUTES['modelos'][lang],
        'marca': f'<a class="marca" href="{ROUTES["modelos"][lang]}"><img class="gt-logo claro" src="/logo.svg" width="189" height="35" alt="Gasteiztoria">'
                 f'<small class="gt-lugar">← {"Edificios en 3D" if lang == "es" else "Eraikinak 3Dn"}</small></a>',
        'idioma': f'<a class="idioma" lang="{other}" hreflang="{other}" href="{url(key, other)}" aria-label="{label}" '
                  f'title="{label}">{other.upper()}</a>',
        'enlaces': links_html(key, lang),
    }
    html = re.sub(r'\{\{(\w+)\}\}', lambda m: values[m[1]], html)
    if '{{' in html:
        raise ValueError('Hueco sin rellenar en ' + key)
    return html


def fingerprint() -> str:
    digest = hashlib.sha256(Path(__file__).read_bytes())
    for file in sorted(SOURCE.rglob('*')):
        if file.is_file() and file.suffix != '.py':
            digest.update(str(file.relative_to(SOURCE)).encode())
            digest.update(file.read_bytes())
    return digest.hexdigest()[:12]


def fallback(key: str, lang: str) -> str:
    """Contenido legible sin JavaScript o sin WebGL."""
    m = MODELS[key]
    note = ('Este navegador no ha podido abrir el modelo 3D. Prueba con otro navegador o activa la aceleración '
            'gráfica. Mientras tanto, puedes leer su historia.' if lang == 'es' else
            'Nabigatzaile honek ezin izan du 3D eredua ireki. Saiatu beste nabigatzaile batekin edo aktibatu '
            'azelerazio grafikoa. Bitartean, haren historia irakur dezakezu.')
    return f'<h1>{h(m["name"][lang])}</h1><p>{h(m["summary"][lang])}</p><p>{note}</p>{links_html(key, lang)}'


def page(key: str, lang: str, base: str) -> str:
    m = MODELS[key]
    words = json.loads((SOURCE / key / 'eu.json').read_text()) if lang == 'eu' else {}
    body = (SOURCE / key / 'pagina.html').read_text()
    if lang == 'eu':
        body = translate(body, words['pagina.html'], key + '/pagina.html', True)
    title = h(m['title'][lang]) + ' · Gasteiztoria'
    summary = h(m['summary'][lang])
    here = ORIGIN + url(key, lang)
    image = f'{ORIGIN}{POSTERS}{key}-og.jpg'
    scripts = [*m['vendor'], f'{base}{key}.{lang}.js']
    alternates = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{ORIGIN}{url(key, l)}">' for l in LANGS)
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': '3DModel', 'name': m['title'][lang], 'description': m['summary'][lang], 'url': here, 'inLanguage': lang,
         'image': image, 'about': {'@type': 'LandmarksOrHistoricalBuildings', 'name': m['name'][lang],
                                   'url': m.get('about_url') or ORIGIN + FICHA[lang] + m['record']}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Gasteiztoria', 'item': ORIGIN + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Edificios en 3D' if lang == 'es' else 'Eraikinak 3Dn',
             'item': ORIGIN + ROUTES['modelos'][lang]},
            {'@type': 'ListItem', 'position': 3, 'name': m['name'][lang], 'item': here}]}]}
    tags = ''.join(f'<script defer src="{src}"></script>' for src in scripts)
    root_class = ' class="' + m['html_class'] + '"' if m['html_class'] else ''
    spare = fallback(key, lang)
    return f'''<!doctype html>
<html lang="{lang}"{root_class} data-recursos="{base}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{summary}">
<link rel="canonical" href="{here}">
{alternates}
<meta property="og:title" content="{title}"><meta property="og:description" content="{summary}">
<meta property="og:url" content="{here}"><meta property="og:type" content="website"><meta property="og:locale" content="{'es_ES' if lang == 'es' else 'eu_ES'}">
<meta property="og:image" content="{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#122722">
<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icono-180.png"><link rel="icon" href="/favicon.svg">
<link rel="preload" href="/fonts/dm-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="{base}marco.css"><link rel="stylesheet" href="{base}{key}.css">
<script src="{base}marco.js"></script>{tags}{PLAYER if key in ('mendizorrotza', 'buesa-arena') else ''}{jsonld_tag(ld)}
</head><body class="modelo-{key}"{m.get("body", "")}>
<noscript><div class="reserva">{spare}</div></noscript>
<template id="reserva">{spare}</template>
{fill(body, key, lang, base).rstrip()}
</body></html>
'''


def script(key: str, lang: str) -> str:
    words = json.loads((SOURCE / key / 'eu.json').read_text()) if lang == 'eu' else {}
    parts = []
    for name in MODELS[key]['scripts']:
        code = (SOURCE / key / 'js' / f'{name}.js').read_text().rstrip()
        table = words.get(f'{name}.js')
        if table:
            code = translate(code, table, f'{key}/{name}.js', False)
        parts.append(code)
    known = {'pagina.html', *(f'{n}.js' for n in MODELS[key]['scripts'])}
    if set(words) - known:
        raise ValueError('Archivos desconocidos en el diccionario: ' + ', '.join(sorted(set(words) - known)))
    return '\n;\n'.join(parts) + '\n'


def hub(lang: str, base: str) -> str:
    def t(es, eu): return es if lang == 'es' else eu
    title = t('Edificios en 3D', 'Eraikinak 3Dn')
    intro = t('Edificios de Vitoria-Gasteiz reconstruidos en 3D a partir de planos, medidas y fotografías. Cada '
              'modelo explica qué está documentado y qué es una interpretación.',
              'Gasteizko eraikinak 3Dn berreraikita, plano, neurri eta argazkietatik abiatuta. Eredu bakoitzak '
              'azaltzen du zer dagoen dokumentatuta eta zer den interpretazioa.')
    points = t(('Diez capítulos con texto en castellano y euskera', '140.000 figuras colocadas brigada a brigada', 'Pausa el relato y recorre el campo a cualquier hora'),
               ('Hamar kapitulu, testua gaztelaniaz eta euskaraz', '140.000 irudi, brigadaz brigada kokatuta', 'Gelditu kontakizuna eta ibili zelaian edozein ordutan'))
    cards = [f'<article class="modelo"><a class="modelo-imagen" href="{BATTLE[lang]}" tabindex="-1" aria-hidden="true">'
             f'<img src="{POSTERS}batalla.webp" srcset="{POSTERS}batalla-640.webp 640w, {POSTERS}batalla.webp 1280w" '
             f'sizes="(max-width:760px) 100vw, 560px" width="1280" height="800" alt=""></a>'
             f'<div><p class="era">{t("21 de junio de 1813", "1813ko ekainaren 21a")}</p>'
             f'<h2><a href="{BATTLE[lang]}">{t("La batalla de Vitoria", "Gasteizko gudua")}</a></h2>'
             f'<p>{t("Un documental en 3D sobre la llanada: los dos ejércitos, hora a hora, hasta la huida de José Bonaparte.", "3Dko dokumentala lautadan: bi armadak, orduz ordu, Jose Bonaparteren ihesaldira arte.")}</p>'
             f'<ul>{"".join(f"<li>{h(p)}</li>" for p in points)}</ul>'
             f'<a class="atlas-btn" href="{BATTLE[lang]}">{t("Ver el documental", "Ikusi dokumentala")} →</a></div></article>']
    for n, (key, m) in enumerate(MODELS.items()):
        points = ''.join(f'<li>{h(p)}</li>' for p in m['points'][lang])
        lazy = ' loading="lazy"'
        cards.append(
            f'<article class="modelo"><a class="modelo-imagen" href="{url(key, lang)}" tabindex="-1" aria-hidden="true">'
            f'<img src="{POSTERS}{key}.webp" srcset="{POSTERS}{key}-640.webp 640w, {POSTERS}{key}.webp 1280w" '
            f'sizes="(max-width:760px) 100vw, 560px" width="1280" height="800" alt=""{lazy}></a>'
            f'<div><p class="era">{m["years"]}</p><h2><a href="{url(key, lang)}">{h(m["name"][lang])}</a></h2>'
            f'<p>{h(m["summary"][lang])}</p><ul>{points}</ul>'
            f'<a class="atlas-btn" href="{url(key, lang)}">{t("Abrir el modelo", "Ireki eredua")} →</a></div></article>')
    city = ''.join(
        f'<li><a href="{path}{'&amp;' if '?' in path else '?'}lang={lang}"><small>{h(t(es_y, eu_y))}</small><strong>{h(t(es, eu))}</strong>'
        f'<span>{h(t(es_d, eu_d))}</span></a></li>' for path, es, eu, es_y, eu_y, es_d, eu_d in CITY_MODELS)
    body = (f'<div class="modelos"><h1>{title}</h1><p class="intro">{h(intro)}</p>{"".join(cards)}'
            f'<h2>{t("La ciudad entera", "Hiri osoa")}</h2><ul class="modelos-ciudad">{city}</ul></div>')
    ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': title, 'description': intro,
          'inLanguage': lang, 'url': ORIGIN + ROUTES['modelos'][lang],
          'hasPart': [{'@type': '3DModel', 'name': m['title'][lang], 'url': ORIGIN + url(key, lang)}
                      for key, m in MODELS.items()]}
    html = frame(lang, '', title, intro, body, f'{POSTERS.lstrip("/")}casco-og.jpg', family='modelos', ld_json=ld)
    return themed(html.replace('</head>', f'<link rel="stylesheet" href="{base}indice.css">\n</head>', 1))


def extend_sitemap(out: Path) -> int:
    file = out / 'sitemap.xml'
    if not file.is_file():
        return 0
    ns, xhtml = 'http://www.sitemaps.org/schemas/sitemap/0.9', 'http://www.w3.org/1999/xhtml'
    ET.register_namespace('', ns)
    ET.register_namespace('xhtml', xhtml)
    tree = ET.parse(file)
    root = tree.getroot()
    known = {el.text for el in root.findall(f'{{{ns}}}url/{{{ns}}}loc')}
    pairs = [ROUTES['modelos'], *({l: url(key, l) for l in LANGS} for key in MODELS)]
    added = 0
    for pair in pairs:
        for lang in LANGS:
            if ORIGIN + pair[lang] in known:
                continue
            node = ET.SubElement(root, f'{{{ns}}}url')
            ET.SubElement(node, f'{{{ns}}}loc').text = ORIGIN + pair[lang]
            for code in LANGS:
                ET.SubElement(node, f'{{{xhtml}}}link', rel='alternate', hreflang=code, href=ORIGIN + pair[code])
            added += 1
    tree.write(file, encoding='utf-8', xml_declaration=True)
    return added


def publish(out: Path) -> str:
    base = f'/3d-assets/modelos-{fingerprint()}/'
    assets = out / base.strip('/')
    assets.mkdir(parents=True, exist_ok=True)
    for name in ('marco.css', 'marco.js', 'indice.css'):
        shutil.copyfile(SOURCE / name, assets / name)
    for key in MODELS:
        shutil.copyfile(SOURCE / key / 'estilo.css', assets / f'{key}.css')
        for folder in MEDIA:
            if (SOURCE / key / folder).is_dir():
                shutil.copytree(SOURCE / key / folder, assets / folder, dirs_exist_ok=True)
        for lang in LANGS:
            (assets / f'{key}.{lang}.js').write_text(script(key, lang))
            file = out / (url(key, lang).lstrip('/') + '.html')
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(page(key, lang, base))
    for lang in LANGS:
        (out / (ROUTES['modelos'][lang].lstrip('/') + '.html')).write_text(hub(lang, base))
    added = extend_sitemap(out)
    print(f'Modelos 3D: {len(MODELS)} edificios ES/EU en {base} (+{added} URL en el sitemap)')
    return base


if __name__ == '__main__':
    publish(Path(sys.argv[1] if len(sys.argv) > 1 else 'site-output'))

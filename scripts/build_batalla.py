"""Publica «La batalla de Vitoria», el documental en 3D: una página por idioma, un solo motor y sus datos."""
import hashlib
from html import escape as h
import json
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

from build_modelos import BATTLE as URL
from build_records import ORIGIN, ROUTES, jsonld_tag

ROOT = Path(__file__).resolve().parents[1]
LANGS = ('es', 'eu')
SOURCE = ROOT / 'batalla3d'
MODULES = ROOT / 'laboratorio3d' / 'node_modules'
TITLE = {'es': 'La batalla de Vitoria en 3D, 21 de junio de 1813', 'eu': 'Gasteizko gudua 3Dn, 1813ko ekainaren 21a'}
SUMMARY = {
    'es': 'Documental en 3D sobre el terreno real: los dos ejércitos, hora a hora, desde los montes de La Puebla hasta la huida de José Bonaparte.',
    'eu': '3Dko dokumentala benetako lurraldean: bi armadak, orduz ordu, Argantzungo mendietatik Jose Bonaparteren ihesaldira arte.',
}
POSTER = '/modelos-3d/batalla'


def split(text: str, lang: str) -> str:
    """{{castellano|euskera}}: un solo archivo guarda los dos idiomas."""
    return re.sub(r'\{\{([^{}|]+)\|([^{}|]+)\}\}', lambda m: m[1 + LANGS.index(lang)], text)


def transcript(script: dict, lang: str) -> str:
    parts = []
    for chapter in script['capitulos']:
        parts.append(f'<h2>{h(chapter["nombre"][lang])}</h2>')
        parts += [f'<p>{h(shot[lang])}</p>' for shot in chapter['planos']]
    return ''.join(parts)


def check(script: dict) -> None:
    ids = set()
    for chapter in script['capitulos']:
        for shot in chapter['planos']:
            if shot['id'] in ids:
                raise ValueError('Plano repetido: ' + shot['id'])
            ids.add(shot['id'])
            if not all(shot[lang].strip() for lang in LANGS) or len(shot['camara']) != 2 or shot['hora'][0] > shot['hora'][1]:
                raise ValueError('Revisar el plano ' + shot['id'])
    for file in (SOURCE / 'audio').glob('*/*.mp3'):
        if file.stem not in ids or file.parent.name not in LANGS:
            raise ValueError(f'Locución sin plano: {file.relative_to(SOURCE)}')


def voces(script: dict) -> dict:
    """Solo metadatos de montaje. El navegador obtiene la voz al reproducir el documental."""
    catalog = json.loads((SOURCE / 'locucion-es.json').read_text(encoding='utf-8'))
    shots = {p['id']: p for c in script['capitulos'] for p in c['planos']}
    if set(catalog) != set(shots):
        raise ValueError('La locución debe cubrir todos los planos')
    for key, clip in catalog.items():
        if not re.fullmatch(re.escape(key) + r'-[0-9a-f]{12}\.mp3', clip['archivo']):
            raise ValueError('Archivo de voz incorrecto en ' + key)
        if not 0 < clip['entrada'] < clip['entrada'] + clip['segundos'] < clip['plano']:
            raise ValueError('Voz fuera de plano en ' + key)
        words = shots[key]['es'].split()
        previous = -1
        for start, count in clip['frases']:
            if not previous < start < clip['segundos'] or not 0 < count <= len(words):
                raise ValueError('Corte de voz incorrecto en ' + key)
            words = words[count:]
            previous = start
        if words or clip['frases'][0][0] != 0:
            raise ValueError('Faltan subtítulos en ' + key)
    audio = {lang: {f.stem: seconds(f) for f in sorted((SOURCE / 'audio' / lang).glob('*.mp3'))} for lang in LANGS}
    audio['es'].update(catalog)
    return audio


def seconds(file: Path) -> float:
    """Duración de un MP3 (MPEG-1 o 2, capa III), sumando sus tramas: Vercel no trae ffprobe."""
    data, at, total = file.read_bytes(), 0, 0.0
    if data[:3] == b'ID3':
        at = 10 + (data[6] << 21 | data[7] << 14 | data[8] << 7 | data[9])
    rates = {3: (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320), 2: (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160)}
    while at + 4 <= len(data):
        version = data[at + 1] >> 3 & 3
        if data[at] != 255 or data[at + 1] & 0xe6 != 0xe2 or version == 1 or data[at + 2] >> 4 in (0, 15) or data[at + 2] >> 2 & 3 == 3:
            at += 1
            continue
        rate = (44100, 48000, 32000)[data[at + 2] >> 2 & 3] >> {3: 0, 2: 1, 0: 2}[version]
        samples = 1152 if version == 3 else 576
        total += samples / rate
        at += samples // 8 * rates[3 if version == 3 else 2][data[at + 2] >> 4] * 1000 // rate + (data[at + 2] >> 1 & 1)
    if total < .5:
        raise ValueError(f'MP3 ilegible: {file}')
    return round(total, 2)


def page(lang: str, base: str, script: dict, audio: dict) -> str:
    other = 'eu' if lang == 'es' else 'es'
    label = 'Euskaraz ikusi' if lang == 'es' else 'Ver en castellano'
    body = (SOURCE / 'pagina.html').read_text().replace('{{fuentes}}', (SOURCE / 'fuentes.html').read_text().strip())
    body = split(body, lang)
    values = {
        'recursos': base, 'guion': transcript(script, lang),
        'marca': f'<a class="marca" href="{ROUTES["modelos"][lang]}"><img class="gt-logo claro" src="/logo.svg" width="189" height="35" alt="Gasteiztoria">'
                 f'<small class="gt-lugar">← {"Modelos en 3D" if lang == "es" else "3D ereduak"}</small></a>',
        'idioma': f'<a class="idioma" lang="{other}" hreflang="{other}" href="{URL[other]}" aria-label="{label}" title="{label}">{other.upper()}</a>',
    }
    body = re.sub(r'\{\{(\w+)\}\}', lambda m: values[m[1]], body)
    title, summary, here = h(TITLE[lang]) + ' · Gasteiztoria', h(SUMMARY[lang]), ORIGIN + URL[lang]
    note = ('Este navegador no ha podido abrir la escena en 3D. Prueba con otro navegador o activa la aceleración gráfica. Este es el relato completo.'
            if lang == 'es' else
            'Nabigatzaile honek ezin izan du 3Dko eszena ireki. Saiatu beste nabigatzaile batekin edo aktibatu azelerazio grafikoa. Hau da kontakizun osoa.')
    spare = f'<nav>{values["marca"]} {values["idioma"]}</nav><h1>{h(script["titulo"][lang])}</h1><p>{note}</p>{transcript(script, lang)}'
    alternates = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{ORIGIN}{URL[l]}">' for l in LANGS)
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': ['LearningResource', '3DModel'], 'name': TITLE[lang], 'description': SUMMARY[lang], 'url': here, 'inLanguage': lang,
         'image': f'{ORIGIN}{POSTER}-og.jpg',
         'about': {'@type': 'Event', 'name': script['titulo'][lang], 'startDate': '1813-06-21', 'endDate': '1813-06-21',
                   'location': {'@type': 'Place', 'name': 'Vitoria-Gasteiz'}}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Gasteiztoria', 'item': ORIGIN + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': script['titulo'][lang], 'item': here}]}]}
    return f'''<!doctype html>
<html lang="{lang}" data-recursos="{base}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{summary}">
<link rel="canonical" href="{here}">
{alternates}
<meta property="og:title" content="{title}"><meta property="og:description" content="{summary}">
<meta property="og:url" content="{here}"><meta property="og:type" content="website"><meta property="og:locale" content="{'es_ES' if lang == 'es' else 'eu_ES'}">
<meta property="og:image" content="{ORIGIN}{POSTER}-og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#141c1d">
<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icono-180.png"><link rel="icon" href="/favicon.svg">
<link rel="preload" href="/fonts/newsreader-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{base}datos/actos/portada.webp" as="image" fetchpriority="high">
<link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="{base}marco.css"><link rel="stylesheet" href="{base}batalla.css">
<script src="{base}marco.js"></script><script type="module" src="{base}batalla.js"></script>
<script type="application/json" id="audios">{json.dumps(audio)}</script>{jsonld_tag(ld)}
</head><body data-modo="portada">
<noscript><div class="reserva">{spare}</div></noscript>
<template id="reserva">{spare}</template>
{body.rstrip()}
</body></html>
'''


def extend_sitemap(out: Path) -> None:
    file = out / 'sitemap.xml'
    if not file.is_file():
        return
    ns, xhtml = 'http://www.sitemaps.org/schemas/sitemap/0.9', 'http://www.w3.org/1999/xhtml'
    ET.register_namespace('', ns)
    ET.register_namespace('xhtml', xhtml)
    tree = ET.parse(file)
    known = {el.text for el in tree.getroot().findall(f'{{{ns}}}url/{{{ns}}}loc')}
    for lang in LANGS:
        if ORIGIN + URL[lang] in known:
            continue
        node = ET.SubElement(tree.getroot(), f'{{{ns}}}url')
        ET.SubElement(node, f'{{{ns}}}loc').text = ORIGIN + URL[lang]
        for code in LANGS:
            ET.SubElement(node, f'{{{xhtml}}}link', rel='alternate', hreflang=code, href=ORIGIN + URL[code])
    tree.write(file, encoding='utf-8', xml_declaration=True)


def publish(out: Path) -> str:
    script = json.loads((SOURCE / 'guion.json').read_text())
    check(script)
    code = subprocess.run(
        [MODULES / '.bin/esbuild', SOURCE / 'web/app.mjs', '--bundle', '--minify', '--format=esm', '--target=es2022', '--log-level=error',
         f'--alias:three={MODULES}/three', f'--alias:suncalc={MODULES}/suncalc'], check=True, capture_output=True).stdout
    files = {'batalla.js': code, 'batalla.css': (SOURCE / 'estilo.css').read_bytes()}
    for name in ('marco.css', 'marco.js'):
        files[name] = (ROOT / 'modelos3d' / name).read_bytes()
    for folder in ('datos', 'audio'):
        for file in sorted((SOURCE / folder).rglob('*')):
            if file.is_file() and file.suffix != '.md':
                files[file.relative_to(SOURCE).as_posix()] = file.read_bytes()
    digest = hashlib.sha256()
    for name, data in sorted(files.items()):
        digest.update(name.encode() + hashlib.sha256(data).digest())
    base = f'/3d-assets/batalla-{digest.hexdigest()[:12]}/'
    for name, data in files.items():
        dest = out / base.strip('/') / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    audio = voces(script)
    for lang in LANGS:
        file = out / (URL[lang].lstrip('/') + '.html')
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(page(lang, base, script, audio))
    extend_sitemap(out)
    shots = sum(len(c['planos']) for c in script['capitulos'])
    print(f'Batalla de Vitoria: {shots} planos ES/EU en {base}, {len(code) // 1024} KB de motor, {sum(map(len, files.values())) >> 20} MB')
    return base


if __name__ == '__main__':
    publish(Path(sys.argv[1] if len(sys.argv) > 1 else 'site-output'))

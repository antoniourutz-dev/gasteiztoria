"""Build the three Oleada 10 guides from a checked-in, publication-ready edition.

No editorial file is a valid pre-pilot build. If the file exists, it must
contain exactly the three approved IDs. This module never reads Drive or drafts.
"""
from html import escape as esc
import json
from math import isfinite, log, pi, tan
from pathlib import Path, PurePosixPath
import re
from urllib.parse import urlsplit


PILOT_IDS = frozenset(('catedral-vieja', 'casa-cordon', 'montehermoso'))
EDITION = Path(__file__).resolve().parents[1] / 'editorial' / 'monument-guides.json'
LANGS = ('es', 'eu')
SECTIONS = {
    'origen': ('Origen y nombre', 'Jatorria eta izena'),
    'cronologia': ('Cronología', 'Kronologia'),
    'construccion': ('Construcción y cambios', 'Eraikuntza eta aldaketak'),
    'usos': ('Usos y vida cotidiana', 'Erabilerak eta eguneroko bizitza'),
    'mirar': ('Tres detalles para mirar hoy', 'Gaur begiratzeko hiru xehetasun'),
    'pruebas': ('Historias y pruebas', 'Istorioak eta frogak'),
}
KINDS = {
    'documented': ('Hecho documentado', 'Dokumentatutako gertakaria'),
    'memory-press': ('Memoria y prensa', 'Oroimena eta prentsa'),
    'legend': ('Leyenda', 'Kondaira'),
}
CERTAINTY = {
    'exact': ('Fecha documentada', 'Dokumentatutako data'),
    'approximate': ('Fecha aproximada', 'Gutxi gorabeherako data'),
    'disputed': ('Datación discutida', 'Eztabaidatutako data'),
    'unknown': ('Fecha desconocida', 'Data ezezaguna'),
}
LICENSES = {
    'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
    'CC BY-NC 4.0': 'https://creativecommons.org/licenses/by-nc/4.0/',
    'CC BY-NC-SA 4.0': 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    'Public Domain Mark 1.0': 'https://creativecommons.org/publicdomain/mark/1.0/',
}
SLUG = re.compile('[a-z0-9]+(?:-[a-z0-9]+)*')
ASSET = re.compile(r'(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\.(?:webp|jpg|jpeg|png)')
LOCAL_PAGE = re.compile(r'/(?:[a-z0-9]+(?:-[a-z0-9]+)*/)*[a-z0-9]+(?:-[a-z0-9]+)*(?:#[a-z0-9-]+)?')
MAX_MERCATOR_LAT = 85.05112878


def fail(where, message):
    raise ValueError(f'Guías Oleada 10 [{where}]: {message}')


def object_keys(value, required, optional, where):
    if not isinstance(value, dict) or set(value) - set(required) - set(optional) or set(required) - set(value):
        fail(where, 'campos incompletos o desconocidos')


def nonempty(value, where):
    if not isinstance(value, str) or not value.strip():
        fail(where, 'falta texto')


def bilingual(value, where, paragraphs=False):
    object_keys(value, LANGS, (), where)
    for lang in LANGS:
        item = value[lang]
        if paragraphs:
            if not isinstance(item, list) or not item:
                fail(f'{where}.{lang}', 'se requiere una lista de párrafos')
            for para in item:
                nonempty(para, f'{where}.{lang}')
        else:
            nonempty(item, f'{where}.{lang}')


def public_url(value, where):
    nonempty(value, where)
    parsed = urlsplit(value)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or any(c.isspace() for c in value):
        fail(where, 'se requiere URL pública HTTPS sin credenciales')


def refs_exist(refs, sources, where):
    if not isinstance(refs, list) or not refs or not all(isinstance(s, str) and s in sources for s in refs):
        fail(where, 'referencia de fuente ausente o desconocida')
    if len(set(refs)) != len(refs):
        fail(where, 'referencias repetidas')


def check_date(date, sources, where):
    if not isinstance(date, dict) or not isinstance(date.get('certainty'), str) or date['certainty'] not in CERTAINTY:
        fail(where, 'certeza de fecha no reconocida')
    if date['certainty'] == 'disputed':
        object_keys(date, ('certainty', 'variants'), (), where)
        variants = date['variants']
        if not isinstance(variants, list) or len(variants) < 2:
            fail(where, 'las fechas discutidas requieren al menos dos versiones con fuente')
        for v in variants:
            object_keys(v, ('label', 'refs'), (), where)
            bilingual(v['label'], where)
            refs_exist(v['refs'], sources, where)
        if any(len({v['label'][lang].strip().casefold() for v in variants}) != len(variants) for lang in LANGS):
            fail(where, 'versiones iguales o repetidas')
        if len({sources[key]['url'] for v in variants for key in v['refs']}) < 2:
            fail(where, 'deben citarse al menos dos fuentes distintas')
    elif date['certainty'] == 'unknown':
        object_keys(date, ('certainty',), ('label',), where)
        if 'label' in date:
            bilingual(date['label'], where)
    else:
        object_keys(date, ('certainty', 'label'), (), where)
        bilingual(date['label'], where)


def point(value, sources, where):
    object_keys(value, ('lat', 'lon', 'refs'), (), where)
    for key, bound in (('lat', MAX_MERCATOR_LAT), ('lon', 180)):
        num = value[key]
        if type(num) not in (int, float) or not isfinite(num) or abs(num) > bound:
            fail(where, 'coordenada WGS84 no válida')
    refs_exist(value['refs'], sources, where)


def image_entry(image, out, where):
    object_keys(image, ('path', 'source', 'credit', 'ref', 'license', 'alt', 'caption'), ('changes',), where)
    path = image['path']
    if (not isinstance(path, str) or not ASSET.fullmatch(path) or '..' in PurePosixPath(path).parts
        or not (out / path).is_file() or not (out / path).resolve().is_relative_to(out.resolve())):
        fail(where, 'la imagen debe ser un recurso local existente del sitio público')
    public_url(image['source'], where)
    for key in ('credit', 'ref', 'license'):
        nonempty(image[key], f'{where}.{key}')
    if image['license'] not in LICENSES:
        fail(where, 'licencia de imagen no admitida')
    for key in ('alt', 'caption'):
        bilingual(image[key], f'{where}.{key}')
    if 'changes' in image:
        bilingual(image['changes'], f'{where}.changes')


def validate_guide(guide, slug, record_ids, out):
    if slug not in PILOT_IDS or slug not in record_ids:
        fail(slug, 'ID fuera del piloto o sin ficha pública')
    object_keys(guide, ('summary', 'summaryRefs', 'sources', 'sections', 'pin'), ('image', 'access', 'viewpoint', 'related'), slug)
    bilingual(guide['summary'], slug + '.summary')
    sources = guide['sources']
    if not isinstance(sources, dict) or not sources:
        fail(slug, 'faltan fuentes con procedencia')
    for key, source in sources.items():
        where = f'{slug}.sources.{key}'
        if not SLUG.fullmatch(key):
            fail(where, 'ID de fuente no válido')
        object_keys(source, ('url', 'label', 'locator'), (), where)
        public_url(source['url'], where)
        bilingual(source['label'], where)
        bilingual(source['locator'], where)
    refs_exist(guide['summaryRefs'], sources, slug + '.summaryRefs')
    object_keys(guide['sections'], SECTIONS, (), slug + '.sections')
    used = {'resumen', 'content', 'navigation', 'guia-indice', 'guia-fuentes', *SECTIONS}
    for section, blocks in guide['sections'].items():
        where = f'{slug}.sections.{section}'
        if not isinstance(blocks, list) or not blocks or (section == 'mirar' and len(blocks) != 3):
            fail(where, 'secciones vacías o lista de observación distinta de tres detalles')
        for block in blocks:
            object_keys(block, ('id', 'kind', 'title', 'text', 'refs'), ('date',), where)
            bid = block['id']
            if not isinstance(bid, str) or not SLUG.fullmatch(bid) or bid in used or bid.startswith('fuente-'):
                fail(where, 'ID de bloque repetido o reservado')
            used.add(bid)
            if not isinstance(block['kind'], str) or block['kind'] not in KINDS:
                fail(f'{where}.{bid}', 'tipo de rigor no reconocido')
            bilingual(block['title'], where)
            bilingual(block['text'], where, paragraphs=True)
            refs_exist(block['refs'], sources, where)
            if 'date' in block:
                check_date(block['date'], sources, f'{where}.{bid}.date')
    point(guide['pin'], sources, slug + '.pin')
    for key in ('access', 'viewpoint'):
        if key in guide:
            point(guide[key], sources, slug + '.' + key)
    if 'image' in guide:
        image_entry(guide['image'], out, slug + '.image')
    links = guide.get('related', [])
    if not isinstance(links, list):
        fail(slug, 'related debe ser una lista')
    for link in links:
        object_keys(link, ('label', 'path'), (), slug + '.related')
        bilingual(link['label'], slug + '.related.label')
        bilingual(link['path'], slug + '.related.path')
        for lang, path in link['path'].items():
            if not LOCAL_PAGE.fullmatch(path):
                fail(slug, f'destino local no válido: {path}')
            page = path.split('#', 1)[0].lstrip('/')
            record_prefix = 'es/fichas/' if lang == 'es' else 'eu/fitxak/'
            if page.startswith(record_prefix) and page[len(record_prefix):] in record_ids:
                continue
            if not (out / (page + '.html')).is_file():
                fail(slug, f'destino no generado: {path}')


def unique_pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            fail(key, 'clave JSON duplicada')
        result[key] = value
    return result


def load_guides(out, ids, path=EDITION):
    if not path.is_file():
        return {}
    guides = json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique_pairs)
    object_keys(guides, PILOT_IDS, (), str(path.name))
    for slug, guide in guides.items():
        validate_guide(guide, slug, set(ids), out)
    return guides


def atlas_anchor(pin, atlas_html, where):
    """Project WGS84 to the exact normalized image bounds used by atlas-02."""
    bounds = re.search(r'\bconst b3857=\[(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\];', atlas_html)
    if not bounds:
        fail(where, 'no se encontraron los límites EPSG:3857 del Atlas')
    xmin, ymin, xmax, ymax = map(float, bounds.groups())
    x = 6378137 * pin['lon'] * pi / 180
    y = 6378137 * log(tan(pi / 4 + pin['lat'] * pi / 360))
    u, v = (x - xmin) / (xmax - xmin), (ymax - y) / (ymax - ymin)
    if not (0 <= u <= 1 and 0 <= v <= 1):
        fail(where, 'pin fuera de la cobertura del Atlas')
    return [round(u, 8), round(v, 8)]


def apply_atlas_guides(out, atlas, guides):
    """Only update the generated, already public atlas for the edition's IDs."""
    if not guides:
        return
    atlas_html = (out / 'atlas-02.html').read_text(encoding='utf-8')
    for phase in atlas['phases']:
        for row in phase['features']:
            slug = row['id']
            if slug not in guides:
                continue
            guide = guides[slug]
            row['history'] = {lang: [guide['summary'][lang]] for lang in LANGS}
            row['desc'] = guide['summary']
            row['anchor'] = atlas_anchor(guide['pin'], atlas_html, slug)
    (out / 'city/history-layers.json').write_text(json.dumps(atlas, ensure_ascii=False), encoding='utf-8')


def render_summary(lang, guide):
    title = 'En 30 segundos' if lang == 'es' else '30 segundoan'
    return (
        f'<section aria-labelledby="resumen"><h2 id="resumen">{title}</h2>'
        f'<p>{esc(guide["summary"][lang])}</p>{source_refs(lang, guide["summaryRefs"], guide["sources"])}</section>'
    )


def source_refs(lang, refs, sources):
    label = 'Fuentes' if lang == 'es' else 'Iturriak'
    links = ', '.join(f'<a href="#fuente-{ref}">{esc(sources[ref]["label"][lang])}</a>' for ref in refs)
    return f'<p class="note">{label}: {links}</p>'


def render_date(lang, date, sources):
    label = CERTAINTY[date['certainty']][lang == 'eu']
    if date['certainty'] == 'disputed':
        items = ''.join(
            f'<li>{esc(v["label"][lang])}{source_refs(lang, v["refs"], sources)}</li>'
            for v in date['variants']
        )
        return f'<p><strong>{label}</strong></p><ul>{items}</ul>'
    text = esc(date['label'][lang]) if 'label' in date else ''
    return f'<p class="note"><strong>{label}</strong>{": " + text if text else ""}</p>'


def render_image(lang, image):
    if not image:
        return '', ''
    note = ' · ' + esc(image['changes'][lang]) if 'changes' in image else ''
    url = LICENSES[image['license']]
    return (
        f'<figure><img src="/{esc(image["path"])}" alt="{esc(image["alt"][lang])}">'
        f'<figcaption>{esc(image["caption"][lang])} · {esc(image["credit"])} · '
        f'<a href="{esc(image["source"])}">{esc(image["ref"])}</a> · '
        f'<a rel="license" href="{url}">{esc(image["license"])}</a>{note}</figcaption></figure>',
        image['path'],
    )


def render_sections(lang, guide):
    eu = lang == 'eu'
    sources = guide['sources']
    title = 'Gidaren atalak' if eu else 'En esta guía'
    toc = ''.join(f'<li><a href="#{sid}">{name[eu]}</a></li>' for sid, name in SECTIONS.items())
    parts = [f'<nav aria-labelledby="guia-indice"><p id="guia-indice"><strong>{title}</strong></p><ul>{toc}</ul></nav>']
    for sid, heading in SECTIONS.items():
        parts.append(f'<section aria-labelledby="{sid}"><h2 id="{sid}">{heading[eu]}</h2>')
        for block in guide['sections'][sid]:
            bid = block['id']
            kind = KINDS[block['kind']][eu]
            badge = f'<p class="note"><strong>{kind}</strong></p>'
            date = render_date(lang, block['date'], sources) if 'date' in block else ''
            txt = ''.join(f'<p>{esc(p)}</p>' for p in block['text'][lang])
            refs = source_refs(lang, block['refs'], sources)
            parts.append(
                f'<section aria-labelledby="{bid}"><h3 id="{bid}">{esc(block["title"][lang])}</h3>'
                f'{badge}{date}{txt}{refs}</section>'
            )
        parts.append('</section>')
    related = guide.get('related', [])
    if related:
        heading = 'Irakurgai lotuak' if eu else 'Lecturas relacionadas'
        links = ''.join(f'<li><a href="{esc(r["path"][lang])}">{esc(r["label"][lang])}</a></li>' for r in related)
        parts.append(f'<h2>{heading}</h2><ul>{links}</ul>')
    location = (
        ('pin', 'Punto del edificio', 'Eraikinaren kokalekua'),
        ('access', 'Acceso de visita', 'Bisitarien sarbidea'),
        ('viewpoint', 'Punto de observación', 'Behaketa-puntua'),
    )
    for key, es, eu_label in location:
        if key in guide:
            entry = guide[key]
            lat, lon = entry['lat'], entry['lon']
            label = eu_label if eu else es
            parts.append(f'<div class="note"><strong>{label}:</strong> {lat:.6f}, {lon:.6f}'
                         + source_refs(lang, entry['refs'], sources) + '</div>')
    label = 'Gidaren iturriak' if eu else 'Fuentes de la guía'
    bibliography = ''.join(
        f'<li id="fuente-{key}"><a href="{esc(s["url"])}">{esc(s["label"][lang])}</a> · {esc(s["locator"][lang])}</li>'
        for key, s in sources.items()
    )
    parts.append(f'<h2 id="guia-fuentes">{label}</h2><ul>{bibliography}</ul>')
    return '\n'.join(parts)

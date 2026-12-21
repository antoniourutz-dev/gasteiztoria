"""Serie «Documentos que hicieron la ciudad»: relatos documentales ES/EU.

Genera el índice cronológico y una página por relato desde
editorial/relatos-documentales.json, con el mismo marco que el resto de
colecciones, y enlaza la serie desde «Vitoria en 10 minutos».
Orden de David 2026-12-20: directo a producción.
"""
import json
from html import escape as h
from pathlib import Path
import xml.etree.ElementTree as ET

from build_records import ORIGIN, ROUTES, frame

DATA = Path(__file__).resolve().parents[1] / 'editorial' / 'relatos-documentales.json'
ROUTES['documentos'] = {'es': '/es/documentos', 'eu': '/eu/dokumentuak'}
GUIDES = {'es': '/es/fichas/', 'eu': '/eu/fitxak/'}
VISIT = {'es': ('es/vitoria-en-10-minutos', 'Documentos que hicieron la ciudad',
                'Veinte documentos que cambiaron la ciudad, contados como historias.'),
         'eu': ('eu/gasteiz-10-minutuan', 'Hiriak egin zituzten dokumentuak',
                'Hiria aldatu zuten hogei dokumentu, istorio gisa kontatuta.')}


def load():
    data = json.loads(DATA.read_text())
    items = data['items']
    if len(items) != 20 or len({i['slug'] for i in items}) != 20:
        raise ValueError('Serie documental incompleta')
    for item in items:
        for lang in ('es', 'eu'):
            if not item['title'][lang].strip() or not item['paragraphs'][lang]:
                raise ValueError('Relato sin texto ' + item['slug'])
    return data


def put(out, path, html):
    file = out / (path.lstrip('/') + '.html')
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(html)


def extend_sitemap(out, items):
    sitemap = out / 'sitemap.xml'
    if not sitemap.is_file():
        return 0
    ns = 'http://www.sitemaps.org/schemas/sitemap/0.9'
    xhtml = 'http://www.w3.org/1999/xhtml'
    ET.register_namespace('', ns)
    ET.register_namespace('xhtml', xhtml)
    tree = ET.parse(sitemap)
    root = tree.getroot()
    existing = {el.text for el in root.findall(f'{{{ns}}}url/{{{ns}}}loc') if el.text}
    pairs = [{l: ROUTES['documentos'][l] for l in ('es', 'eu')}]
    pairs.extend({l: ROUTES['documentos'][l] + '/' + i['slug'] for l in ('es', 'eu')} for i in items)
    added = 0
    for pair in pairs:
        for lang, path in pair.items():
            loc = ORIGIN + path
            if loc in existing:
                continue
            existing.add(loc)
            url = ET.SubElement(root, f'{{{ns}}}url')
            ET.SubElement(url, f'{{{ns}}}loc').text = loc
            for alt_lang, alt_path in pair.items():
                ET.SubElement(url, f'{{{xhtml}}}link', rel='alternate',
                              hreflang=alt_lang, href=ORIGIN + alt_path)
            added += 1
    for standalone in ('/atlas-02', '/3d'):
        if not (out / (standalone.lstrip('/') + '.html')).is_file():
            continue
        loc = ORIGIN + standalone
        if loc in existing:
            continue
        existing.add(loc)
        url = ET.SubElement(root, f'{{{ns}}}url')
        ET.SubElement(url, f'{{{ns}}}loc').text = loc
        added += 1
    tree.write(sitemap, encoding='utf-8', xml_declaration=True)
    manifest_path = out / 'origen-publicacion.json'
    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text())
        if isinstance(manifest.get('collectionPages'), dict):
            manifest['collectionPages']['sitemapURLs'] = len(existing)
            manifest['collectionPages']['documentosPages'] = 2 * (1 + len(items))
            manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    return added


def generate(out):
    data = load()
    items = data['items']
    for lang in ('es', 'eu'):
        title = data['series']['title'][lang]
        intro = data['series']['intro'][lang]
        rows = ''.join(
            f'<li><span class="era">{h(i["years"])}</span> '
            f'<a href="{ROUTES["documentos"][lang]}/{i["slug"]}">{h(i["title"][lang])}</a></li>'
            for i in items)
        body = (f'<h1>{h(title)}</h1><p>{h(intro)}</p>'
                f'<ol class="directory">{rows}</ol>'
                f'<p><a href="/3d?lang={lang}">{"Verlo en 3D: de aldea a ciudad" if lang == "es" else "Ikusi 3Dn: herrixkatik hirira"}</a></p>')
        index_ld = {'@context': 'https://schema.org', '@type': 'CollectionPage',
                    'name': title, 'url': ORIGIN + ROUTES['documentos'][lang],
                    'inLanguage': lang, 'description': intro}
        put(out, ROUTES['documentos'][lang],
            frame(lang, '', title, intro, body, family='documentos', ld_json=index_ld))
        for pos, item in enumerate(items):
            paras = ''.join(f'<p>{h(p)}</p>' for p in item['paragraphs'][lang])
            guides = ''
            if item['guides']:
                links = ' · '.join(
                    f'<a href="{GUIDES[lang]}{g["slug"]}">{h(g["name"][lang])}</a>'
                    for g in item['guides'])
                label = 'Delante del edificio' if lang == 'es' else 'Eraikinaren aurrean'
                guides = f'<p>{label}: {links}</p>'
            nav = []
            if pos:
                prev = items[pos - 1]
                nav.append(f'<a href="{ROUTES["documentos"][lang]}/{prev["slug"]}">'
                           f'← {h(prev["title"][lang])} ({h(prev["years"])})</a>')
            nav.append(f'<a href="{ROUTES["documentos"][lang]}">{h(title)}</a>')
            if pos + 1 < len(items):
                nxt = items[pos + 1]
                nav.append(f'<a href="{ROUTES["documentos"][lang]}/{nxt["slug"]}">'
                           f'{h(nxt["title"][lang])} ({h(nxt["years"])}) →</a>')
            body = (f'<p class="era">{h(item["years"])}</p>'
                    f'<h1>{h(item["title"][lang])}</h1>{paras}'
                    f'<p><small>{h(item["source"][lang])}</small></p>{guides}'
                    f'<nav aria-label="{h(title)}">{" · ".join(nav)}</nav>')
            summary = item['paragraphs'][lang][0]
            if len(summary) > 165:
                summary = summary[:162].rsplit(' ', 1)[0] + '…'
            item_url = ORIGIN + ROUTES['documentos'][lang] + '/' + item['slug']
            item_ld = {'@context': 'https://schema.org', '@graph': [
                {'@type': 'Article', 'headline': item['title'][lang], 'name': item['title'][lang],
                 'url': item_url, 'inLanguage': lang, 'description': summary,
                 'isPartOf': {'@type': 'CollectionPage', 'name': title,
                              'url': ORIGIN + ROUTES['documentos'][lang]}},
                {'@type': 'BreadcrumbList', 'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'Gasteiztoria', 'item': ORIGIN + '/'},
                    {'@type': 'ListItem', 'position': 2, 'name': title, 'item': ORIGIN + ROUTES['documentos'][lang]},
                    {'@type': 'ListItem', 'position': 3, 'name': item['title'][lang], 'item': item_url},
                ]}
            ]}
            put(out, ROUTES['documentos'][lang] + '/' + item['slug'],
                frame(lang, item['slug'], item['title'][lang], summary, body,
                      family='documentos', ld_json=item_ld))
        # Entrada desde «Vitoria en 10 minutos» / «Gasteiz 10 minutuan».
        rel, label, text = VISIT[lang]
        page = out / (rel + '.html')
        if page.is_file():
            html = page.read_text()
            if ROUTES['documentos'][lang] not in html:
                block = (f'<section><h2>{h(label)}</h2><p>{h(text)}</p>'
                         f'<p><a href="{ROUTES["documentos"][lang]}">{h(label)} →</a></p></section>')
                if html.count('</main>') != 1:
                    raise ValueError('Plantilla de visita sin </main> único')
                page.write_text(html.replace('</main>', block + '</main>'))
    added = extend_sitemap(out, items)
    print('Documentos que hicieron la ciudad:', len(items), 'relatos ES/EU', f'(+{added} sitemap URLs)')


if __name__ == '__main__':
    generate(Path('site-output'))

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

from build_records import ORIGIN, ROUTES, frame, model_button

DATA = Path(__file__).resolve().parents[1] / 'editorial' / 'relatos-documentales.json'
ROUTES['documentos'] = {'es': '/es/documentos', 'eu': '/eu/dokumentuak'}
GUIDES = {'es': '/es/fichas/', 'eu': '/eu/fitxak/'}
VISIT = {'es': ('es/vitoria-en-10-minutos', 'Documentos que hicieron la ciudad',
                'Veinte documentos que cambiaron la ciudad, contados como historias.'),
         'eu': ('eu/gasteiz-10-minutuan', 'Hiriak egin zituzten dokumentuak',
                'Hiria aldatu zuten hogei dokumentu, istorio gisa kontatuta.')}

DOC_3D_ERA = {
    'la-factura-que-nos-dio-nombre': ('1025', None),
    'el-dia-en-que-gasteiz-se-llamo-vitoria': ('1181', 'muralla'),
    'el-pergamino-muneca-rusa': ('1256', None),
    'las-nueve-aldeas-viejas': ('1256', None),
    'la-entrega-voluntaria': ('1431', None),
    'la-ciudad-que-se-apuntaba-a-si-misma': ('1431', None),
    'de-villa-a-ciudad': ('1431', 'catedral-vieja'),
    'el-machete-y-la-promesa': ('1431', 'san-miguel'),
    'el-pacto-que-guardo-una-colina': ('1431', 'juderia'),
    'cuando-armentia-perdio-su-corona': ('1600', 'catedral-vieja'),
    'el-papa-que-se-entero-en-vitoria': ('1600', None),
    'la-ciudad-se-da-un-reglamento': ('1600', None),
    'los-caballeritos-y-la-ilustracion': ('1600', None),
    'la-plaza-que-cosio-dos-ciudades': ('1812', 'plaza-nueva'),
    'el-mapa-del-enemigo-y-la-batalla': ('1812', 'virgen-blanca'),
    'la-ciudad-dibujada-y-desamortizada': ('1848', 'florida'),
    'el-ano-en-que-llego-el-tren-y-el-obispo': ('1888', 'estacion'),
    'la-ciudad-medida-al-metro': ('1888', 'dato'),
    'la-catedral-de-dos-generaciones': ('1932', 'catedral-nueva'),
    'alava-desde-el-aire': ('1956', None),
}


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
    for standalone in ('/atlas-02', '/3d', '/esquina'):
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
    total = len(items)
    for lang in ('es', 'eu'):
        title = data['series']['title'][lang]
        intro = data['series']['intro'][lang]
        rows = ''.join(
            f'<li><span class="era">{h(i["years"])}</span> '
            f'<a href="{ROUTES["documentos"][lang]}/{i["slug"]}">{h(i["title"][lang])}</a></li>'
            for i in items)
        body = (f'<h1>{h(title)}</h1><p>{h(intro)}</p>'
                f'<div class="gt-record-actions">'
                f'<a class="atlas-btn" href="/3d?lang={lang}">{"Verlo en 3D: de aldea a ciudad" if lang == "es" else "Ikusi 3Dn: herrixkatik hirira"} ↗︎</a>'
                f'<a class="gt-action-btn" href="/esquina?lang={lang}">{"La biografía de tu esquina" if lang == "es" else "Zure izkinaren biografia"} →</a>'
                f'</div>'
                f'<ol class="directory">{rows}</ol>')
        index_ld = {'@context': 'https://schema.org', '@type': 'CollectionPage',
                    'name': title, 'url': ORIGIN + ROUTES['documentos'][lang],
                    'inLanguage': lang, 'description': intro}
        put(out, ROUTES['documentos'][lang],
            frame(lang, '', title, intro, body, family='documentos', ld_json=index_ld))
        for pos, item in enumerate(items):
            paras = ''.join(f'<p>{h(p)}</p>' for p in item['paragraphs'][lang])
            era3d, place3d = DOC_3D_ERA.get(item['slug'], ('1431', None))
            url_3d = f'/3d?lang={lang}&amp;era={era3d}' + (f'&amp;place={place3d}' if place3d else '')
            guide_slug = item['guides'][0]['slug'] if item.get('guides') else None
            if guide_slug:
                url_atlas = f'/atlas-02?lang={lang}&amp;place={guide_slug}'
            elif era3d in ('1848', '1888', '1932', '1956'):
                atlas_yr = '1958' if era3d == '1956' else era3d
                url_atlas = f'/atlas-02?lang={lang}&amp;right={atlas_yr}'
            else:
                url_atlas = f'/atlas-02?lang={lang}'
            step_label = (f'Crónica {pos + 1} de {total}' if lang == 'es' else f'{pos + 1} / {total} kronika')
            badge_label = ('Documento de archivo' if lang == 'es' else 'Artxiboko dokumentua')
            chronicle_bar = (
                f'<div class="gt-chronicle-bar">'
                f'<span class="gt-chronicle-step">{h(step_label)} · {h(item["years"])}</span>'
                f'<span class="gt-traffic is-documented"><i aria-hidden="true"></i>{h(badge_label)}</span>'
                f'</div>'
            )
            actions_bar = (
                f'<div class="gt-record-actions">'
                f'<a class="atlas-btn" href="{url_3d}">'
                f'{"Ver este momento en 3D" if lang == "es" else "Ikusi une hau 3Dn"} ({h(era3d)}) ↗︎</a>'
                f'<a class="gt-action-btn" href="{url_atlas}">'
                f'{"Explorar en el Atlas 2D" if lang == "es" else "Arakatu 2D Atlasean"} ↗︎</a>'
                f'{model_button(place3d, lang)}'
                f'</div>'
            )
            guides = ''
            if item['guides']:
                links = ' · '.join(
                    f'<a href="{GUIDES[lang]}{g["slug"]}">{h(g["name"][lang])}</a>'
                    for g in item['guides'])
                label = 'Delante del edificio' if lang == 'es' else 'Eraikinaren aurrean'
                guides = f'<p><strong>{label}:</strong> {links}</p>'
            item_url = ORIGIN + ROUTES['documentos'][lang] + '/' + item['slug']
            cite_text = (
                f"Gasteiztoria, «{item['title'][lang]}» ({item['years']}), en {title}. "
                f"{item['source'][lang]}. Disponible en {item_url}"
                if lang == 'es' else
                f"Gasteiztoria, «{item['title'][lang]}» ({item['years']}), hemen: {title}. "
                f"{item['source'][lang]}. Eskuragarri hemen: {item_url}"
            )
            evidence_box = (
                f'<details class="gt-evidence"><summary>{"Cómo sabemos esto" if lang == "es" else "Nola dakigu hau?"}</summary>'
                f'<div class="gt-evidence-body">'
                f'<p><strong>{"Fuente archivística" if lang == "es" else "Artxibo-iturria"}:</strong> {h(item["source"][lang])}</p>'
                f'{guides}'
                f'<button type="button" class="gt-cite-btn" data-copy-cite="{h(cite_text)}" '
                f'data-copied-label="{"Cita copiada" if lang == "es" else "Aipua kopiatuta"}">'
                f'{"Copiar cita académica" if lang == "es" else "Kopiatu aipu akademikoa"}</button>'
                f'</div></details>'
            )
            nav_cards = []
            if pos:
                prev = items[pos - 1]
                nav_cards.append(
                    f'<a href="{ROUTES["documentos"][lang]}/{prev["slug"]}">'
                    f'<small>← {"Anterior" if lang == "es" else "Aurrekoa"} · {h(prev["years"])}</small>'
                    f'<span>{h(prev["title"][lang])}</span></a>'
                )
            else:
                nav_cards.append('<span></span>')
            nav_cards.append(
                f'<a class="is-center" href="{ROUTES["documentos"][lang]}">'
                f'<small>{"Índice de la serie" if lang == "es" else "Sailaren aurkibidea"}</small>'
                f'<span>{h(title)}</span></a>'
            )
            if pos + 1 < total:
                nxt = items[pos + 1]
                nav_cards.append(
                    f'<a class="is-next" href="{ROUTES["documentos"][lang]}/{nxt["slug"]}">'
                    f'<small>{"Siguiente" if lang == "es" else "Hurrengoa"} · {h(nxt["years"])} →</small>'
                    f'<span>{h(nxt["title"][lang])}</span></a>'
                )
            else:
                nav_cards.append('<span></span>')
            body = (f'<article><a class="return" href="{ROUTES["documentos"][lang]}">← {h(title)}</a>'
                    f'{chronicle_bar}'
                    f'<h1>{h(item["title"][lang])}</h1>'
                    f'{actions_bar}{paras}'
                    f'{evidence_box}'
                    f'<p><small>{h(item["source"][lang])}</small></p>{guides}'
                    f'<nav class="gt-chronicle-nav" aria-label="{h(title)}">{"".join(nav_cards)}</nav></article>')
            summary = item['paragraphs'][lang][0]
            if len(summary) > 165:
                summary = summary[:162].rsplit(' ', 1)[0] + '…'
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

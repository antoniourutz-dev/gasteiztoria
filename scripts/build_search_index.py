#!/usr/bin/env python3
"""Build the unified bilingual global search index (global-search-index.json).

Reads only validated public data in the target directory plus the published
editorial documentary series (editorial/relatos-documentales.json).
"""
from __future__ import annotations

import ast
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
from build_records import ROUTES, model_url
from build_front import episodes, SPECIALS, AUDIO

RELATOS_PATH = ROOT / 'editorial' / 'relatos-documentales.json'

ERAS_3D_ES = [
    ('ix', 'S. IX · La aldea de Gasteiz', 'Casas de madera en lo alto del cerro bajo Santa María'),
    ('1025', '1025 · Gasteiz entra en los textos', 'La Reja de San Millán menciona Gasteiz por primera vez'),
    ('1181', '1181 · El fuero de la villa', 'Sancho VI de Navarra otorga el fuero de Nova Victoria'),
    ('1202', '1202 · La ladera oeste', 'Correría, Zapatería y Herrería tras el incendio de 1202'),
    ('1256', '1256 · La ladera este', 'Alfonso X impulsa Cuchillería, Pintorería y la Judería'),
    ('1431', '1431 · Vitoria, ciudad', 'Juan II concede el título de ciudad a la almendra medieval'),
    ('1600', '1600 · Las cuatro iglesias', 'Santa María, San Pedro, San Miguel, San Vicente y palacios'),
    ('1812', '1812 · El salto hacia el sur', 'La Plaza Nueva y los Arquillos de Olaguíbel'),
    ('1848', '1848 · Antes del ferrocarril', 'Plano de Francisco Coello y paseo de La Florida'),
    ('1888', '1888 · La ciudad del tren', 'Calle de la Estación (Dato) y plano de Casañal'),
    ('1932', '1932 · La ciudad desde el aire', 'Primer vuelo aéreo histórico y obras de la Catedral Nueva'),
    ('1956', '1956 · Antes del gran cambio', 'Vuelo americano de 1956–57 antes de la expansión industrial'),
    ('1977', '1977 · Barrios para la industria', 'Zaramaga, Ariznabarra, Michelin y nuevos polígonos'),
    ('1991', '1991 · La ciudad se ensancha', 'Expansión urbana y recuperación de los humedales de Salburua'),
    ('2025', '2025 · De este a oeste', 'Salburua, Zabalgana y la ciudad actual sobre la almendra'),
]


def _read_js_var(path: Path):
    raw = path.read_text(encoding='utf-8')
    return json.JSONDecoder().raw_decode(raw.split('=', 1)[1].lstrip())[0]


def _read_walks(path: Path):
    raw = path.read_text(encoding='utf-8').split('const walks=', 1)[1].strip().rstrip(';')
    return ast.literal_eval(re.sub(r'([{,])(id|cover|name|es|eu|stops):', r"\1'\2':", raw))


def build_index(out: Path) -> dict:
    items: list[list] = []

    def add(kind: str, slug: str, es: str, eu: str, es_sub: str, eu_sub: str, es_url: str, eu_url: str, tags: str = ''):
        # Both search clients match individual terms across titles, subtitles and tags.
        # Avoid indexing the same words twice in long document references.
        if kind == 'doc':
            known = set(re.findall(r'[^\W_]+', ' '.join([es, eu, es_sub, eu_sub]).lower()))
            keywords = dict.fromkeys(re.findall(r'[^\W_]+', tags.lower()))
            tags = ' '.join(word for word in keywords if word not in known)
        items.append([kind, slug, es.strip(), eu.strip(), es_sub.strip(), eu_sub.strip(), es_url, eu_url, tags.strip()])

    from memory_pages import PHOTO_STOPS
    from atlas_memory import editorial
    for family,es,eu in [('streets','Callejero histórico','Kale-izendegi historikoa'),('memory','Memoria fotográfica','Argazki-memoria')]:
        add('route',family,es,eu,'Vitoria-Gasteiz','Vitoria-Gasteiz',ROUTES[family]['es'],ROUTES[family]['eu'])
    for row in editorial('callejero'):
        key=row['place']
        add('route','callejero-'+key,row['label']['es'],row['label']['eu'],row['period']['es'],row['period']['eu'],
            ROUTES['streets']['es']+'#'+key,ROUTES['streets']['eu']+'#'+key,' '.join(row.get('aliases',[])))
    archive=editorial('archivo')
    for key in PHOTO_STOPS:
        row=archive[key]
        add('photo','archivo-'+key,row['caption']['es'],row['caption']['eu'],row['date'],row['date'],
            ROUTES['memory']['es']+'#'+key,ROUTES['memory']['eu']+'#'+key,row['credit']+' '+row['reference'])
    # 1. Core platform portals
    add('route', 'esquina', 'La biografía de tu esquina', 'Zure izkinaren biografia',
        'Escribe tu calle o usa tu ubicación y compara 1932, 1958, 1977 y hoy',
        'Idatzi zure kalea edo kokapena eta alderatu 1932, 1958, 1977 eta gaur',
        '/esquina?lang=es', '/esquina?lang=eu', 'esquina izkina mi calle nire kalea gps postal antes ahora')
    add('route', 'atlas-3d', 'De aldea a ciudad en 3D', 'Herrixkatik hirira 3Dn',
        'Maqueta histórica en 15 etapas (siglo IX–2025)', 'Hiru dimentsioko maketa 15 etapatan (IX. m.–2025)',
        '/3d?lang=es', '/3d?lang=eu', '3d maqueta relieve eras etapas')
    add('route', 'modelos-3d', 'Edificios en 3D', 'Eraikinak 3Dn',
        'Mendizorrotza y la Catedral Nueva, reconstruidos en 3D', 'Mendizorrotza eta Katedral Berria, 3Dn berreraikita',
        ROUTES['modelos']['es'], ROUTES['modelos']['eu'], '3d modelo eredua maqueta maketa edificios')
    add('route', 'batalla-de-vitoria', 'La batalla de Vitoria en 3D', 'Gasteizko gudua 3Dn',
        'Documental sobre el terreno, 21 de junio de 1813', 'Dokumentala lurraldean bertan, 1813ko ekainaren 21a',
        '/es/batalla-de-vitoria-1813', '/eu/gasteizko-gudua-1813',
        '1813 wellington jose bonaparte napoleon guerra independencia gerra francesada frantsesak general alava gamarra puente zubia ariñez zadorra morillo longa')
    add('route', 'modelo-mendizorrotza', 'Mendizorrotza en 3D', 'Mendizorrotza 3Dn',
        'Diez épocas del estadio, vista desde cada asiento e interiores', 'Estadioaren hamar garai, eserleku bakoitzeko ikuspegia eta barrualdeak',
        model_url('mendizorrotza', 'es'), model_url('mendizorrotza', 'eu'),
        '3d mendizorroza estadio estadioa alaves futbol futbola asiento eserlekua campo zelaia')
    add('route', 'modelo-buesa-arena', 'Fernando Buesa Arena en 3D', 'Fernando Buesa Arena 3Dn',
        'Del recinto ferial a la cancha del Baskonia', 'Azoka-esparrutik Baskoniaren jokalekura',
        model_url('buesa-arena', 'es'), model_url('buesa-arena', 'eu'),
        'baskonia tau taugres baloncesto saskibaloia betoño zurbano zurbao pabellon araba pabilioia cupula kupula recopa')
    add('route', 'modelo-catedral-nueva', 'La Catedral Nueva en 3D, obra a obra', 'Katedral Berria 3Dn, obraz obra',
        'La construcción año a año, de 1907 a hoy', 'Eraikuntza urtez urte, 1907tik gaur arte',
        model_url('catedral', 'es'), model_url('catedral', 'eu'),
        '3d maria inmaculada catedral katedrala torres dorreak proyecto original')
    add('route', 'atlas-2d', 'Atlas histórico 2D', 'Atlas historikoa 2Dn',
        'Compara mapas y vuelos de 1848 a 2025', 'Alderatu 1848tik 2025era bitarteko mapak eta hegaldiak',
        '/atlas-02?lang=es', '/atlas-02?lang=eu', 'mapa plano ortofoto comparar vuelo')
    add('route', 'visita-10', 'Vitoria en 10 minutos', 'Gasteiz 10 minutuan',
        'Cinco paradas guiadas para entender cómo cambió la ciudad', 'Bost geldialdi hiria nola aldatu den ulertzeko',
        '/es/vitoria-en-10-minutos', '/eu/gasteiz-10-minutuan', 'visita rapida recorrido 10 minutos')
    add('route', 'documentos', 'Documentos que hicieron la ciudad', 'Hiriak egin zituzten dokumentuak',
        'Veinte documentos históricos contados como relatos', 'Hogei dokumentu historiko, istorio gisa kontatuta',
        ROUTES['documentos']['es'], ROUTES['documentos']['eu'], 'documentos pergamino fuero reja')
    add('route', 'cronologia', 'Línea de tiempo (1025–2026)', 'Denbora-lerroa (1025–2026)',
        'Diez siglos de Vitoria-Gasteiz ordenados por época', 'Gasteizko hamar mende garaika antolatuta',
        ROUTES['timeline']['es'], ROUTES['timeline']['eu'], 'cronologia fechas linea tiempo historia')
    add('route', 'fichas', 'Fichas históricas', 'Historia fitxak',
        'Catálogo completo de lugares documentados con fuentes', 'Iturriekin dokumentatutako lekuen katalogoa',
        ROUTES['records']['es'], ROUTES['records']['eu'], 'catalogo fichas lugares monumentos')

    # 2. 15 3D eras (from 3d-assets/i18n-v1.js for EU parity)
    i18n_3d_path = out / '3d-assets/i18n-v1.js'
    if not i18n_3d_path.is_file():
        i18n_3d_path = ROOT / 'dist/3d-assets/i18n-v1.js'
    i18n_3d = json.loads(i18n_3d_path.read_text(encoding='utf-8').split('window.G3D_I18N=', 1)[1].rstrip(';\n '))
    eras_eu = i18n_3d['erasEu']
    for idx, (era_slug, es_title, es_sub) in enumerate(ERAS_3D_ES):
        eu_date, eu_head, eu_desc, _ = eras_eu[idx]
        add('era3d', f'3d-{era_slug}', es_title, f'{eu_date} · {eu_head}',
            es_sub, eu_desc,
            f'/3d?lang=es&era={era_slug}', f'/3d?lang=eu&era={era_slug}',
            f'3d maqueta {era_slug} {eu_date}')

    # 3. 20 Documentos que hicieron la ciudad (include lead & source keywords for rich search)
    relatos = json.loads(RELATOS_PATH.read_text(encoding='utf-8'))
    for r in relatos['items']:
        slug = r['slug']
        yr = r['years']
        guide_tags = ' '.join(
            g if isinstance(g, str) else ' '.join(str(v) for v in g.values() if isinstance(v, str))
            for g in r.get('guides', [])
        )
        lead_es = ' '.join(r.get('paragraphs', {}).get('es') or [])[:900]
        lead_eu = ' '.join(r.get('paragraphs', {}).get('eu') or [])[:900]
        src_obj = r.get('source') or {}
        src_txt = ' '.join(str(v) for v in src_obj.values() if isinstance(v, str)) if isinstance(src_obj, dict) else str(src_obj)
        add('doc', slug, r['title']['es'], r['title']['eu'],
            f'Documento · {yr}', f'Dokumentua · {yr}',
            f"{ROUTES['documentos']['es']}/{slug}", f"{ROUTES['documentos']['eu']}/{slug}",
            f"{yr} {r.get('ficha', '')} {guide_tags} {src_txt} {lead_es} {lead_eu}")

    catalogue = out/'discover.json'
    labels = {(r['kind'],r['id']):r['labels'] for r in json.loads(catalogue.read_text())['rows']} if catalogue.exists() else {}
    # 4. Historical records (~310 places in history-layers.json)
    hl = json.loads((out / 'city/history-layers.json').read_text(encoding='utf-8'))
    for phase in hl['phases']:
        p_es = phase['name']['es']
        p_eu = phase['name']['eu']
        for f in phase['features']:
            fid = f['id']
            per_es = (f.get('period') or {}).get('es', p_es)
            per_eu = (f.get('period') or {}).get('eu', p_eu)
            add('record', fid, f['name']['es'], f['name']['eu'],
                per_es, per_eu,
                f"{ROUTES['records']['es']}/{fid}", f"{ROUTES['records']['eu']}/{fid}",
                f"{p_es} {p_eu} {fid} "+labels.get(('record',fid),''))

    # 5. Stories (illustrated album + non-duplicate kaleak + ehun, matching build_collections.py)
    album = _read_js_var(out / 'story-index.js')
    ehun_js = (out / 'ehun.js').read_text(encoding='utf-8')
    duplicate = set(ast.literal_eval(ehun_js.split('const duplicate=new Set(', 1)[1].split(');', 1)[0]))
    seen_stories: set[str] = set()
    for row in album:
        sid = row['id']
        seen_stories.add(sid)
        per = row.get('period', '')
        add('story', sid, row['title']['es'], row['title']['eu'],
            f'Relato ilustrado · {per}', f'Kontakizun ilustratua · {per}',
            f'/istorioak/{sid}-es.html', f'/istorioak/{sid}-eu.html', f'{sid} {per} '+ ' '.join(row.get('aliases',[]))+' '+labels.get(('album',sid),''))
    for fam in ('kaleak', 'ehun'):
        for grp in _read_js_var(out / f'{fam}-data.js'):
            g_es, g_eu = grp['title']['es'], grp['title']['eu']
            for s in grp['items']:
                sid = s['id']
                if sid in seen_stories or (fam == 'kaleak' and sid in duplicate):
                    continue
                seen_stories.add(sid)
                add('story', sid, s['title']['es'], s['title']['eu'], g_es, g_eu,
                    f"{ROUTES['stories']['es']}/{sid}", f"{ROUTES['stories']['eu']}/{sid}", sid+' '+labels.get(('story',sid),''))

    # 6. Walks (9 guided walks)
    for w in _read_walks(out / 'walks.js'):
        wid = w['id']
        stops_n = len(w['stops'])
        add('walk', wid, w['name']['es'], w['name']['eu'],
            f'Paseo guiado · {stops_n} paradas', f'Ibilaldia · {stops_n} geldialdi',
            f"{ROUTES['walks']['es']}/{wid}", f"{ROUTES['walks']['eu']}/{wid}",
            ' '.join(st[0] for st in w['stops']))

    # 7. School notebooks (7 cuadernos)
    cuadernos = json.loads((out / 'cuadernos.json').read_text(encoding='utf-8'))
    for ch in cuadernos.get('chapters', []):
        if ch.get('status') != 'available':
            continue
        cid = ch.get('id') or ch.get('href', '').lstrip('#')
        if not cid:
            continue
        num = ch.get('number', '')
        add('notebook', cid, ch['title']['es'], ch['title']['eu'],
            f'Cuaderno {num} · {ch["period"]["es"]}', f'{num}. koadernoa · {ch["period"]["eu"]}',
            f"{ROUTES['notebooks']['es']}/{cid}", f"{ROUTES['notebooks']['eu']}/{cid}",
            f"cuaderno koadernoa aula {ch['period']['es']}")

    # 8. Historical photographs
    photos = json.loads((out / 'city/photos.json').read_text(encoding='utf-8'))
    for p in photos.get('photos', []):
        pid = p['id']
        add('photo', pid, p['title']['es'], p['title']['eu'],
            f"Fototeca · {p['date']['es']}", f"Argazkitegia · {p['date']['eu']}",
            f'/?lang=es#argazkia/{pid}', f'/?lang=eu#argazkia/{pid}',
            f"{p.get('group', '')} {p.get('author', '')} {p.get('ref', '')} {p['caption']['es']} {p['caption']['eu']}")

    # 9. Press / Efemérides (egunez)
    for e in _read_js_var(out / 'egunez-data.js'):
        key = e['key']
        day = e.get('day', '')
        add('press', key, e['title']['es'], e['title']['eu'],
            f'Hemeroteca · {day}', f'Hemeroteka · {day}',
            f"{ROUTES['events']['es']}/{key}", f"{ROUTES['events']['eu']}/{key}",
            f"{day} {e.get('name', '')}")

    # Both titles and the catalogue filters are searchable, regardless of site language.
    def terms(row):
        labels = [AUDIO['topics'][row['topic']], *(AUDIO['eras'][k] for k in row['eras'])]
        return 'audio entzun escuchar ' + row['tags'] + ' ' + ' '.join(
            value for label in labels for value in label.values())
    for item in episodes():
        key = str(item['id'])
        duration = round(item['duration']/60)
        row = AUDIO['index'][key]
        add('podcast', key, item['title'], row['eu'],
            f'Pódcast en castellano · {duration} min', f'Podcasta gaztelaniaz · {duration} min',
            '/?lang=es#podcast/'+key, '/?lang=eu#podcast/'+key, terms(row))

    for item in SPECIALS:
        key = item['id']
        add('special', key, item['es'], item['eu'],
            'Relato especial en castellano', 'Kontakizun berezia gaztelaniaz',
            '/?lang=es#relatos/'+key, '/?lang=eu#relatos/'+key,
            terms(item))

    return {'v': 1, 'count': len(items), 'items': items}


def publish(out: Path) -> int:
    payload = build_index(out)
    dest = out / 'global-search-index.json'
    dest.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"Global search index: {payload['count']} entries ({dest.stat().st_size} bytes)")
    return payload['count']


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('site-output')
    publish(target)

"""Materialize reviewed geoEuskadi cuts from private Storage at build time."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
import time
from urllib.error import HTTPError
from urllib.request import build_opener, Request

from build_calendar import NoRedirect, fetch
from build_publication import replace_once

VERSION = 'atlas-ortho-01'
PRODUCTS = {
    '1958': (181, 'https://www.geo.euskadi.eus/ortofoto-25cm-del-territorio-alava-1958/webgeo00-dataset/es/'),
    '2025': (189, 'https://www.geo.euskadi.eus/ortografia-15cm-comunidad-autonoma-del-pais-vasco-ano-2025/webgeo00-dataset/es/'),
}
CREDIT = 'Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi'
# Fixed indices correspond to the build reader. No caller-supplied path is accepted.
FILES = (
    '1958.webp', 'city/1958.webp', 'city/2025.webp',
    *(f'city/detail/{year}/{x}-{y}.webp' for year in PRODUCTS for x in range(5) for y in range(5)),
    'city/nueva-2025.webp', 'city/trenico-1958.webp', 'city/trenico-2025.webp',
    'city/vieja-2025.webp', 'station-crop.webp',
)
ENDPOINT = 'https://gmwgwttwzkgyljevddul.supabase.co/functions/v1/gasteiz-build-maps'


NEW_VERSION = 'atlas-ortho-02'
FLIGHTS = {
    '2023': (178, 'https://www.geo.euskadi.eus/ortofotografia-15cm-comunidad-autonoma-del-pais-vasco-ano-2023/webgeo00-catalog/es/',
             'Instituto Geográfico Nacional (IGN)', '2023-08-11', '2023-08-21'),
    '2024': (186, 'https://www.geo.euskadi.eus/ortofotografia-15cm-comunidad-autonoma-del-pais-vasco-ano-2024/webgeo00-dataset/es/',
             'Servicio de Información Territorial', '2024-09-14', '2024-10-14'),
}
NEW_FILES = (
    '2024.webp', 'city/2023.webp', 'city/2024.webp',
    *(f'city/detail/{year}/{x}-{y}.webp' for year in FLIGHTS for x in range(5) for y in range(5)),
)
NEW_ENDPOINT = 'https://gmwgwttwzkgyljevddul.supabase.co/functions/v1/gasteiz-build-ortho-02'


SERIES_2021 = 'atlas-ortho-03'
FILES_2021 = ('city/2021.webp', *(f'city/detail/2021/{x}-{y}.webp' for x in range(5) for y in range(5)))
ENDPOINT_2021 = 'https://gmwgwttwzkgyljevddul.supabase.co/functions/v1/gasteiz-build-ortho-03'
SOURCE_2021 = 'https://www.geo.euskadi.eus/ortofotografia-25cm-comunidad-autonoma-del-pais-vasco-ano-2021/webgeo00-catalog/es/'


SERIES_1932 = 'atlas-ortho-04'
FILES_1932 = ('city/1932.webp', *(f'city/detail/1932/{x}-{y}.webp' for x in range(5) for y in range(5)))
ENDPOINT_1932 = 'https://gmwgwttwzkgyljevddul.supabase.co/functions/v1/gasteiz-build-ortho-04'
SOURCE_1932 = 'https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/174'
PRODUCER_1932 = 'Arabako Foru Aldundia / Diputación Foral de Álava'
MASTER_1932 = '802c002fd57f44b1e281255bd3e92eea8dc48ff056fcd37d8a3fdbbcd2ebd830'


def download(slug, *, edition=VERSION):
    endpoint, files = {VERSION: (ENDPOINT, FILES), NEW_VERSION: (NEW_ENDPOINT, NEW_FILES),
                       SERIES_2021: (ENDPOINT_2021, FILES_2021),
                       SERIES_1932: (ENDPOINT_1932, FILES_1932)}[edition]
    if slug not in {str(i) for i in range(len(files))}:
        raise ValueError("Unreviewed map")
    token = os.environ.get("VERCEL_OIDC_TOKEN")
    if not token:
        raise RuntimeError("A Vercel build identity is required")
    request = Request(endpoint + "?map=" + slug, headers={"Authorization": "Bearer " + token})
    for attempt in range(3):
        try:
            with build_opener(NoRedirect).open(request, timeout=18) as response:
                if response.status != 200 or response.headers.get_content_type() != "image/webp":
                    raise ValueError("Unexpected media type")
                return response.read(1048577)
        except HTTPError as err:
            if (err.code < 500 and err.code != 429) or attempt == 2:
                raise RuntimeError("Storage reader HTTP " + str(err.code)) from None
        except OSError:
            if attempt == 2:
                raise RuntimeError("Storage reader unavailable") from None
        time.sleep(1 + attempt)



def materialize(out, rows, reader, *, edition=VERSION):
    files = {VERSION: FILES, NEW_VERSION: NEW_FILES, SERIES_2021: FILES_2021, SERIES_1932: FILES_1932}[edition]
    approved = {r['slug']:r['value'] for r in rows}
    if len(approved) != len(files) or len(rows) != len(files):
        raise ValueError('Incomplete cartography release')
    for i, name in enumerate(files):
        r = approved[str(i)]
        fields = {'path','year','source','credit','license','layer','format','bytes','sha256'}
        license_id = 'CC BY 3.0'
        producer = CREDIT
        if edition == SERIES_1932:
            year = '1932'
            source = (174, SOURCE_1932)
            producer = PRODUCER_1932
            license_id = 'CC BY 4.0'
            fields.update(('service', 'sourceSha256'))
            if r.get('service') != CREDIT or r.get('sourceSha256') != MASTER_1932:
                raise ValueError('Wrong 1932 service or master')
        elif edition == SERIES_2021:
            year = '2021'
            source = (121, SOURCE_2021)
            license_id = 'CC BY 4.0'
            fields.update(('flight','start','end'))
            if (r.get('flight'), r.get('start'), r.get('end')) != ('Servicio de Información Territorial', '2021-08-26', '2021-10-08'):
                raise ValueError('Wrong 2021 flight')
        elif edition == NEW_VERSION:
            year = '2023' if '2023' in name else '2024'
            fields.update(('flight','start','end'))
            source = FLIGHTS[year][:2]
            if (r.get('flight'), r.get('start'), r.get('end')) != FLIGHTS[year][2:]:
                raise ValueError('Wrong flight or date: ' + name)
        else:
            year = '2025' if '2025' in name else '1958'
            source = PRODUCTS[year]
        if (set(r) != fields
                or r['year'] != year or r['path'] != name or r['credit'] != producer
                or (r['layer'], r['source']) != source
                or r['license'] != license_id or r['format'] != 'WebP' or (out / name).exists()):
            raise ValueError('Unreviewed product, credit or local copy: ' + name)

    def load(i):
        row = approved[str(i)]
        data = reader(str(i))
        if (data[:4] != b'RIFF' or data[8:12] != b'WEBP' or len(data) != row['bytes']
                or sha256(data).hexdigest() != row['sha256']):
            raise ValueError('Map no longer matches reviewed version')
        path = out / files[i]
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return row

    with ThreadPoolExecutor(max_workers=5) as pool:
        return list(pool.map(load, range(len(files))))


def publish(out, rows, reader, new_rows, new_reader, rows_2021, reader_2021, rows_1932, reader_1932):
    original = materialize(out, rows, reader)
    added = materialize(out, new_rows, new_reader, edition=NEW_VERSION)
    maps_2021 = materialize(out, rows_2021, reader_2021, edition=SERIES_2021)
    maps_1932 = materialize(out, rows_1932, reader_1932, edition=SERIES_1932)
    results = original + added + maps_2021 + maps_1932
    batches = {VERSION: len(original), NEW_VERSION: len(added), SERIES_2021: len(maps_2021), SERIES_1932: len(maps_1932)}
    if sum(batches.values()) != len(results) or len({r['path'] for r in results}) != len(results):
        raise ValueError('Inconsistent cartography batches')
    home = out / 'index.html'
    marker = '<li id="source2024">'
    attribution = f"""<li id="sourceOrtho"><strong>{CREDIT}</strong>
      <span data-es="Ortofotos adaptadas a WebP para el visor.">Bisorerako WebP formatura egokitutako ortoargazkiak.</span>
      <a href="{PRODUCTS['1958'][1]}" data-es="Álava, vuelo de 1957–1958 (25 cm)">Araba, 1957–1958ko hegaldia (25 cm)</a>
      <span data-es="y">eta</span>
      <a href="{PRODUCTS['2025'][1]}" data-es="Euskadi, vuelo de 2025 (15 cm)">Euskadi, 2025eko hegaldia (15 cm)</a>.
      <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</li>"""
    flights = f"""<li id="sourceFlights"><strong>2023 · 2024</strong> {CREDIT}.
      <span data-es="Ortofotos de Euskadi de 15 cm adaptadas a WebP.">Euskadiko 15 cm-ko ortoargazkiak, WebP formatura egokituak.</span>
      <a href="{FLIGHTS['2023'][1]}" data-es="Vuelo del 11 al 21 de agosto de 2023">2023ko abuztuaren 11tik 21era bitarteko hegaldia</a> · {FLIGHTS['2023'][2]}.
      <a href="{FLIGHTS['2024'][1]}" data-es="Vuelo del 14 de septiembre al 14 de octubre de 2024">2024ko irailaren 14tik urriaren 14ra bitarteko hegaldia</a> · {FLIGHTS['2024'][2]}.
      <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</li>"""
    flight_2021 = f"""<li id="sourceOrtho2021"><strong>2021 · {CREDIT}</strong>.
      <a href="{SOURCE_2021}" data-es="Ortofoto de 25 cm, vuelo del 26 de agosto al 8 de octubre de 2021">25 cm-ko ortoargazkia, 2021eko abuztuaren 26tik urriaren 8ra bitarteko hegaldia</a> · Servicio de Información Territorial.
      <span data-es="Recortes adaptados a WebP.">WebP formatura egokitutako zatiak.</span>
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>"""
    source_1932 = f"""<li id="sourceOrtho1932"><strong>1932 · {PRODUCER_1932}</strong>.
      <a href="{SOURCE_1932}" data-es="Ortofoto de Álava, capa 174">Arabako ortoargazkia, 174. geruza</a> · {CREDIT}.
      <span data-es="Recorte del servicio en EPSG:3857. Se redujo la imagen general y se dividió el detalle en 25 teselas WebP.">Zerbitzuko irudia EPSG:3857 sisteman moztu da. Irudi orokorra txikitu da eta xehetasuna WebP formatuko 25 lauzatan banatu da.</span>
      <a href="https://www.geo.euskadi.eus/geograficos/servicio-de-visualizacion-de-ortofotografias-de-la-comunidad-autonoma-del-pais-vasco/webgeo00-catalog/es/">geoEuskadi</a> ·
      <a href="https://geo.araba.eus/es/-/ortofoto-historica-1932-34">GeoAraba 1932–34</a> ·
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>"""
    page = replace_once(home.read_text(), marker, attribution + '\n      ' + flights + '\n      ' + flight_2021 + '\n      ' + source_1932 + '\n      ' + marker)
    page = replace_once(page, 'Gobierno Vasco · Servicio técnico de cartografía', 'Gobierno Vasco · geoEuskadi')
    home.write_text(replace_once(page, 'Eusko Jaurlaritza · Kartografia zerbitzu teknikoa', 'Eusko Jaurlaritza · geoEuskadi'))
    atlas = out / 'atlas-02.html'
    credit_marker = '<div id="credit">Eusko Jaurlaritza / Gobierno Vasco · IGN'
    code = replace_once(atlas.read_text(), credit_marker,
        '<div id="credit">Eusko Jaurlaritza / Gobierno Vasco · <a id="orthoCredit" href="./#iturriak">geoEuskadi</a> · IGN')
    code = replace_once(code, 'geoEuskadi</a> · IGN',
        'geoEuskadi</a><a id="credit1932" hidden href="'+SOURCE_1932+'"> · 1932 · '+PRODUCER_1932+'</a> · IGN')
    hook = "if(sharedCamera)q.set('v',params.get('v'));"
    code = replace_once(code, hook, """$('credit1932').hidden=right.value!=='1932'&&!(compare&&left.value==='1932');

 """+hook)
    resize = "new ResizeObserver(()=>{$('bar').style.marginBottom=Math.max(0,$('credit').offsetHeight-20)+'px'}).observe($('credit'));"
    code = replace_once(code, "const partial=new Set(Object.keys(coverage));", resize+"\nconst partial=new Set(Object.keys(coverage));")
    lang = 'document.documentElement.lang=lang;'
    atlas.write_text(replace_once(code, lang, lang + "\ndocument.getElementById('orthoCredit').href='./?lang='+lang+'#iturriak';"))
    manifest = out / 'origen-publicacion.json'
    summary = json.loads(manifest.read_text())
    summary['cartography'] = dict(edition=SERIES_1932, files=results,
                                  batches=batches)
    manifest.write_text(json.dumps(summary, ensure_ascii=False, indent=2))
    print('Oposik Storage:', len(results), 'verified maps', sum(r['bytes'] for r in results), 'bytes')


if __name__ == '__main__':
    publish(Path('site-output'), fetch('gasteiz_publication_patch', VERSION), download,
            fetch('gasteiz_publication_patch', NEW_VERSION),
            lambda slug: download(slug, edition=NEW_VERSION),
            fetch('gasteiz_publication_patch', SERIES_2021),
            lambda slug: download(slug, edition=SERIES_2021),
            fetch('gasteiz_publication_patch', SERIES_1932),
            lambda slug: download(slug, edition=SERIES_1932))

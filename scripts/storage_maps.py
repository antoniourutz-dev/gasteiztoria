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


def download(slug):
    if slug not in {str(i) for i in range(len(FILES))}:
        raise ValueError("Unreviewed map")
    token = os.environ.get("VERCEL_OIDC_TOKEN")
    if not token:
        raise RuntimeError("A Vercel build identity is required")
    request = Request(ENDPOINT + "?map=" + slug, headers={"Authorization": "Bearer " + token})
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



def materialize(out, rows, reader):
    approved = {r['slug']:r['value'] for r in rows}
    if len(approved) != len(FILES) or len(rows) != len(FILES):
        raise ValueError('Incomplete cartography release')
    for i, name in enumerate(FILES):
        r = approved[str(i)]
        year = '2025' if '2025' in name else '1958'
        if (set(r) != {'path','year','source','credit','license','layer','format','bytes','sha256'}
                or r['year'] != year or r['path'] != name or r['credit'] != CREDIT
                or (r['layer'], r['source']) != PRODUCTS[year]
                or r['license'] != 'CC BY 3.0' or r['format'] != 'WebP' or (out / name).exists()):
            raise ValueError('Unreviewed product, credit or local copy: ' + name)

    def load(i):
        row = approved[str(i)]
        data = reader(str(i))
        if (data[:4] != b'RIFF' or data[8:12] != b'WEBP' or len(data) != row['bytes']
                or sha256(data).hexdigest() != row['sha256']):
            raise ValueError('Map no longer matches reviewed version')
        path = out / FILES[i]
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return row

    with ThreadPoolExecutor(max_workers=5) as pool:
        return list(pool.map(load, range(len(FILES))))


def publish(out, rows, reader):
    results = materialize(out, rows, reader)
    home = out / 'index.html'
    marker = '<li id="source2024">'
    attribution = f"""<li id="sourceOrtho"><strong>{CREDIT}</strong>.
      <span data-es="Ortofotos adaptadas a WebP para el visor.">Bisorerako WebP formatura egokitutako ortoargazkiak.</span>
      <a href="{PRODUCTS['1958'][1]}" data-es="Álava, vuelo de 1957–1958 (25 cm)">Araba, 1957–1958ko hegaldia (25 cm)</a>
      <span data-es="y">eta</span>
      <a href="{PRODUCTS['2025'][1]}" data-es="Euskadi, vuelo de 2025 (15 cm)">Euskadi, 2025eko hegaldia (15 cm)</a>.
      <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</li>"""
    home.write_text(replace_once(home.read_text(), marker, attribution + '\n      ' + marker))
    atlas = out / 'atlas-02.html'
    original = '<div id="credit">Eusko Jaurlaritza / Gobierno Vasco · IGN'
    code = replace_once(atlas.read_text(), original,
        '<div id="credit">Eusko Jaurlaritza / Gobierno Vasco · <a id="orthoCredit" href="./#iturriak">geoEuskadi</a> · IGN')
    lang = 'document.documentElement.lang=lang;'
    atlas.write_text(replace_once(code, lang, lang + "\ndocument.getElementById('orthoCredit').href='./?lang='+lang+'#iturriak';"))
    manifest = out / 'origen-publicacion.json'
    summary = json.loads(manifest.read_text())
    summary['cartography'] = dict(edition=VERSION, files=results)
    manifest.write_text(json.dumps(summary, ensure_ascii=False, indent=2))
    print('Oposik Storage:', len(results), 'verified maps', sum(r['bytes'] for r in results), 'bytes')


if __name__ == '__main__':
    publish(Path('site-output'), fetch('gasteiz_publication_patch', VERSION), download)

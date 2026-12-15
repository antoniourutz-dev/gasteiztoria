"""Materialize just the approved photo edition at build time. No storage credentials in Vercel."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
import time
from urllib.error import HTTPError
from urllib.request import build_opener, Request

from build_calendar import NoRedirect, fetch

PHOTOS = frozenset([
    "abastos-fachada-1963",
    "abastos-lateral-1963",
    "abetxuko-panorama",
    "abetxuko-san-miguel-ventana-70265",
    "adurtza-1962",
    "arana-trenico-barreras-1960",
    "arana-trenico-calle-1960",
    "arca",
    "ariznabarra-160767-0",
    "ariznabarra-99610-0",
    "ariznabarra-99612-0",
    "arkaia-capitel-romanico-1940-60",
    "arkaia-palacio-escudo-1940-60",
    "arkaia-portada-romanica-1940-60",
    "armentia-58656-0",
    "armentia-basilica-portada-59892",
    "armentia-casa-santo-58085",
    "armentia-monumento-san-prudencio-63377",
    "augustin-bellas-artes-1951-25385",
    "autobuses-francia-calle-160440",
    "autobuses-francia-darsenas-160442",
    "autobuses-francia-fachada-160443",
    "capilla-hospital-santiago-99490",
    "casino-artista-derribo-1968",
    "castilla-inundacion-acceso-1960",
    "castilla-inundacion-bajo-puente-1960",
    "centro-57343-0",
    "centro-67193-0",
    "centro-social-adurtza-fachada-99542",
    "centro-social-adurtza-obras-99578",
    "corazonistas-fray-francisco-58519",
    "correos-abastos",
    "correria-14",
    "cuartel-artilleria-la-paz-1963",
    "dato-1958",
    "el-mineral-fuente-1970",
    "errekaleor-1962",
    "estacion",
    "florida-dato",
    "florida-quiosco",
    "francia-portal-rey-99491",
    "fronton-vitoriano-cubierta-1961",
    "fronton-vitoriano-renovado-1962",
    "gamarra-1964",
    "general-alava-antes",
    "general-alava-fuente",
    "general-loma-1974-99462",
    "gobeo-61257-0",
    "gobeo-puente-san-pedro-1940-60",
    "gobeo-san-pedro-inmaculada-1940-60",
    "ihurre-retablo-coronacion-67888",
    "judimendi-campa-1959",
    "judimendi-monolito-1959",
    "judimendi-polvorin-1972",
    "la-paz-olaguibel-99479",
    "lasarte-anunciacion-montaje-56698",
    "lasarte-portada-tardia-49302",
    "lopidana-iglesia-exterior-1940-60",
    "lopidana-portada-1940-60",
    "lovaina-desde-canciller-1962",
    "magisterio-villa-nieves-99573",
    "marianistas-luis-heintz-99674",
    "mendizorrotza-torreta-radio-1962",
    "mercado-santa-barbara-1973",
    "olarizu-dehesa-nieve-58081",
    "olarizu-romeria-campas-26360",
    "otazu-crucero-1940-60",
    "otazu-portada-san-martin-1940-60",
    "plaza-nueva-mercado-1970",
    "portalon-1955",
    "prado",
    "prado-capilla-arboles-1940-60",
    "prado-capilla-casa-1940-60",
    "prision-provincial-la-paz-1963",
    "san-cristobal-jardines",
    "san-ignacio-adurtza-99543",
    "san-prudencio-entrada-vesa-160177",
    "san-prudencio-solar-vesa-160176",
    "san-vicente-paul-capilla-1940-60",
    "santa-maria",
    "tienda-34790",
    "tienda-34813",
    "tienda-34815",
    "tienda-34816",
    "verastegui-estacion-nieve-1960",
    "zaramaga-99736-0",
    "zaramaga-99737-0",
    "zaramaga-primera-piedra"
])
ENDPOINT = 'https://gmwgwttwzkgyljevddul.supabase.co/functions/v1/gasteiz-build-photos'


def download(slug):
    if slug not in PHOTOS:
        raise ValueError("Unreviewed photograph")
    token = os.environ.get("VERCEL_OIDC_TOKEN")
    if not token:
        raise RuntimeError("A Vercel build identity is required")
    request = Request(ENDPOINT + "?photo=" + slug, headers={"Authorization": "Bearer " + token})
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
    reviewed = {row['slug']: row for row in rows if row['slug'] in PHOTOS}
    if reviewed.keys() != PHOTOS:
        raise ValueError('Incomplete photo release')
    photos = {p['id']: p for p in json.loads((out / 'city/photos.json').read_text())['photos']}
    def load(slug):
        row = reviewed[slug]
        if photos[slug]['archive'] != row['archive']:
            raise ValueError('Confirm attribution')
        if not any(row['source'].startswith(code) and credit in photos[slug]['author']
                   for code,credit in [('ATHA-SCH-PC-', 'Schommer Koch'), ('ATHA-GUE-CD-', 'López de Guereñu')]):
            raise ValueError('Unexpected collection')
        data = reader(slug)
        if data[8:12] != b'WEBP' or sha256(data).hexdigest() != row['checksum']:
            raise ValueError("Photo no longer matches archive review")
        path = 'city/photos/' + slug + '.webp'
        (out / path).write_bytes(data)
        return dict(path=path, sha256=row['checksum'], bytes=len(data),
                    source='https://photo.araba.eus/s/photoaraba/item/'+str(row['archive']),
                    credit=photos[slug]['author'], reference=row['ref'], media=row['media'],
                    license='CC BY-NC-SA 4.0', format='WebP')
    with ThreadPoolExecutor(max_workers=5) as pool:
        return list(pool.map(load, sorted(PHOTOS)))


if __name__ == '__main__':
    out = Path("site-output")
    results = materialize(out, fetch('gasteiz_photo_references', 'photo-refs-01'), download)
    provenance = dict(storage="Oposik / Supabase Storage",photos=results)
    (out / 'origen-publicacion.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    print('Oposik Storage:',len(results),'verified photographs',sum(p['bytes'] for p in results),'bytes')

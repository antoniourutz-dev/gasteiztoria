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
    "andenes-estacion-norte-1951-59",
    "arana-trenico-barreras-1960",
    "arana-trenico-calle-1960",
    "arca",
    "ariznabarra-160767-0",
    "ariznabarra-99610-0",
    "ariznabarra-99612-0",
    "arkaia-228495-0",
    "arkaia-capitel-romanico-1940-60",
    "arkaia-palacio-escudo-1940-60",
    "arkaia-portada-romanica-1940-60",
    "armentia-58656-0",
    "armentia-basilica-portada-59892",
    "armentia-basilica-romeria-149741",
    "armentia-casa-santo-58085",
    "armentia-monumento-san-prudencio-63377",
    "artes-oficios-primera-piedra-1919",
    "augustin-bellas-artes-1951-25385",
    "autobuses-francia-calle-160440",
    "autobuses-francia-darsenas-160442",
    "autobuses-francia-fachada-160443",
    "calle-mercado-carcel-1909",
    "capilla-hospital-santiago-99490",
    "casino-artista-1909",
    "casino-artista-derribo-1968",
    "castilla-inundacion-acceso-1960",
    "castilla-inundacion-bajo-puente-1960",
    "centro-114973-0",
    "centro-57343-0",
    "centro-67193-0",
    "centro-social-adurtza-fachada-99542",
    "centro-social-adurtza-obras-99578",
    "corazonistas-fray-francisco-58519",
    "correos-abastos",
    "correria-14",
    "cuartel-artilleria-la-paz-1963",
    "dato-1911",
    "dato-1958",
    "el-mineral-fuente-1970",
    "errekaleor-1962",
    "estacion",
    "fabrica-fournier-san-cristobal-286785",
    "florida-dato",
    "florida-quiosco",
    "florida-quiosco-1909",
    "fournier-revisado-5063",
    "francia-portal-rey-99491",
    "fronton-vitoriano-cubierta-1961",
    "fronton-vitoriano-renovado-1962",
    "gamarra-1964",
    "gamarra-crucero-rural-25710",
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
    "lakua-23170-0",
    "lakua-23170-4",
    "lakua-23170-7",
    "lasarte-anunciacion-montaje-56698",
    "lasarte-portada-tardia-49302",
    "lopidana-iglesia-exterior-1940-60",
    "lopidana-portada-1940-60",
    "lovaina-desde-canciller-1962",
    "magisterio-villa-nieves-99573",
    "marianistas-luis-heintz-99674",
    "mendizorrotza-grada-1950-59",
    "mendizorrotza-torreta-radio-1962",
    "mercado-santa-barbara-1973",
    "olarizu-dehesa-nieve-58081",
    "olarizu-romeria-campas-26360",
    "otazu-crucero-1940-60",
    "otazu-portada-san-martin-1940-60",
    "otazu-vista-pueblo-1978",
    "otxanda-museo-1986-05313",
    "plaza-nueva",
    "plaza-nueva-mercado-1970",
    "portalon-1955",
    "prado",
    "prado-capilla-arboles-1940-60",
    "prado-capilla-casa-1940-60",
    "prision-provincial-la-paz-1963",
    "provincia-1925",
    "salburua-249732-0",
    "salburua-249732-4",
    "salburua-249732-7",
    "san-cristobal-jardines",
    "san-ignacio-adurtza-99543",
    "san-prudencio-entrada-vesa-160177",
    "san-prudencio-solar-vesa-160176",
    "san-vicente-paul-capilla-1940-60",
    "santa-maria",
    "santa-maria-mercado-navidad-1985",
    "tienda-34790",
    "tienda-34813",
    "tienda-34815",
    "tienda-34816",
    "verastegui-estacion-nieve-1960",
    "virgen-blanca",
    "zabalgana-327972-0",
    "zabalgana-327972-4",
    "zabalgana-327972-9",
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
    if len(rows) != len(PHOTOS) or reviewed.keys() != PHOTOS:
        raise ValueError('Incomplete photo release')
    file = out / 'city/photos.json'
    catalog = json.loads(file.read_text())
    from photo_edition import partition
    photos, extra = partition(out, catalog)
    rows = fetch('gasteiz_publication_patch', 'archive-credits-01')
    credits = {r['slug']:r['value'] for r in rows}
    if len(rows) != len(PHOTOS) or credits.keys() != PHOTOS or photos.keys() != PHOTOS:
        raise ValueError('Incomplete credit review')
    for slug, item in credits.items():
        row = reviewed[slug]
        if photos[slug]['archive'] != row['archive'] or any(
            item[k] != row[k] for k in ('archive','media','source')
        ):
            raise ValueError('Archive attribution mismatch')
        if item['license'] != 'CC BY-NC-SA 4.0' or any(
            not item[k].strip() or '<' in item[k] or '>' in item[k]
            for k in ('credit','signature','fund')
        ):
            raise ValueError('Missing archive credit')
        photos[slug]['author'] = item['credit']
    file.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')

    (out / 'city/photos').mkdir(exist_ok=True)
    def load(slug):
        row = reviewed[slug]
        data = reader(slug)
        if data[8:12] != b'WEBP' or sha256(data).hexdigest() != row['checksum']:
            raise ValueError("Photo no longer matches archive review")
        path = 'city/photos/' + slug + '.webp'
        (out / path).write_bytes(data)
        return dict(path=path, sha256=row['checksum'], bytes=len(data),
                    source='https://photo.araba.eus/s/photoaraba/item/'+str(row['archive']),
                    credit=photos[slug]['author'], reference=row['ref'], media=row['media'],
                    license=credits[slug]['license'], format='WebP',
                    archiveReference=credits[slug]['signature'], collection=credits[slug]['fund'])
    with ThreadPoolExecutor(max_workers=5) as pool:
        return list(pool.map(load, sorted(PHOTOS))) + extra


if __name__ == '__main__':
    out = Path("site-output")
    results = materialize(out, fetch('gasteiz_photo_references', 'photo-refs-01'), download)
    provenance = dict(storage="Oposik / Supabase Storage + Photo Araba (edición local)",photos=results)
    (out / 'origen-publicacion.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    print('Archivo:',len(results),'verified photographs',sum(p['bytes'] for p in results),'bytes')

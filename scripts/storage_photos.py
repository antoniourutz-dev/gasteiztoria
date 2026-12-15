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

PHOTOS = frozenset(["mendizorrotza-torreta-radio-1962","tienda-34790","tienda-34813","tienda-34815","tienda-34816","zaramaga-99736-0"])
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
                return response.read(500001)
        except HTTPError as err:
            if err.code < 500 or attempt == 2:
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
        if photos[slug]['archive'] != row['archive'] or 'Schommer Koch' not in photos[slug]['author']:
            raise ValueError('Confirm attribution')
        if not row['source'].startswith('ATHA-SCH-PC-'):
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
    with ThreadPoolExecutor(max_workers=3) as pool:
        return list(pool.map(load, sorted(PHOTOS)))


if __name__ == '__main__':
    out = Path("site-output")
    results = materialize(out, fetch('gasteiz_photo_references', 'photo-refs-01'), download)
    provenance = dict(storage="Oposik / Supabase Storage",photos=results)
    (out / 'origen-publicacion.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    print('Oposik Storage:',len(results),'verified photographs',sum(p['bytes'] for p in results),'bytes')

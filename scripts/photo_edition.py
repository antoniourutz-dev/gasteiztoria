"""Verify the additional Photo Araba plates before joining the Storage catalogue."""
from hashlib import sha256
import json
from pathlib import Path
import re


def partition(out, catalog):
    manifest = Path(__file__).resolve().parents[1] / "editorial/photo-edition.json"
    records = json.loads(manifest.read_text())
    photos = {p["id"]: p for p in catalog["photos"]}
    if len(photos) != len(catalog["photos"]) or not records.keys() <= photos.keys():
        raise ValueError("Incomplete or duplicate photograph")
    extra = []
    media = set()
    for slug, row in records.items():
        p = photos.pop(slug)
        if not re.fullmatch(r"[a-z0-9-]+", slug) or (
            row["archive"] != p["archive"] or row["credit"] != p["author"]
            or row["reference"] != p["ref"] or row["media"] in media
            or row["source"] != "https://photo.araba.eus/s/photoaraba/item/"+str(p["archive"])
            or row["license"] != "CC BY-NC-SA 4.0" or not row["collection"]
            or not row["reference"].startswith(row["archiveReference"])
        ):
            raise ValueError("Check archive metadata for "+slug)
        media.add(row["media"])
        for folder, digest in (("photos", "sha256"), ("mini", "thumbnail")):
            path = f"city/{folder}/{slug}.webp"
            data = (out / path).read_bytes()
            if data[8:12] != b"WEBP" or sha256(data).hexdigest() != row[digest]:
                raise ValueError("Unreviewed plate "+path)
            if folder == "photos":
                extra.append(dict(row, path=path, bytes=len(data), format="WebP"))
    return photos, extra

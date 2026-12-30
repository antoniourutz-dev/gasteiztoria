"""Verify published photographs against the reviewed Photo Araba records in Oposik."""
from hashlib import sha256
import json
import re
from pathlib import Path

from build_calendar import fetch

VERSION = "photo-refs-01"


def apply_references(out, rows):
    path = out / "city/photos.json"
    catalog = json.loads(path.read_text())
    from photo_edition import partition
    photos, extra = partition(out, catalog)
    if len(rows) != len(photos) or len(photos) + len(extra) != len(catalog["photos"]) or set(photos) != {r["slug"] for r in rows}:
        raise ValueError("Incomplete photograph references")
    for row in rows:
        key = row["slug"]
        photo = photos[key]
        if not re.fullmatch(r"[a-z0-9-]+", key) or photo["archive"] != row["archive"]:
            raise ValueError("Wrong archive record")
        image = out / "city/photos" / (key + ".webp")
        if sha256(image.read_bytes()).hexdigest() != row["checksum"]:
            raise ValueError("Photo changed since review: " + key)
        if not (1 <= row["frame"] <= row["total"]) or not re.fullmatch(
            r"[a-zA-Z0-9_-]+\.[Jj][Pp][Ee]?[Gg]", row["source"]
        ) or not row["ref"] or any(c in row["ref"] for c in "<>"):
            raise ValueError("Invalid archive reference")
        photo["ref"] = row["ref"]
        if row["total"] > 1:
            photo["archiveFrame"] = f'{row["frame"]} / {row["total"]}'
    path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2)+"\n")

    # Keep the original license and the link to the collection. The frame number
    # is its position in the archive viewer, distinct from a catalogue reference.
    for name, old, new in [
        ("archive.js", "make('div',p.ref)",
         "make('div',p.ref+(p.archiveFrame?' · '+tr('Imagen ','Irudia ')+p.archiveFrame:''))"),
        ("atlas-02.html", "+p.raw.ref))",
         "+p.raw.ref+(p.raw.archiveFrame?' · '+t('Imagen ','Irudia ')+p.raw.archiveFrame:'')))")
    ]:
        file = out / name
        code = file.read_text()
        if code.count(old) != 1:
            raise ValueError("Review archive credit in " + name)
        file.write_text(code.replace(old, new))
    print("Oposik", VERSION, len(rows), "photographic references verified")


if __name__ == "__main__":
    apply_references(Path("site-output"), fetch("gasteiz_photo_references", VERSION))

#!/usr/bin/env python3
"""Automatic integrity validator for Gasteiztoria.

Checks JS syntax, EU/ES translation parity, JSON schemas, photo/tile assets,
size budgets, and CREDITOS.md parity before publishing.
"""

from __future__ import annotations

import glob
import json
import os
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
ERRORS: list[str] = []
WARNINGS: list[str] = []


def err(msg: str) -> None:
    ERRORS.append(msg)


def warn(msg: str) -> None:
    WARNINGS.append(msg)


def webp_size(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()[:64]
    if data[12:16] == b"VP8 ":
        w, h = struct.unpack("<HH", data[26:30])
        return w & 0x3FFF, h & 0x3FFF
    if data[12:16] == b"VP8L":
        b0, b1, b2, b3 = data[21:25]
        w = 1 + (((b1 & 0x3F) << 8) | b0)
        h = 1 + (((b3 & 0xF) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
        return w, h
    if data[12:16] == b"VP8X":
        w = 1 + int.from_bytes(data[24:27], "little")
        h = 1 + int.from_bytes(data[27:30], "little")
        return w, h
    return None


def check_js_syntax() -> None:
    if not shutil.which("node"):
        warn("node not found; skipping JS syntax check")
        return
    for name in ("app.js", "city.js"):
        res = subprocess.run(["node", "--check", str(DIST / name)], capture_output=True, text=True)
        if res.returncode != 0:
            err(f"JS syntax error in dist/{name}: {res.stderr.strip()}")


def check_json_files() -> None:
    for jf in [ROOT / "vercel.json", DIST / "cuadernos.json", *sorted((DIST / "city").glob("*.json"))]:
        try:
            json.loads(jf.read_text(encoding="utf-8"))
        except Exception as exc:
            err(f"Invalid JSON in {jf.relative_to(ROOT)}: {exc}")


def check_translations() -> None:
    # index.html <-> app.js
    idx = (DIST / "index.html").read_text(encoding="utf-8")
    appjs = (DIST / "app.js").read_text(encoding="utf-8")
    data_t = set(re.findall(r'data-t="([^"]+)"', idx))
    data_label = set(re.findall(r'data-label="([^"]+)"', idx))
    app_es = set(re.findall(r'(?:[\{,]\s*)([A-Za-z0-9_]+)\s*:', appjs.split("const initial")[0]))
    for k in sorted(data_t - app_es):
        err(f"index.html data-t='{k}' missing in dist/app.js es dictionary")
    for k in sorted(data_label - app_es):
        err(f"index.html data-label='{k}' missing in dist/app.js es dictionary")

    # mapa.html <-> city.js
    mapa = (DIST / "mapa.html").read_text(encoding="utf-8")
    cityjs = (DIST / "city.js").read_text(encoding="utf-8")
    data_l = set(re.findall(r'data-l="([^"]+)"', mapa))
    es_keys = set(re.findall(r'(?:[\{,]\s*)["\']?([A-Za-z0-9_]+)["\']?\s*:', cityjs.split("const eu=")[0]))
    m23 = re.search(r"Object\.assign\(es,(\{.*?\})\);", cityjs.split("const eu=")[1])
    if m23:
        es_keys |= set(json.loads(m23.group(1)).keys())
    for k in sorted(data_l - es_keys):
        err(f"mapa.html data-l='{k}' missing in dist/city.js es dictionary")

    # data-hist-label <-> histWords
    hist_labels = set(re.findall(r'data-hist-label="([^"]+)"', mapa))
    m_hist = re.search(r"const histWords=\{(.*?)\n\};", cityjs, re.S)
    if m_hist:
        for lang_key in ("es", "eu"):
            m_lang = re.search(rf"{lang_key}:\{{(.*?)\n", m_hist.group(1))
            if m_lang:
                keys = set(re.findall(r'(?:[\{,]\s*)([A-Za-z0-9_]+)\s*:', "{" + m_lang.group(1)))
                for k in sorted(hist_labels - keys):
                    err(f"mapa.html data-hist-label='{k}' missing in histWords.{lang_key}")


def check_history_layers() -> set[str]:
    hl = json.loads((DIST / "city" / "history-layers.json").read_text(encoding="utf-8"))
    sources = hl.get("sources", {})
    feat_ids: set[str] = set()
    for p in hl.get("phases", []):
        for f in p.get("features", []):
            fid = f.get("id", "<missing>")
            if fid in feat_ids:
                err(f"Duplicate feature id '{fid}' in history-layers.json")
            feat_ids.add(fid)
            for req in ("id", "name", "period", "kind", "category", "anchor", "desc", "context", "look", "source"):
                if req not in f:
                    err(f"Feature '{fid}' missing required field '{req}'")
            for biling in ("name", "period", "desc", "context", "look"):
                val = f.get(biling, {})
                if not val.get("es") or not val.get("eu"):
                    err(f"Feature '{fid}' missing EU/ES text in '{biling}'")
            if f.get("source") not in sources:
                err(f"Feature '{fid}' references unknown source '{f.get('source')}'")
            if f.get("source2") and f["source2"] not in sources:
                err(f"Feature '{fid}' references unknown source2 '{f.get('source2')}'")
            ax, ay = f.get("anchor", (-1, -1))
            if not (0 <= ax <= 1 and 0 <= ay <= 1):
                err(f"Feature '{fid}' has out-of-range anchor [{ax}, {ay}]")
    return feat_ids


def check_photos(feat_ids: set[str]) -> None:
    pdata = json.loads((DIST / "city" / "photos.json").read_text(encoding="utf-8"))
    areas = pdata.get("areas", {})
    photos = pdata.get("photos", [])
    feat_photos = pdata.get("featurePhotos", {})
    photo_ids = {p["id"] for p in photos}

    # Check every photo metadata & file
    for p in photos:
        pid = p["id"]
        grp = p.get("group")
        if not grp:
            err(f"Photo '{pid}' is missing explicit 'group' field")
        elif grp != "centro" and grp not in areas:
            err(f"Photo '{pid}' group '{grp}' missing from photos.json areas")
        for biling in ("date", "title", "caption", "precision"):
            val = p.get(biling, {})
            if not val.get("es") or not val.get("eu"):
                err(f"Photo '{pid}' missing EU/ES text in '{biling}'")
        if p.get("related") and p["related"] not in photo_ids:
            err(f"Photo '{pid}' has broken related link '{p['related']}'")
        img = DIST / "city" / "photos" / f"{pid}.webp"
        if not img.exists():
            err(f"Photo image missing on disk: {img.relative_to(ROOT)}")
        elif img.stat().st_size > 600 * 1024:
            warn(f"Photo '{pid}.webp' exceeds 600 KB ({img.stat().st_size / 1024:.0f} KB)")

    # Check orphan files in dist/city/photos
    disk_files = list((DIST / "city" / "photos").iterdir())
    for df in disk_files:
        if df.suffix != ".webp":
            err(f"Non-WebP file in dist/city/photos/: {df.name}")
        elif df.stem not in photo_ids:
            err(f"Orphan photo file not in photos.json: {df.name}")

    # Check featurePhotos links
    for fid, pids in feat_photos.items():
        if fid not in feat_ids:
            err(f"featurePhotos references unknown feature id '{fid}'")
        for pid in pids:
            if pid not in photo_ids:
                err(f"featurePhotos['{fid}'] references unknown photo id '{pid}'")

    # Check CREDITOS.md parity
    cred = (ROOT / "CREDITOS.md").read_text(encoding="utf-8")
    cred_ids = set(re.findall(r"`([a-z0-9-]+)\.(?:webp|jpg)`", cred))
    for pid in sorted(photo_ids - cred_ids):
        err(f"Photo '{pid}' missing from CREDITOS.md")
    for cid in sorted(cred_ids - photo_ids):
        err(f"CREDITOS.md lists unknown photo '{cid}'")


def check_thumbnails() -> None:
    photos = {p.name for p in (DIST / "city/photos").glob("*.webp")}
    minis = {p.name for p in (DIST / "city/mini").glob("*.webp")}
    for name in sorted(photos - minis):
        err(f"Missing light copy for {name}; run scripts/build_thumbnails.py")
    for name in sorted(minis - photos):
        err(f"Light copy without photo: {name}")


def check_map_assets() -> None:
    cityjs = (DIST / "city.js").read_text(encoding="utf-8")
    m_dates = re.search(r"const dates=(\[.*?\]);", cityjs)
    m_nodet = re.search(r"const noDetailTiles=new Set\((\[.*?\])\);", cityjs)
    dates = json.loads(m_dates.group(1)) if m_dates else []
    no_det = set(json.loads(m_nodet.group(1).replace("'", '"'))) if m_nodet else set()

    for d in [*dates, "minuta-mtn"]:
        if not (DIST / "city" / f"{d}.webp").exists():
            err(f"Missing base map image: dist/city/{d}.webp")
        if d not in no_det:
            ddir = DIST / "city" / "detail" / d
            if not ddir.is_dir() or len(list(ddir.glob("*.webp"))) != 25:
                err(f"Incomplete detail tile folder (expected 25 WebPs): dist/city/detail/{d}")

    # Check timeline sprite dimensions against dates count (7 cols, 350x340 per frame)
    sprite = DIST / "city" / "timeline-preview-pnoa.webp"
    if not sprite.exists():
        err("Missing timeline sprite: dist/city/timeline-preview-pnoa.webp")
    else:
        dims = webp_size(sprite)
        rows = (len(dates) + 6) // 7
        if dims and (dims[0] < 7 * 350 or dims[1] < rows * 340):
            err(f"Timeline sprite {dims} too small for {len(dates)} dates")

    if not (DIST / "favicon.svg").exists():
        err("Missing dist/favicon.svg")


def _require_bilingual(obj: dict, field: str, ctx: str) -> None:
    val = obj.get(field)
    if not isinstance(val, dict) or not val.get("eu") or not val.get("es"):
        err(f"{ctx} missing EU/ES text in '{field}'")


def check_cuadernos() -> None:
    cpath = DIST / "cuadernos.json"
    if not cpath.exists():
        err("Missing dist/cuadernos.json")
        return
    data = json.loads(cpath.read_text(encoding="utf-8"))

    for ch in data.get("chapters", []):
        cid = ch.get("id", "<missing>")
        if ch.get("status") not in ("available", "planned"):
            err(f"cuadernos.json chapter '{cid}' has invalid status '{ch.get('status')}'")
        for f in ("kind", "title", "period", "summary"):
            _require_bilingual(ch, f, f"cuadernos.json chapter '{cid}'")

    for layer in data.get("atlasLayers", []):
        lid = layer.get("id", "<missing>")
        st = layer.get("status")
        if st not in ("available", "planned"):
            err(f"cuadernos.json atlasLayer '{lid}' has invalid status '{st}'")
        for f in ("label", "heading", "summary", "cartographicContext"):
            _require_bilingual(layer, f, f"cuadernos.json atlasLayer '{lid}'")
        if st == "available":
            img = layer.get("image")
            if not img or not (DIST / img).exists():
                err(f"cuadernos.json available layer '{lid}' missing image: {img}")

    jumps = data.get("urbanJumps", [])
    if len(jumps) != 3:
        err(f"cuadernos.json expected 3 urbanJumps, found {len(jumps)}")
    for j in jumps:
        jid = j.get("id", "<missing>")
        for f in ("period", "title", "summary"):
            _require_bilingual(j, f, f"cuadernos.json urbanJump '{jid}'")
        for lnk in j.get("links", []):
            _require_bilingual(lnk, "label", f"cuadernos.json urbanJump '{jid}' link")

    stops = data.get("route", {}).get("stops", [])
    if not stops:
        err("cuadernos.json route.stops is empty")
    for s in stops:
        sid = s.get("id", "<missing>")
        for f in ("name", "title", "story", "look"):
            _require_bilingual(s, f, f"cuadernos.json stop '{sid}'")
        dd = s.get("deepDive", {})
        for f in ("socioHistorical", "cartographic"):
            _require_bilingual(dd, f, f"cuadernos.json stop '{sid}' deepDive")
        photos = s.get("photos", [])
        if not photos:
            err(f"cuadernos.json stop '{sid}' has no photos")
        for p in photos:
            pid = p.get("id", "<missing>")
            for f in ("title", "year", "archive", "cameraNote"):
                _require_bilingual(p, f, f"cuadernos.json stop '{sid}' photo '{pid}'")
            for req in ("author", "signature", "license", "imageUrl"):
                if not p.get(req):
                    err(f"cuadernos.json stop '{sid}' photo '{pid}' missing '{req}'")
            img_url = p.get("imageUrl", "")
            if img_url and not img_url.startswith("TODO:") and not (DIST / img_url).exists():
                err(f"cuadernos.json stop '{sid}' photo '{pid}' image missing on disk: dist/{img_url}")

    s1181 = data.get("story1181", {}).get("deepDive", {})
    for f in ("socioHistorical", "cartographic"):
        _require_bilingual(s1181, f, "cuadernos.json story1181 deepDive")


def main() -> int:
    check_js_syntax()
    check_json_files()
    check_translations()
    check_cuadernos()
    feat_ids = check_history_layers()
    check_photos(feat_ids)
    check_thumbnails()
    check_map_assets()

    for w in WARNINGS:
        print(f"WARN: {w}")
    for e in ERRORS:
        print(f"ERROR: {e}")

    if ERRORS:
        print(f"\nValidation FAILED ({len(ERRORS)} errors, {len(WARNINGS)} warnings)")
        return 1
    print(f"Validation OK (0 errors, {len(WARNINGS)} warnings)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

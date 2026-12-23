"""Install the street engine alongside the existing historical atlas."""
import math
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "mundo3d"

def atlas_survey(output, target, city, survey):
    """Match the two coordinate frames once at build time. Never use address guesses."""
    raw = (output / "3d-data-v1.js").read_text(encoding="utf-8")
    buildings = json.JSONDecoder().raw_decode(raw.split("const G=", 1)[1])[0]["B"]
    def project(x, z):
        x, z = x + 4440.64953, z + 4755.55376
        d = 9314.800627 * 9015.963936 + 35.080565 * 35.992569
        return (((9015.963936 * x - 35.080565 * z) / d - .48) * 9300,
                ((35.992569 * x + 9314.800627 * z) / d - .53) * 9040)
    index = {}
    for item in buildings:
        key = (math.floor(item[1]), math.floor(item[2]))
        index.setdefault(key, []).append(item)
    result = {}
    for block in city["B"]:
        x, z = project(block["x"], block["z"])
        options = [b for dx in (-1, 0, 1) for dz in (-1, 0, 1)
                   for b in index.get((math.floor(x)+dx, math.floor(z)+dz), ())
                   if math.hypot(x-b[1], z-b[2]) < .35]
        if len(options) != 1:
            continue
        _, _, _, area, key, vertices, count, *_ = options[0]
        p = block["p"]
        plan_area = abs(sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:]+p[:1]))) / 2
        if key in result or abs(area-plan_area) > max(6, plan_area*.12):
            continue
        facades = {}
        for edge, portals in block["f"]:
            if not portals:
                continue
            start = project(*p[edge])
            end = project(*p[(edge+1) % len(p)])
            for j in range(count):
                v, w = vertices[j], vertices[(j+1) % count]
                forward = math.dist(v, start)+math.dist(w, end)
                backward = math.dist(v, end)+math.dist(w, start)
                if min(forward, backward) > 1.5:
                    continue
                entries = []
                for along, number in portals:
                    u = city["U"][number]
                    if u["s"] == "revisar" or u["i"] != block["i"]:
                        continue
                    rec = survey.get(str(u["id"]), {})
                    rows, paint = u.get("manual", [rec.get("upper", []), rec.get("paint")])[:2]
                    if rec.get("reading"):
                        rows, _, paint = rec["reading"][:3]
                    date, _, cornice = u["d"][:3]
                    reverse = backward < forward
                    if reverse:
                        rows = [r[::-1] for r in rows]
                    entries.append([round(1-along if reverse else along, 3), date, cornice, rows, paint])
                if entries:
                    facades[j] = sorted(entries, key=lambda a: a[0])
                break
        result[key] = [block["h"], block["top"], facades]
    if len(result) < 800:
        raise ValueError("Revisar el registro geográfico del atlas")
    print("Atlas ·", len(result), "plantas coincidentes ·",
          sum(len(r) for b in result.values() for r in b[2].values()), "lecturas de portal")
    (target / "data/atlas.json").write_text(json.dumps(result, separators=(",", ":")))


def public_data(resource):
    # Audio is licensed for listening. The street engine only needs scene cues.
    name = resource.name
    if name not in {"episodes.json", "almendra.json", "defensa.json", "tours.json"}:
        return resource.read_text(encoding="utf-8")
    if name == "episodes.json":
        from build_front import episodes, AUDIO
        data = [dict(id=e["id"], title=e["title"], duration=e["duration"],
                     available=bool(AUDIO["episodes"][f"episodes/{e['id']:02d}.mp3"]),
                     cues=[part[2] for part in e["parts"]]) for e in episodes()]
        return json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    data = json.loads(resource.read_text(encoding="utf-8"))
    if name == "tours.json":
        for tour in data:
            for stop in tour["stops"]:
                stop.pop("text", None)
    else:
        for stop in [data["presentacion"], *data["paradas"]]:
            stop.pop("guion", None)
            stop.pop("palabras", None)
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def publish(output):
    page = output / "3d.html"
    html = page.read_text(encoding="utf-8")
    if 'src="/podcast.mjs' not in html:
        # Standalone viewer builds use the same stream and controls.
        from build_front import publish_catalogue, PLAYER
        publish_catalogue(output)
        for name in ('podcast.css','podcast.mjs','listening.mjs'):
            shutil.copyfile(ROOT/'dist'/name, output/name)
        html = html.replace('</head>',PLAYER+'</head>',1)
    target = output / "3d-assets" / "paseo"
    web = WORLD / "web"
    marker = "<!-- gasteiztoria:paseo -->"
    if marker not in html or "window.GT.ready" not in html:
        raise ValueError("El atlas carece del punto de entrada para el paseo")
    # Vercel keeps /3d-assets immutable. Each build gets a content-addressed URL.
    signature = hashlib.sha256(Path(__file__).read_bytes())
    for f in sorted(WORLD.rglob("*")):
        if f.is_file() and f.suffix != ".pack":
            signature.update(f.relative_to(WORLD).as_posix().encode())
            signature.update(f.read_bytes())
    version = "paseo-" + signature.hexdigest()[:12]
    target = target.with_name(version)
    def versioned(text):
        return text.replace("/3d-assets/paseo/", "/3d-assets/" + version + "/")
    fragment = (web / "paseo.html").read_text(encoding="utf-8")
    page.write_text(versioned(html.replace(marker, fragment)), encoding="utf-8")
    shutil.copytree(web, target, ignore=shutil.ignore_patterns("paseo.html", "*.json", "*.mjs", "*.css"), dirs_exist_ok=True)
    for resource in web.rglob("*"):
        if resource.suffix in {".json", ".mjs", ".css"}:
            (target / resource.relative_to(web)).write_text(versioned(public_data(resource)),encoding="utf-8")
    engine = WORLD / "engine"
    modules = json.loads((engine / "order.json").read_text())
    source = "\n;\n".join((engine / (m + ".js")).read_text(encoding="utf-8") for m in modules)
    (target / "world.mjs").write_text(versioned(source), encoding="utf-8")
    bundle = json.loads((WORLD / "packs.json").read_text())
    seen = set()
    for name, digest in bundle.items():
        path = WORLD / "packs" / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(name)
        with zipfile.ZipFile(path) as pack:
            for info in pack.infolist():
                key = PurePosixPath(info.filename)
                if key.is_absolute() or ".." in key.parts or key in seen or "\\" in info.filename:
                    raise ValueError(info.filename)
                if key.suffix not in {".bin",".jpg",".jpeg",".webp",".png",".wasm",".avif"}:
                    raise ValueError(info.filename)
                seen.add(key)
                asset = target / "assets" / key
                asset.parent.mkdir(exist_ok=True, parents=True)
                asset.write_bytes(pack.read(info))
    city = json.loads((web/"data/city.json").read_text(encoding="utf-8"))
    units = city["U"]
    survey = json.loads((web/"data/survey.json").read_text(encoding="utf-8"))
    atlas_survey(output, target, city, survey)
    if set(survey) != {str(u["id"]) for u in units} or len(survey) != len(units):
        raise ValueError("El inventario no coincide con las fichas del casco")
    for unit in units:
        row = survey[str(unit["id"])]
        if "upper" in row:
            if unit.get("manual") or not (row.get("drawing") and row.get("photo")):
                raise ValueError(f"Lectura repetida o sin fuentes en {unit['id']}")
            if (not row["upper"] or any(not r or set(r)-set("BVM") for r in row["upper"])
                    or not row.get("lower") or set(row["lower"])-set("DWSAG")):
                raise ValueError(f"Composición inválida en {unit['id']}")
    # The gallery and the street use the same portal inventory.
    for unit in units:
        row=survey[str(unit["id"])]
        reading=row.get("reading")
        if sum(map(bool,[reading, row.get("upper"), unit.get("manual")])) != 1:
            raise ValueError(f"Lectura ausente o duplicada en {unit['id']}")
        if reading:
            rows, ground, paint, finish, status=reading
            if (any(not r or set(r)-set("BVM") for r in rows) or set(ground)-set("DWSAG")
                or (not row.get("photo"))!=(status=="d") or (not row.get("drawing"))!=(status=="f")
                or status not in {"d","f","i","p","l"} or not 0<=paint<=0xffffff):
                raise ValueError(f"Ficha incompleta o incoherente {unit['id']}")
    stops = json.loads((web/"data/almendra.json").read_text(encoding="utf-8"))
    tracks = (web/"src/voice.mjs").read_text()
    if 'episodes/' in tracks or 'episodes-' in tracks or 'leyends/' in tracks:
        raise ValueError('Las locuciones de los freetours deben estar separadas')
    if [p["era_idx"] for p in stops["paradas"]] != [0,2,3,4,5,6,7,9,10,14]:
        raise ValueError("Secuencia de épocas incorrecta")
    sequence = [stops["presentacion"], *stops["paradas"]]
    if [p["n"] for p in stops["paradas"]] != list(range(1,11)):
        raise ValueError("Numeración de paradas incorrecta")
    if len({s["audio"] for s in sequence}) != len(sequence):
        raise ValueError("Pista repetida")
    for step in sequence:
        if not step.get("guion", "").strip():
            raise ValueError("Falta la transcripción de " + step["nombre"])
        if "almendra/" + Path(step["audio"]).name not in tracks:
            raise ValueError(step["audio"])
    defence = json.loads((web/"data/defensa.json").read_text(encoding="utf-8"))
    points = [defence["presentacion"], *defence["paradas"]]
    if [p["era_idx"] for p in points[1:]] != [2,3,2,4,6,6,14]:
        raise ValueError("Épocas de la segunda ruta")
    if len(set(p['audio'] for p in points)) != 8:
        raise ValueError("Se requieren ocho audios distintos")
    for number, p in enumerate(points):
        if number>1 and (not p.get("via") or not all(
                isinstance(v, list) and len(v)==2 and all(math.isfinite(x) for x in v)
                for v in p["via"])):
            raise ValueError("Recorrido del atlas incompleto")
        if (p["n"] != number or not p["guion"].strip() or p["duracion_s"] <= 0
            or "defensa/" + p["audio"] not in tracks
            or (number and not all(isinstance(p[key], (float,int)) for key in ["x","z","cam"]))):
            raise ValueError("Parada de Defensa incompleta")
    print(f"Gasteiztoria 3D · {len(seen)} recursos, {len(modules)} módulos, 10 + 7 paradas")

if __name__ == "__main__":
    publish(Path(sys.argv[1]))

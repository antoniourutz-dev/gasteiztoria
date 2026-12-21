"""Install the street engine alongside the existing historical atlas."""
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "mundo3d"

def publish(output):
    page = output / "3d.html"
    html = page.read_text(encoding="utf-8")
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
    shutil.copytree(web, target, ignore=shutil.ignore_patterns("paseo.html"), dirs_exist_ok=True)
    for resource in web.rglob("*"):
        if resource.suffix in {".json", ".mjs", ".css"}:
            (target / resource.relative_to(web)).write_text(versioned(resource.read_text(encoding="utf-8")),encoding="utf-8")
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
    units = json.loads((web/"data/city.json").read_text(encoding="utf-8"))["U"]
    survey = json.loads((web/"data/survey.json").read_text(encoding="utf-8"))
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
    print(f"Gasteiztoria 3D · {len(seen)} recursos, {len(modules)} módulos, 10 paradas")

if __name__ == "__main__":
    publish(Path(sys.argv[1]))

"""Publish the measured city and its worker for the 3D atlas. The four source GLB series stay in staging."""
import array
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zlib

from build_records import model_url

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'laboratorio3d'
WEB = ROOT / 'mundo3d' / 'web'


def inside(x, z, ring):
    hit = False
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a:
            hit = not hit
    return hit


def centre(ring):
    # Area centroid. Falls back to the mean of the vertices on degenerate outlines.
    x0, z0 = ring[0]
    total = x = z = 0
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        a, b, c, d = a - x0, b - z0, c - x0, d - z0
        k = a * d - c * b
        total, x, z = total + k, x + (a + c) * k, z + (b + d) * k
    if abs(total) < .5:
        return [sum(v) / len(ring) for v in zip(*ring)]
    return x / total / 3 + x0, z / total / 3 + z0


def census():
    """Outline and year of every building in entorno.bin, the city beyond the surveyed centre."""
    raw = zlib.decompress((LAB / 'entorno.bin').read_bytes())
    size = int.from_bytes(raw[:4], 'little')
    head, at = json.loads(raw[4:4 + size]), 4 + size

    def take(kind, count):
        nonlocal at
        values = array.array(kind, raw[at:at + count * array.array(kind).itemsize])
        at += count * values.itemsize
        return values
    n, rings, steps = head['n'], head['anillos'], head['puntos'] - head['anillos']
    start = take('i', rings * 2)
    solids = head['cuerpos']
    years = [take('h', n) for _ in range(2)][1]
    take('h', solids * 2)
    length = take('H', rings)
    pieces = [take('B', n) for _ in range(4)][3]
    parts = [take('B', solids) for _ in range(2)][1]
    deltas = []
    for _ in range(2):
        low, high = take('B', steps), take('b', steps)
        deltas.append([v | h << 8 for v, h in zip(low, high)])
    assert at == len(raw)
    ring = step = 0
    each = (year for year, count in zip(years, pieces) for _ in range(count))
    for year, count in zip(each, parts):
        x, z = start[ring * 2:ring * 2 + 2]
        points = [(x / 10, z / 10)]
        for k in range(step, step + length[ring] - 1):
            x, z = x + deltas[0][k], z + deltas[1][k]
            points.append((x / 10, z / 10))
        step += sum(length[ring:ring + count]) - count
        ring += count
        yield points, year


def cadastre():
    """Year of the measured building standing on each outline of the historical atlas."""
    raw = (ROOT / 'dist/3d-data-v1.js').read_text().split('const G=', 1)[1]
    outlines = json.JSONDecoder().raw_decode(raw)[0]['B']
    city = json.loads((WEB / 'data/city.json').read_text())
    (a, b), (c, d), (e, f) = city['matrix']
    east, north = city['origin']
    source = json.loads(zlib.decompress(base64.b64decode((LAB / 'ciudad.deflate64').read_text())))
    cells = {}

    def store(ring, year):
        row = (ring, centre(ring), year)
        xs, zs = zip(*ring)
        for i in range(int(min(xs) // 40), int(max(xs) // 40) + 1):
            for j in range(int(min(zs) // 40), int(max(zs) // 40) + 1):
                cells.setdefault((i, j), []).append(row)
    for _, _, year, _, _, blocks in source['edificios']:
        for block in blocks:
            flat = block[0][0]
            ring = [(x / 10, z / 10) for x, z in zip(flat[::2], flat[1::2])]
            store(ring, year or 2026)
    # Fuera del levantamiento el año va en negativo: el atlas no supone allí una casa anterior.
    for ring, year in census():
        store(ring, -(year or 2026))
    result = {}
    for _, x, z, area, key, points, count, *_ in outlines:
        ring = []
        for px, pz in points[:count]:
            u, v = .48 + px / 9300, .53 + pz / 9040
            ring.append((a*u + c*v + e + east - 526750, b*u + d*v + f + 4743800 - north))
        mid = centre(ring)
        found = []
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for other, point, year in cells.get((int(mid[0] // 40) + i, int(mid[1] // 40) + j), ()):
                    if inside(*mid, other) or inside(*point, ring):
                        found.append(year)
        if found:
            surveyed = [year for year in found if year > 0]
            result[key] = min(surveyed) if surveyed else max(found)
    if len(result) < 1700:
        raise ValueError(f'Revisar el cruce con el catastro: {len(result)}')
    return result


def dated():
    """Outlines, heights and years behind the century-by-century model of the old town."""
    source = json.loads(zlib.decompress(base64.b64decode((LAB / 'ciudad.deflate64').read_text())))
    monuments = [r for r in json.loads((LAB / 'hitos.json').read_text()) if r.get('obra')]
    def monument(ref):
        # Los edificios con modelo propio no se dibujan dos veces.
        return next((r['obra'][0] for r in monuments if ref in (r.get('refs') or ())
                     or any(ref.startswith(p) for p in r.get('prefijos') or ())), 0)
    rows = [[ref[4:], year, monument(ref[4:]), [[b[0], b[1], b[2], b[3], b[4], b[5], b[7]] for b in blocks]]
            for ref, _, year, _, _, blocks in source['edificios']]
    streets = json.loads((LAB / 'calles.json').read_text())
    return json.dumps(dict(edificios=rows, singulares={r['id']: r['obra'] for r in monuments}, calles=dict(vias=streets['vias']), arboles=source['arboles']),
                      separators=(',', ':')).encode()


def outlines():
    raw = (ROOT / 'dist/3d-data-v1.js').read_text().split('const G=', 1)[1]
    data = json.JSONDecoder().raw_decode(raw)[0]
    return json.dumps({key: data[key] for key in ('west', 'east')}, separators=(',', ':')).encode()


def publish(output):
    page = output / '3d.html'
    html = page.read_text()
    if not re.search(r'src="/3d-assets/paseo-[0-9a-f]{12}/app.mjs"', html) or '/3d-assets/ciudad/' not in html:
        raise ValueError('Ejecutar build_world antes de build_city')
    with tempfile.TemporaryDirectory() as temp:
        stage = Path(temp)
        subprocess.run(['sh', LAB / 'build.sh', stage], check=True)
        subprocess.run(['node', LAB / 'verificar.mjs', stage / 'tiles'], check=True)
        files = {f.name: f.read_bytes() for f in stage.iterdir() if f.is_file()}
        files.update({'piel/' + f.name: f.read_bytes() for f in (stage / 'piel').iterdir()})
        for f in (stage / 'tiles').iterdir():
            if f.is_file() and f.suffix in ('.z', '.json'):
                files['tiles/' + (f.stem + '.bin' if f.suffix == '.z' else f.name)] = f.read_bytes()
        if sum(k.startswith('tiles/') and k.endswith('.bin') and 'malla-' not in k for k in files) != 14:
            raise ValueError('Faltan sectores o monumentos')
        years = cadastre()
        files['casco.json'] = dated()
        files['lineas.json'] = outlines()
        files['catastro.json'] = json.dumps(years, separators=(',', ':')).encode()
    signature = hashlib.sha256()
    for name, data in sorted(files.items()):
        signature.update(name.encode())
        signature.update(hashlib.sha256(data).digest())
    base = '3d-assets/ciudad-' + signature.hexdigest()[:16]
    for name, data in files.items():
        dest = output / base / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    walk = re.search(r'/3d-assets/paseo-[0-9a-f]{12}/', html)[0]
    pages = [page, *(output / model_url('casco', lang).lstrip('/') for lang in ('es', 'eu'))]
    for file in pages:
        file = file.with_name(file.name.removesuffix('.html') + '.html')
        text = file.read_text()
        if '/3d-assets/ciudad/' not in text:
            raise ValueError(f'{file.name} no carga el motor de la ciudad')
        file.write_text(text.replace('/3d-assets/ciudad/', f'/{base}/').replace('/3d-assets/paseo/', walk))
    print(base, len(files), 'archivos,', sum(map(len, files.values())), 'bytes ·', len(years), 'contornos con edificio medido')


if __name__ == '__main__':
    publish(Path(sys.argv[1]))

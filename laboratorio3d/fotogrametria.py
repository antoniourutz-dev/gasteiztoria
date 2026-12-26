"""Índice de la malla fotogramétrica de Vitoria-Gasteiz (vuelo de 2026) que publica geoEuskadi como 3D Tiles.

Uso: python3 fotogrametria.py directorio-de-datos
Recorre el árbol del servicio y escribe fotogrametria.json: de cada tesela, su dirección, la tesela que la contiene y su caja
en metros. Descarga además las teselas que viajan con la web: L6 en toda la ciudad, L4 donde hay edificios y L3 en el Casco y el
Ensanche. fotogrametria.mjs las comprime.
Fuente: Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi.
"""
import concurrent.futures as cf
import json
import math
import struct
import sys
import time
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

SERVICIO = 'https://www.geo.euskadi.eus/server/rest/services/3d_tiles_VITORIA_2026/3DTilesServer/'
X, Y, Z = 526750, 4743800, 510
# Los niveles intermedios repiten la geometría del siguiente con peor textura: no se usan.
NIVELES = (6, 4, 3, 2)
HERE = Path(__file__).resolve().parent


def pedir(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except OSError:
            if i == 4:
                raise
            time.sleep(1 + i)


def crs(node):
    return node.get('extensions', {}).get('ESRI_crs', {})


def recorrer(node, base, origin, parent, rows, later):
    shift = crs(node).get('transform')
    if shift:
        origin = [origin[i] + shift[12 + i] for i in range(3)]
    uri = (node.get('content') or {}).get('uri', '')
    if '.json' in uri:
        later.append((urllib.parse.urljoin(base, uri), origin, parent))
        return
    if uri:
        path = urllib.parse.urljoin(base, uri)[len(SERVICIO):-4]
        level = int(path[1:path.index('/')])
        if level in NIVELES:
            box = crs(node)['boundingVolume']['box']
            half = [abs(box[3 + i]) + abs(box[6 + i]) + abs(box[9 + i]) for i in range(3)]
            rows[path] = (level, parent, [origin[i] + box[i] for i in range(3)], half, origin)
            parent = path
    for child in node.get('children', []):
        recorrer(child, base, origin, parent, rows, later)


def abrir(entry):
    url, origin, parent = entry
    rows, later = {}, []
    recorrer(json.loads(pedir(url))['root'], url, origin, parent, rows, later)
    return rows, later


def elegir(table):
    """Teselas propias: las que alojan bastantes edificios de entorno.bin, y todas las del centro."""
    raw = zlib.decompress((HERE / 'entorno.bin').read_bytes())
    size = struct.unpack('<I', raw[:4])[0]
    rings = json.loads(raw[4:4 + size])['anillos']
    flat = struct.unpack(f'<{rings * 2}i', raw[4 + size:4 + size + rings * 8])
    points = list(zip(flat[::2], flat[1::2]))
    for i, path in enumerate(table['rutas']):
        x, _, z, w, _, d = table['caja'][i * 6:i * 6 + 6]
        level, far = path[:2], math.hypot(x, z) / 10
        if level == 'L6' or level in ('L4', 'L3') and far < 900 or level == 'L4' and sum(
                abs(p[0] - x) < w and abs(p[1] - z) < d for p in points) >= 30:
            yield path


def main():
    folder = Path(sys.argv[1])
    rows, queue = {}, [(SERVICIO + 'tileset.json', [0, 0, 0], None)]
    with cf.ThreadPoolExecutor(12) as pool:
        while queue:
            found = list(pool.map(abrir, queue))
            queue = []
            for part, later in found:
                rows.update(part)
                # Por debajo de L2 cada tesela tiene su propio índice en el servidor.
                queue += [e for e in later if int(e[0][len(SERVICIO) + 1]) > 2]
        paths = sorted(rows, key=lambda p: (-rows[p][0], p))
        number = {p: i for i, p in enumerate(paths)}
    dm = lambda v: round(v * 10)
    table = dict(servicio=SERVICIO, rutas=paths, padre=[number.get(rows[p][1], -1) for p in paths],
                 # Origen de cada tesela y caja, en decímetros: x al este, z al sur, y sobre la cota de 510 m.
                 origen=[v for p in paths for o in [rows[p][4]] for v in (dm(o[0] - X), dm(o[2] - Z), dm(Y - o[1]))],
                 caja=[v for p in paths for c, h in [rows[p][2:4]] for v in (dm(c[0] - X), dm(c[2] - Z), dm(Y - c[1]), dm(h[0]) + 1, dm(h[2]) + 1, dm(h[1]) + 1)])
    (HERE / 'fotogrametria.json').write_text(json.dumps(table, separators=(',', ':')))
    own = list(elegir(table))

    def bajar(path):
        file = folder / path[:2] / (path.split('/')[-1] + '.glb')
        file.parent.mkdir(parents=True, exist_ok=True)
        if not file.exists():
            file.write_bytes(pedir(SERVICIO + path + '.glb'))
        return file.stat().st_size

    with cf.ThreadPoolExecutor(5) as pool:
        print({n: sum(r[0] == n for r in rows.values()) for n in NIVELES}, len(own), 'teselas propias', sum(pool.map(bajar, own)), 'bytes')


if __name__ == '__main__':
    main()

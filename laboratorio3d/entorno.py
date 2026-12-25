"""Edificios de toda la ciudad fuera del Casco y el Ensanche: planta y año del catastro, altura del LiDAR.

Uso: python3 entorno.py directorio-de-datos
El directorio contiene BU_25830_GML.zip (GeoAraba) y las hojas mds_112_*.zip (2012) y mdt_112_*.zip (2017) de geoEuskadi.
Escribe entorno.bin: cabecera JSON y columnas de números, comprimidas con zlib.
"""
import base64
import json
import math
import sys
import zipfile
import zlib
from collections import Counter
from pathlib import Path

import numpy as np
import shapely as sh
from lxml import etree as xml
from rasterio.features import rasterize
from rasterio.io import MemoryFile
from rasterio.transform import from_origin

X, Y, Z = 526750, 4743800, 510
LADO = 700
HERE = Path(__file__).resolve().parent
USOS = ['', 'residential', 'publicServices', 'industrial', 'office', 'trade', 'ancillary', 'agriculture']


def catastro(path):
    with zipfile.ZipFile(path) as z, z.open('ES.AFA.BU.0159_25830.gml') as stream:
        for _, el in xml.iterparse(stream, events=('end',), tag='{*}Building'):
            rings = [np.array(a.text.split(), float).reshape(-1, 2) for a in el.findall('.//{*}posList')]
            use = el.find('.//{*}CurrentUse/{*}currentUse')
            if rings:
                yield (el.findtext('.//{*}reference'), int((el.findtext('.//{*}dateOfConstruction//{*}anyPoint') or '0')[:4]),
                       int(el.findtext('.//{*}numberOfFloorsAboveGround') or 0),
                       (use.get('{http://www.w3.org/1999/xlink}title') if use is not None else '') or '', rings)
            el.clear()
            while el.getprevious() is not None:
                del el.getparent()[0]


class Relieve:
    """Mosaico de 1 m con las hojas de un mismo modelo."""
    def __init__(self, folder, kind):
        self.x, self.y, self.w, self.h = 522060, 4747060, 10360, 4780
        self.data = np.full((self.h, self.w), np.nan, 'f4')
        for path in sorted(folder.glob(f'{kind}_112_*.zip')):
            with zipfile.ZipFile(path) as z:
                name = next(n for n in z.namelist() if n.endswith('.asc'))
                with MemoryFile(z.read(name), ext='.asc') as mem, mem.open() as r:
                    a = r.read(1).astype('f4')
                    a[a == r.nodata] = np.nan
                    i, j = round(self.y - r.bounds.top), round(r.bounds.left - self.x)
            si, sj = max(0, -i), max(0, -j)
            i, j = max(0, i), max(0, j)
            a = a[si:si + self.h - i, sj:sj + self.w - j]
            view = self.data[i:i + a.shape[0], j:j + a.shape[1]]
            np.copyto(view, a, where=np.isnan(view) & ~np.isnan(a))


def main():
    folder = Path(sys.argv[1])
    old = json.loads(zlib.decompress(base64.b64decode((HERE / 'ciudad.deflate64').read_text())))
    known = {e[0] for e in old['edificios']}
    ground, surface = Relieve(folder, 'mdt'), Relieve(folder, 'mds')
    height = surface.data - ground.data
    rows, count = [], Counter()
    for ref, year, floors, use, rings in catastro(folder / 'BU_25830_GML.zip'):
        if ref in known:
            continue
        shape = sh.make_valid(sh.Polygon(rings[0], [r for r in rings[1:] if len(r) > 3]))
        x, y = shape.representative_point().coords[0]
        # Encuadre de las fotografías aéreas del atlas, con un margen.
        if not (-4350 < x - X < 4750 and -4200 < Y - y < 4650):
            count['fuera'] += 1
            continue
        body = [p for p in getattr(shape, 'geoms', [shape]) if p.geom_type == 'Polygon' and p.area >= 14]
        if not body:
            count['menores'] += 1
            continue
        for p in body:
            a, b, c, d = p.bounds
            i, j = int(ground.y - d) - 1, int(a - ground.x) - 1
            n, m = int(d - b) + 3, int(c - a) + 3
            inside = 0 <= i and i + n < ground.h and 0 <= j and j + m < ground.w
            values = floor = None
            if inside:
                core = p.buffer(-.7)
                mask = rasterize([core if not core.is_empty else p], (n, m), transform=from_origin(ground.x + j, ground.y - i, 1, 1), all_touched=core.is_empty).astype(bool)
                values = height[i:i + n, j:j + m][mask]
                values = values[~np.isnan(values)]
                floor = ground.data[i:i + n, j:j + m][mask]
                floor = floor[~np.isnan(floor)]
            base = float(np.percentile(floor, 20)) if floor is not None and len(floor) else None
            guess = max(1, floors) * (3.1 if use != 'industrial' else 4.2) + .8
            rise, mode = 0, 0
            if values is not None and len(values) >= 6 and 0 < year <= 2011:
                built = values[values > 2.2]
                if len(built) < .45 * len(values) and p.area > 1200:
                    count['abiertos'] += 1  # estadios, patios y recintos sin cubierta
                    continue
                if len(built) >= .45 * len(values):
                    low, mid, top = np.percentile(built, [12, 55, 92])
                    if top < guess + 9 and top > max(2.4, guess * .45):
                        mode, h = 1, float(top)
                        if top - low < 1.1:
                            h = float(mid)
                        elif p.area < 1100 and floors < 10 and use != 'industrial' and top - low < 5.5:
                            rise = min(top - low + .4, 4.2, h * .42)
            if not mode:
                h = guess
            ring = p.simplify(.22)
            if ring.geom_type != 'Polygon' or ring.is_empty:
                ring = p
            box = list(p.minimum_rotated_rectangle.exterior.coords)
            u, v = max(zip(box, box[1:]), key=lambda s: math.dist(*s))
            angle = round(math.atan2(u[0] - v[0], u[1] - v[1]) * 1e4)
            count['lidar' if mode else 'plantas'] += 1
            outline = [np.round((np.array(r.coords)[:-1] - (X, Y)) * (10, -10)).astype(int) for r in [ring.exterior, *(q for q in ring.interiors if sh.Polygon(q).area > 6)]]
            rows.append((math.floor((x - X) / LADO), math.floor((Y - y) / LADO), ref, year, floors, USOS.index(use) if use in USOS else 0,
                         -32768 if base is None else round((base - Z) * 10), round(h * 10), round(rise * 10), angle, mode, outline))
    rows.sort(key=lambda r: r[:3])
    col = lambda k, kind: np.array([r[k] for r in rows], kind).tobytes()
    points = [q for r in rows for q in r[11]]
    first = np.array([p[0] for p in points], 'i4')
    delta = np.concatenate([np.diff(p, axis=0) for p in points]).astype('i2')
    # Los bytes bajos y altos van separados: así comprimen mejor.
    split = lambda a: a.astype('<i2').view('u1').reshape(-1, 2).T.tobytes()
    head = dict(n=len(rows), anillos=len(points), puntos=int(sum(map(len, points))), lado=LADO,
                refs=[r[2] for r in rows])
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-(len(text) + 4) % 4)
    raw = b''.join([len(text).to_bytes(4, 'little'), text, first.tobytes(), col(6, '<i2'), col(7, '<i2'), col(9, '<i2'), col(3, '<i2'),
                    np.array([len(p) for p in points], '<u2').tobytes(), col(4, 'u1'), col(5, 'u1'), col(8, 'u1'), col(10, 'u1'),
                    np.array([len(r[11]) for r in rows], 'u1').tobytes(), split(delta[:, 0]), split(delta[:, 1])])
    (HERE / 'entorno.bin').write_bytes(zlib.compress(raw, 9))
    print(len(rows), dict(count), head['puntos'], len(raw), (HERE / 'entorno.bin').stat().st_size)


if __name__ == '__main__':
    main()

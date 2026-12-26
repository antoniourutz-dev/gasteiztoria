"""Edificios de toda la ciudad fuera del Casco y el Ensanche: planta y año del catastro, volumen medido.

Uso: python3 entorno.py directorio-de-datos
El directorio contiene BU_25830_GML.zip (GeoAraba), las hojas mds_112_*.zip (2012) y mdt_112_*.zip (2017) de geoEuskadi
y mds2026.i16, el modelo de superficies que `mds2026.mjs` saca de la malla fotográfica de 2026.
Cada planta se parte por los saltos de altura que se ven en ese modelo: bajos, torres y patios salen como cuerpos aparte.
Donde no hay medida se estima con las plantas del catastro (modo 0). Modo 1: LiDAR de 2012. Modo 2: malla de 2026.
Escribe entorno.bin: cabecera JSON y columnas de números, comprimidas con zlib.
"""
import base64
import json
import math
import multiprocessing
import sys
import zipfile
import zlib
from collections import Counter
from pathlib import Path

import numpy as np
import shapely as sh
import shapely.affinity as af
from lxml import etree as xml
from rasterio.features import shapes
from rasterio.io import MemoryFile
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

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


class Malla:
    """Superficie de 2026, en decímetros sobre la cota 510 y con un píxel por metro."""
    def __init__(self, path):
        self.x, self.y, self.w, self.h = X - 7700, Y + 4100, 13000, 7700
        a = np.fromfile(path, '<i2').reshape(self.h, self.w).astype('f4')
        a[a == -32768] = np.nan
        # Las cubiertas y el suelo llano quedan unos 0,4 m por encima del LiDAR y del MDT: se descuenta.
        self.data = a / 10 + Z - .4


def sample(model, x, y):
    i, j = np.floor(model.y - y).astype(int), np.floor(x - model.x).astype(int)
    ok = (i >= 0) & (i < model.h) & (j >= 0) & (j < model.w)
    out = np.full(x.shape, np.nan, 'f4')
    out[ok] = model.data[i[ok], j[ok]]
    return out


def turn(p):
    """Ángulo del lado más largo del rectángulo mínimo."""
    box = list(p.minimum_rotated_rectangle.exterior.coords)
    u, v = max(zip(box, box[1:]), key=lambda s: math.dist(*s))
    return math.atan2(v[1] - u[1], v[0] - u[0])


def cells(p, angle):
    """Cuadrícula de 1 m en los ejes del edificio, para que los cuerpos salgan con lados rectos."""
    q = af.rotate(p, -angle, origin=(0, 0), use_radians=True)
    a, b, c, d = q.bounds
    u, v = np.meshgrid(np.arange(a + .5, max(c, a + 1), 1), np.arange(b + .5, max(d, b + 1), 1))
    inside = sh.contains_xy(q, u, v)
    if not inside.any():
        inside[:] = True
    k, s = math.cos(angle), math.sin(angle)
    return (a, b), inside, u * k - v * s, u * s + v * k


def split(p, angle, origin, inside, h):
    """Cuerpos de una planta según los saltos de altura. Devuelve pares (polígono, alturas)."""
    if p.area < 60 or inside.sum() < 40:
        return [(p, h[inside])]
    far = ndimage.distance_transform_edt(np.isnan(h) | ~inside, return_distances=False, return_indices=True)
    smooth = ndimage.median_filter(h[tuple(far)], 3, mode='nearest')
    n, ids = smooth.size, np.arange(smooth.size).reshape(smooth.shape)
    links = [(ids[:, :-1][m], ids[:, 1:][m]) for m in [(abs(np.diff(smooth, axis=1)) < 1) & inside[:, 1:] & inside[:, :-1]]]
    links += [(ids[:-1][m], ids[1:][m]) for m in [(abs(np.diff(smooth, axis=0)) < 1) & inside[1:] & inside[:-1]]]
    a, b = (np.concatenate(k) for k in zip(*links))
    label = connected_components(coo_matrix((np.ones(len(a), 'u1'), (a, b)), (n, n)), False)[1].reshape(smooth.shape)
    size = np.bincount(label[inside], minlength=label.max() + 1)
    big = np.flatnonzero(size >= max(16, .03 * inside.sum()))
    if len(big) < 2:
        return [(p, h[inside])]
    level = {k: float(np.median(smooth[(label == k) & inside])) for k in big}
    # Dos cuerpos con menos de 1,8 m de diferencia cuentan como el mismo.
    group, last, g = {}, None, 0
    for k in sorted(level, key=level.get):
        if last is not None and level[k] - last > 1.8:
            g += 1
        group[k], last = g, level[k]
    if not g:
        return [(p, h[inside])]
    table = np.full(label.max() + 1, -1)
    for k, v in group.items():
        table[k] = v
    zone = np.where(inside, table[label], -1)
    near = ndimage.distance_transform_edt(zone < 0, return_distances=False, return_indices=True)
    zone = ndimage.median_filter(zone[tuple(near)], 3, mode='nearest').astype('i2')
    out = []
    for shape, value in shapes(zone, connectivity=4):
        q = sh.Polygon(shape['coordinates'][0], [r for r in shape['coordinates'][1:] if sh.Polygon(r).area > 9]).simplify(1.05).buffer(.3, join_style=2)
        q = af.rotate(af.translate(q, *origin), angle, origin=(0, 0), use_radians=True).intersection(p)
        mask = (zone == value) & inside
        for r in getattr(q, 'geoms', [q]):
            if r.geom_type == 'Polygon' and r.area >= 14:
                own = np.zeros_like(mask)
                x, y = cells_at
                own[mask] = sh.contains_xy(r, x[mask], y[mask])
                if own.sum() >= 8:
                    out.append((r, h[own]))
    return out or [(p, h[inside])]


def roof(p, values, x, y, use, angle):
    """Altura, subida de la cubierta y giro de la cumbrera que mejor explican las cotas medidas."""
    low, mid, top = np.percentile(values, [12, 55, 92])
    best = (float(mid if top - low < 1.1 else top), 0., angle)
    if not .9 <= top - low < 6 or p.area > 1400 or use == 'industrial' and p.area > 500 or p.interiors:
        return best
    error = np.abs(values - np.median(values)).mean() * .8
    ring = np.array(p.exterior.coords)
    for a in (angle, angle + math.pi / 2):
        nx, ny = -math.sin(a), math.cos(a)
        d = ring @ (nx, ny)
        half = (d.max() - d.min()) / 2
        if not 2 < half < 14:
            continue
        t = abs(x * nx + y * ny - (d.max() + d.min()) / 2) / half
        k, c = np.polyfit(t, values, 1)
        miss = np.abs(values - k * t - c).mean()
        if miss < error and .7 < -k < min(5, half * .75):
            error, best = miss, (float(c), float(-k), a)
    return best


def building(job):
    global cells_at
    ref, year, floors, use, rings = job
    shape = sh.make_valid(sh.Polygon(rings[0], [r for r in rings[1:] if len(r) > 3]))
    x, y = shape.representative_point().coords[0]
    # Todo el municipio que cabe en el relieve del atlas.
    if not (abs(x - X) < 11800 and abs(Y - y) < 11800):
        return 'fuera'
    body = [p for p in getattr(shape, 'geoms', [shape]) if p.geom_type == 'Polygon' and p.area >= 14]
    if not body:
        return 'menores'
    guess = max(1, floors) * (3.1 if use != 'industrial' else 4.2) + .8
    # El terreno se lee en la planta y, donde no llega el MDT, en la calle que la rodea.
    a, b, c, d = shape.bounds
    gx, gy = np.meshgrid(np.arange(a - 6, c + 7), np.arange(b - 6, d + 7))
    floor = sample(GROUND, gx, gy)[sh.contains_xy(shape, gx, gy)]
    floor = floor[~np.isnan(floor)]
    if len(floor) < 4:
        ring = sample(RECENT, gx, gy)[sh.contains_xy(shape.buffer(5).difference(shape.buffer(1.5)), gx, gy)]
        floor = ring[~np.isnan(ring)]
    base = float(np.percentile(floor, 20)) if len(floor) else None
    solids, mode = [], 0
    for p in body if base is not None else []:
        angle = turn(p)
        origin, inside, cx, cy = cells(p, angle)
        cells_at = cx, cy
        for kind, model in ((2, RECENT), (1, SURFACE)):
            if kind == 1 and not 0 < year <= 2011:
                continue
            h = sample(model, cx, cy) - base
            seen = h[inside & ~np.isnan(h)]
            if len(seen) < max(4, .8 * inside.sum()):
                continue
            built = (seen > 2.2).mean()
            if built < .12:
                if kind == 2 and p.area > 60:
                    return 'sin volumen'  # sótanos, losas y edificios que ya no están
                continue
            # Un árbol encima de una caseta no la convierte en torre.
            if p.area < 130 and np.median(seen) > guess + 5:
                continue
            made = []
            for q, values in split(p, angle, origin, inside, h):
                values = values[~np.isnan(values)]
                if len(values) < 4 or np.median(values) < 2.2:
                    continue
                keep = inside & ~np.isnan(h) & (h > 2) & sh.contains_xy(q, cx, cy)
                if keep.sum() < 4:
                    continue
                made.append((q, *roof(q, h[keep], cx[keep], cy[keep], use, turn(q))))
            if made:
                solids += made
                mode = max(mode, kind)
                break
        else:
            solids.append((p, guess, 0., angle))
    if not solids:
        if not floors and base is not None:
            return 'sin volumen'
        solids = [(p, guess, 0., turn(p)) for p in body]
    if len(solids) > 40:
        solids = sorted(solids, key=lambda s: -s[0].area)[:40]
    pieces = []
    for p, high, rise, angle in solids:
        ring = p.simplify(.22)
        if ring.geom_type != 'Polygon' or ring.is_empty:
            ring = p
        outline = [np.round((np.array(r.coords)[:-1] - (X, Y)) * (10, -10)).astype(int) for r in [ring.exterior, *(q for q in ring.interiors if sh.Polygon(q).area > 6)]]
        # `giro` es la normal de la cumbrera, con z hacia el sur.
        nx, nz = -math.sin(angle), -math.cos(angle)
        pieces.append((round(max(high, 2.2) * 10), round(min(rise, high * .5) * 10), round(math.atan2(nz, nx) * 1e4), outline))
    return (math.floor((x - X) / LADO), math.floor((Y - y) / LADO), ref, year, min(floors, 255), USOS.index(use) if use in USOS else 0,
            -32768 if base is None else round((base - Z) * 10), mode, pieces)


def main():
    global GROUND, SURFACE, RECENT
    folder = Path(sys.argv[1])
    old = json.loads(zlib.decompress(base64.b64decode((HERE / 'ciudad.deflate64').read_text())))
    known = {e[0] for e in old['edificios']}
    GROUND, SURFACE, RECENT = Relieve(folder, 'mdt'), Relieve(folder, 'mds'), Malla(folder / 'mds2026.i16')
    jobs = [r for r in catastro(folder / 'BU_25830_GML.zip') if r[0] not in known]
    with multiprocessing.get_context('fork').Pool() as pool:
        found = pool.map(building, jobs, 200)
    count = Counter(r if isinstance(r, str) else ['estimados', 'LiDAR 2012', 'malla 2026'][r[7]] for r in found)
    rows = [r for r in found if not isinstance(r, str)]
    rows.sort(key=lambda r: r[:3])
    solids = [p for r in rows for p in r[8]]
    points = [q for p in solids for q in p[3]]
    col = lambda rows, k, kind: np.array([r[k] for r in rows], kind).tobytes()
    first = np.array([p[0] for p in points], 'i4')
    delta = np.concatenate([np.diff(p, axis=0) for p in points]).astype('i2')
    # Los bytes bajos y altos van separados: así comprimen mejor.
    split_bytes = lambda a: a.astype('<i2').view('u1').reshape(-1, 2).T.tobytes()
    head = dict(n=len(rows), cuerpos=len(solids), anillos=len(points), puntos=int(sum(map(len, points))), lado=LADO,
                refs=[r[2] for r in rows])
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-(len(text) + 4) % 4)
    raw = b''.join([len(text).to_bytes(4, 'little'), text, first.tobytes(),
                    # Por edificio y, después, por cuerpo.
                    col(rows, 6, '<i2'), col(rows, 3, '<i2'), col(solids, 0, '<i2'), col(solids, 2, '<i2'),
                    np.array([len(p) for p in points], '<u2').tobytes(),
                    col(rows, 4, 'u1'), col(rows, 5, 'u1'), col(rows, 7, 'u1'), np.array([len(r[8]) for r in rows], 'u1').tobytes(),
                    col(solids, 1, 'u1'), np.array([len(p[3]) for p in solids], 'u1').tobytes(),
                    split_bytes(delta[:, 0]), split_bytes(delta[:, 1])])
    (HERE / 'entorno.bin').write_bytes(zlib.compress(raw, 9))
    print(len(rows), len(solids), dict(count), head['puntos'], len(raw), (HERE / 'entorno.bin').stat().st_size)


if __name__ == '__main__':
    main()

"""Lo que se ve desde el paseo a pie más allá de su plano: edificios, suelo y árboles del resto de la ciudad.

Uso: python3 mundo3d/tools/alrededores.py directorio-de-datos
Entradas: laboratorio3d/entorno.bin y ciudad.deflate64 (planta y año del catastro, altura medida), las hojas
mdt_112_*.zip de geoEuskadi, laboratorio3d/relieve.bin para lo que queda más lejos y over/{tierra,usos,agua}.parquet
(OpenStreetMap a través de Overture Maps, ODbL).
Solo guarda las paredes y cubiertas que se pueden ver desde el paseo. Cada edificio lleva la primera época en la que
existía; los derribados antes de hoy no constan en el catastro y faltan. Los campos y los setos son una interpretación.
Escribe en mundo3d/web/data cercanos.json, los edificios que faltan donde se puede andar, y alrededores.bin con el resto:
cabecera JSON y columnas de números, comprimidas con zlib.
"""
import base64
import json
import math
import sys
import zlib
from pathlib import Path

import mapbox_earcut as earcut
import numpy as np
import pyarrow.parquet as pq
import pyproj
import shapely as sh
import shapely.affinity as af
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'laboratorio3d'))
from entorno import Relieve, USOS, sample  # noqa: E402

# Encuadre del paseo: x = este − 526728,165; z = 4744113,050 − norte; altura sobre la cota 510.
EAST, NORTH = 526728.1653238231, 4744113.050241958
DX, DZ = 526750 - EAST, NORTH - 4743800  # del levantamiento al paseo
EPOCAS = [0, 1025, 1181, 1202, 1256, 1431, 1600, 1812, 1848, 1888, 1911, 1932, 1956, 1977, 1991, 2030]
BOX = (-278, -460, 462, 440)  # hasta aquí se puede andar
EYE = 45  # altura máxima de la vista
NEAR = 45  # a esta distancia o menos, el edificio entra en el plano del paseo
CELL = 400
RASTER, PASO = 512, 10  # suelo: lado en celdas y metros por celda
OUT, CLOSE = (ROOT / 'mundo3d/web/data' / n for n in ('alrededores.bin', 'cercanos.json'))
walkable = sh.box(*BOX)
corners = np.array([[x, z] for x in (BOX[0], BOX[2]) for z in (BOX[1], BOX[3])], float)


def outskirts():
    """Edificios de entorno.bin: (año, plantas, uso, [(polígono, alto, faldón, giro)])."""
    raw = zlib.decompress((ROOT / 'laboratorio3d/entorno.bin').read_bytes())
    size = int.from_bytes(raw[:4], 'little')
    head, at = json.loads(raw[4:4 + size]), 4 + size

    def take(kind, n):
        nonlocal at
        a = np.frombuffer(raw, kind, n, at)
        at += a.nbytes
        return a
    n, m, r, p = (head[k] for k in ('n', 'cuerpos', 'anillos', 'puntos'))
    first = take('<i4', r * 2).reshape(-1, 2)
    take('<i2', n)
    year, high, angle, length = take('<i2', n), take('<i2', m), take('<i2', m), take('<u2', r)
    floors, use, _, pieces, rise, parts = (take('u1', k) for k in (n, n, n, n, m, m))
    steps = [(take('u1', p - r).astype('u2') | take('u1', p - r).astype('u2') << 8).view('i2') for _ in 'xz']
    step, ring, k, body, out = np.stack(steps, 1).astype('i4'), 0, 0, 0, []
    for i in range(n):
        solids = []
        for _ in range(pieces[i]):
            pts = None
            for q in range(parts[body]):
                more = int(length[ring]) - 1
                if q == 0:
                    pts = np.vstack([first[ring], first[ring] + np.cumsum(step[k:k + more], 0)]) / 10
                k += more
                ring += 1
            if len(pts) > 2:
                solids.append((pts + (DX, DZ), high[body] / 10, rise[body] / 10 if parts[body] == 1 else 0, angle[body] / 1e4))
            body += 1
        if solids:
            out.append((int(year[i]), int(floors[i]), USOS[use[i]], solids))
    return out


def centre():
    """Edificios del Casco y el Ensanche, medidos en el levantamiento del atlas."""
    out = []
    for _, _, year, _, use, blocks in json.loads(zlib.decompress(base64.b64decode((ROOT / 'laboratorio3d/ciudad.deflate64').read_text())))['edificios']:
        solids = []
        for rings, _, high, ridge, axis, *_ in blocks:
            pts = np.array(rings[0], float).reshape(-1, 2) / 10 + (DX, DZ)
            if len(pts) > 2:
                solids.append((pts, (high + ridge) / 10, ridge / 10 if len(rings) == 1 else 0, axis / 1e4))
        if solids:
            out.append((year, 0, use, solids))
    return out


def missing(rows, plan):
    """Lo que no está ya en el plano del paseo, cuerpo a cuerpo."""
    known = sh.union_all([sh.Polygon(b['p']).buffer(0) for b in plan])
    sh.prepare(known)
    near, far = [], []
    for year, floors, use, solids in rows:
        shapes = [sh.Polygon(s[0]).buffer(0) for s in solids]
        keep = [(s, p) for s, p in zip(solids, shapes) if p.area > 3 and p.intersection(known).area < .3 * p.area]
        if keep:
            close = min(p.distance(walkable) for _, p in keep) < NEAR
            (near if close else far).append((year, floors, use, [s for s, _ in keep]))
    return near, far, known


def neighbours(rows, plan, model):
    """Los edificios que faltan donde se puede andar: entran en el plano del paseo, con sus caras a la calle."""
    out = []
    for year, _, use, solids in rows:
        solids = sorted(((ring_of(s[0], .4), *s[1:]) for s in solids), key=lambda s: -s[0].area)
        while len(solids) > 1:  # cuerpos de altura parecida cuentan como uno
            for i, a in enumerate(solids):
                j = next((j for j in range(i + 1, len(solids)) if abs(solids[j][1] - a[1]) < 2.6 and a[0].buffer(.35).intersects(solids[j][0])), None)
                if j is not None:
                    whole = sh.union_all([a[0].buffer(.35, join_style=2), solids[j][0].buffer(.35, join_style=2)]).buffer(-.35, join_style=2)
                    solids[i] = (ring_of(np.array(whole.exterior.coords)[:-1], .4), max(a[1], solids[j][1]), max(a[2], solids[j][2]), a[3]) if whole.geom_type == 'Polygon' else a
                    solids.pop(j)
                    break
            else:
                break
        for p, high, rise, _ in solids:
            if p.area < 22 or high < 2.6 or p.buffer(-1.1).is_empty:
                continue
            pts = np.array(sh.geometry.polygon.orient(p, -1).exterior.coords)[:-1].round(2)
            c = p.centroid
            ground = sample(model, pts[:, 0] + EAST, NORTH - pts[:, 1]) - 510
            here = float(sample(model, np.array([c.x + EAST]), np.array([NORTH - c.y]))[0]) - 510
            eave = high - rise + float(np.nanmean(ground)) - here
            era = next(k for k, y in enumerate(EPOCAS) if y >= (year or 2030))
            out.append(dict(i=1000000 + len(out), p=pts.tolist(), r=round(float(np.hypot(*(pts - (c.x, c.y)).T).max()), 1), x=round(c.x, 2), z=round(c.y, 2),
                            h=round(max(eave, 2.6), 1), top=round(high, 1), t=max(7, era), name='', f=[], m=99, y=year, n=1 if rise else 0))
    # Calle: el espacio libre que se alcanza a pie. Las caras a patios cerrados quedan lisas.
    from PIL import Image, ImageDraw
    x0, z0, k = BOX[0] - 80, BOX[1] - 80, 2
    size = ((BOX[2] - BOX[0] + 160) * k, (BOX[3] - BOX[1] + 160) * k)
    im = Image.new('L', size)
    pen = ImageDraw.Draw(im)
    for b in plan + out:
        if b['i'] > 0:
            pen.polygon([((x - x0) * k, (z - z0) * k) for x, z in b['p']], fill=1)
    free = ~ndimage.binary_dilation(np.asarray(im) > 0, iterations=2)
    label, _ = ndimage.label(free)
    street = ndimage.binary_dilation(label == np.bincount(label[label > 0]).argmax(), iterations=2)
    for b in out:
        for j, (a, c) in enumerate(zip(b['p'], b['p'][1:] + b['p'][:1])):
            w = math.dist(a, c)
            if w < 1.5:
                continue
            seen = 0
            for s in (.2, .35, .5, .65, .8):
                x = a[0] + (c[0] - a[0]) * s - (c[1] - a[1]) / w * 1.6
                z = a[1] + (c[1] - a[1]) * s + (c[0] - a[0]) / w * 1.6
                i, q = int((z - z0) * k), int((x - x0) * k)
                seen += 0 <= i < size[1] and 0 <= q < size[0] and street[i, q]
            if seen >= 3:
                b['f'].append([j, []])
    out = [b for b in out if b['f'] or b['h'] > 8]  # lo bajo de los patios no se ve
    print('en el plano del paseo', len(out), 'cuerpos con', sum(len(b['f']) for b in out), 'caras a la calle')
    return out


def renewed(rows, plan):
    """Época en la que se levantó el edificio actual, para los del plano del paseo que están fuera del Casco.

    Dentro del Casco el año del catastro suele ser el de la rehabilitación y no sirve para esto."""
    shapes = [(sh.Polygon(s[0]).buffer(0), r[0]) for r in rows for s in r[3]]
    tree, out = sh.STRtree([p for p, _ in shapes]), {}
    for b in plan:
        if b['i'] < 0 or b['t'] < 5:
            continue
        p, years = sh.Polygon(b['p']).buffer(0), {}
        for k in tree.query(p):
            q, year = shapes[k]
            years[year] = years.get(year, 0) + q.intersection(p).area
        year = max(years, key=years.get) if years else 0
        if year > 1888 and years[year] > .5 * p.area:
            out[b['i']] = next(k for k, y in enumerate(EPOCAS) if y >= year)
    return out


def heights(folder):
    """Rejilla de alturas: fina junto al paseo y cada vez más ancha hasta 7 km."""
    axis = [0.]
    while axis[-1] < 7000:
        axis.append(axis[-1] + max(16, (axis[-1] - 520) * .14))
    axis = np.round(np.array([-v for v in axis[:0:-1]] + axis))
    gx, gz = axis + 72, axis + 14
    x, z = np.meshgrid(gx, gz)
    model = Relieve(folder, 'mdt')
    near = sample(model, x + EAST, NORTH - z) - 510
    raw = np.frombuffer((ROOT / 'laboratorio3d/relieve.bin').read_bytes(), 'u1').reshape(2, 481, 481).astype('i4')
    delta = (raw[0] | raw[1] << 8).astype('u2').view('i2').astype('i4')
    delta[:, 0] = np.cumsum(delta[:, 0])
    far = np.cumsum(delta, 1) / 10 - 200
    # Los dos encuadres difieren en menos de tres metros por kilómetro: a esta distancia no se nota.
    wide = ndimage.map_coordinates(far, [(z - DZ) / 50 + 240, (x - DX) / 50 + 240], order=1, mode='nearest')
    edge = ndimage.distance_transform_edt(~np.isnan(near))
    grid = np.where(np.isnan(near), wide, near)
    print('rejilla', grid.shape, 'del MDT', f'{np.mean(edge > 0):.0%}', 'diferencia con el relieve lejano', np.nanmedian(near - wide).round(1))
    return gx, gz, grid, model


def ring_of(pts, slack):
    p = sh.Polygon(pts).buffer(0)
    if p.geom_type != 'Polygon':
        p = max(p.geoms, key=lambda q: q.area)
    q = p.simplify(slack)
    if q.is_empty or q.geom_type != 'Polygon' or q.area < .6 * p.area:
        q = p
    return sh.geometry.polygon.orient(sh.Polygon(q.exterior), 1)  # antihorario en (x, z)


def halves(p, nx, nz, middle):
    """Las dos aguas: el polígono partido por la cumbrera."""
    far = 1e4
    x, z = nx * middle, nz * middle
    tx, tz = -nz * far, nx * far
    for s in (1, -1):
        half = sh.Polygon([(x - tx, z - tz), (x + tx, z + tz), (x + tx + s * nx * far, z + tz + s * nz * far), (x - tx + s * nx * far, z - tz + s * nz * far)])
        cut = p.intersection(half)
        for q in getattr(cut, 'geoms', [cut]):
            if q.geom_type == 'Polygon' and q.area > .5:
                yield q


def triangles(p):
    pts = np.array(p.exterior.coords)[:-1]
    return pts, earcut.triangulate_float64(pts, np.array([len(pts)], 'u4')).reshape(-1, 3)


def build(rows, model):
    trees = sh.STRtree([sh.Polygon(s[0]).buffer(0) for r in rows for s in r[3]])
    owner = [(i, s[1]) for i, r in enumerate(rows) for s in r[3]]
    shapes = trees.geometries
    when = [next(k for k, y in enumerate(EPOCAS) if y >= (r[0] or 2030)) for r in rows]
    found = {}
    count = dict(paredes=0, ocultas=0, medianeras=0)
    for i, (year, floors, use, solids) in enumerate(rows):
        plan = [ring_of(s[0], .3) for s in solids]
        d = min(p.distance(walkable) for p in plan)
        top = max(s[1] for s in solids)
        if d > 2600 or top < (0 if d < 250 else 6 if d < 600 else 10 if d < 1100 else 15 if d < 1700 else 24):
            continue
        slack = .35 if d < 250 else .9 if d < 800 else 2
        plan = [ring_of(s[0], slack) for s in solids]
        pts = np.vstack([np.array(p.exterior.coords) for p in plan])
        ground = sample(model, pts[:, 0] + EAST, NORTH - pts[:, 1]) - 510
        if np.isnan(ground).all():
            continue
        floor, low = float(np.nanmean(ground)), float(np.nanmin(ground)) - 1.2
        walls, roofs = [], []
        for p, (_, high, rise, angle) in zip(plan, solids):
            if d > 250 and (p.area < 25 or high < 4):
                continue
            nx, nz = math.cos(angle), math.sin(angle)
            ring = np.array(p.exterior.coords)[:-1]
            pr = ring @ (nx, nz)
            middle, half = (pr.min() + pr.max()) / 2, max(.5, (pr.max() - pr.min()) / 2)
            peak, eave = floor + high, floor + max(2, high - rise)
            level = lambda q: peak - abs(q[0] * nx + q[1] * nz - middle) * (peak - eave) / half
            mine = trees.query(p.buffer(.4))
            for a, b in zip(ring, np.roll(ring, -1, 0)):
                size = math.dist(a, b)
                if size < .25:
                    continue
                out = np.array([b[1] - a[1], a[0] - b[0]]) / size
                count['paredes'] += 1
                if ((corners - a) @ out).max() < 1:
                    count['ocultas'] += 1
                    continue
                # Pared pegada a otra casa que ya existía y es igual de alta.
                probe = sh.LineString([a + out * .5, b + out * .5])
                if any(owner[k][0] != i and when[owner[k][0]] <= when[i] and owner[k][1] >= high - 1
                       and shapes[k].intersection(probe).length > .85 * size for k in mine):
                    count['medianeras'] += 1
                    continue
                cuts = [a, b]
                s, t = a @ (nx, nz) - middle, b @ (nx, nz) - middle
                if rise and s * t < 0:
                    cuts.insert(1, a + (b - a) * s / (s - t))
                at = 0
                for q, r in zip(cuts, cuts[1:]):
                    walls.append([*q, *r, level(q), level(r), at, size, eave])
                    at += math.dist(q, r)
            for q in halves(p, nx, nz, middle) if rise else [p]:
                v, t = triangles(q)
                y = np.array([level(c) for c in v])
                if len(t) == 0:
                    continue
                if rise:
                    slope = (peak - eave) / half
                    side = 1 if q.representative_point().x * nx + q.representative_point().y * nz > middle else -1
                    # ¿Asoma el plano del faldón a alguna de las cuatro esquinas del paseo?
                    if all(EYE < peak - ((c @ (nx, nz)) - middle) * side * slope for c in corners):
                        continue
                elif peak > EYE:
                    continue
                roofs.append((v, y, t))
        if not walls and not roofs:
            continue
        kind = 3 if use in ('industrial', 'agriculture', 'ancillary') else 4 if use not in ('residential', '') else 0 if year and year < 1945 else 1 if year < 1985 and year else 2
        tall = max(s[1] - s[2] for s in solids)
        n = floors if len(solids) == 1 and floors and 2.5 <= tall / floors <= 4.6 else max(1, round(tall / (5 if kind == 3 else 3.05)))
        x, z = pts.mean(0)
        cell = (math.floor(x / CELL), math.floor(z / CELL))
        found.setdefault(cell, []).append((when[i], kind, round(tall / n * 20), round(low * 10), walls, roofs))
    print(count)
    return found, when


def land(rows, when, known, folder):
    """Suelo por celdas: primera época urbanizada (4 bits) y verde de hoy (0 firme, 1 césped, 2 arbolado, 3 cultivo)."""
    half = RASTER * PASO / 2
    x = np.arange(RASTER) * PASO - half + PASO / 2
    gx, gz = np.meshgrid(x + 72, x + 14)
    year = np.full((RASTER, RASTER), 15, 'u1')
    built = np.zeros((RASTER, RASTER), bool)
    for era in range(15, 6, -1):
        polys = [sh.Polygon(s[0]).buffer(0) for r, w in zip(rows, when) if w <= era for s in r[3]]
        if not polys:
            break
        # Una casa suelta en el campo no hace ciudad.
        dense = np.zeros((RASTER, RASTER))
        for p in polys:
            c = p.centroid
            i, j = int((c.y - 14 + half) // PASO), int((c.x - 72 + half) // PASO)
            if 0 <= i < RASTER and 0 <= j < RASTER:
                dense[i, j] += min(p.area, 900)
        spread = ndimage.gaussian_filter(dense, 4.5)
        mask = ndimage.binary_opening(ndimage.binary_closing(spread > 7, iterations=4), iterations=2)
        built |= mask
        year[mask] = era
    # Lo que tiene el plano del paseo se dibuja con el plano del paseo.
    wgs = pyproj.Transformer.from_crs(4326, 25830, always_xy=True)
    lon = pyproj.Transformer.from_crs(25830, 4326, always_xy=True)
    west, south = lon.transform(EAST + 72 - half - 200, NORTH - 14 - half - 200)
    east, north = lon.transform(EAST + 72 + half + 200, NORTH - 14 + half + 200)
    frame = sh.box(west, south, east, north)

    def layer(name, keep):
        t = pq.read_table(folder / 'over' / f'{name}.parquet', columns=['class', 'geometry'])
        g = sh.from_wkb(t['geometry'].to_pylist())
        c = np.array(t['class'].to_pylist(), object)
        ok = np.array([keep(k) for k in c]) & sh.intersects(g, frame)

        def move(p):
            e, n = wgs.transform(p[:, 0], p[:, 1])
            return np.stack([e - EAST, NORTH - n], 1)
        return [(k, sh.transform(q, move)) for k, q in zip(c[ok], g[ok])]
    green = np.zeros((RASTER, RASTER), 'u1')
    paint = {'farmland': 3, 'meadow': 3, 'orchard': 3, 'allotments': 3, 'grass': 1, 'garden': 1, 'park': 1, 'pitch': 1, 'golf_course': 1, 'cemetery': 1}
    fields = sorted(layer('usos', paint.__contains__), key=lambda r: -paint[r[0]])
    woods = layer('tierra', lambda k: k in ('forest', 'scrub'))
    for k, q in fields + woods:
        if q.geom_type not in ('Polygon', 'MultiPolygon'):
            continue
        a, b, c, d = q.bounds
        i = (gz[:, 0] >= b - PASO) & (gz[:, 0] <= d + PASO)
        j = (gx[0] >= a - PASO) & (gx[0] <= c + PASO)
        if i.any() and j.any():
            box = np.ix_(i, j)
            inside = sh.contains_xy(q, gx[box], gz[box])
            green[box] = np.where(inside, paint.get(k, 2), green[box])
    code = np.where(built, year, 0).astype('u1') | green << 4
    print('suelo urbano hoy', f'{built.mean():.0%}', 'verde', np.bincount(green.ravel()))
    plants = [np.array(g.coords[0]) for _, g in layer('tierra', lambda k: k == 'tree') if g.geom_type == 'Point']
    streams = [g for _, g in layer('agua', lambda k: k in ('stream', 'river', 'canal', 'ditch')) if 'Line' in g.geom_type]
    return code, plants, streams, woods


def planting(plants, streams, woods, code, known):
    """Árboles: los de hoy (tipo 0) y los del campo antes de la ciudad, junto a arroyos y lindes (tipo 1)."""
    rng = np.random.default_rng(1181)
    half = RASTER * PASO / 2
    inner = sh.box(-300, -482, 484, 462)
    today = [p for p in plants if 0 < walkable.distance(sh.Point(p)) < 700 and not inner.contains(sh.Point(p))]
    for _, w in woods:
        if walkable.distance(w) < 2400:
            a, b, c, d = w.bounds
            for _ in range(int(min(500, w.area / 260))):
                p = rng.uniform((a, b), (c, d))
                if sh.contains_xy(w, *p) and walkable.distance(sh.Point(p)) < 2400:
                    today.append(p)
    rural = []
    for s in streams:
        for line in getattr(s, 'geoms', [s]):
            at = 0
            while at < line.length:
                p = np.array(line.interpolate(at).coords[0]) + rng.normal(0, 2.2, 2)
                at += rng.uniform(5, 26)
                rural.append(p)
    # Lindes: hileras cortas en las direcciones de las parcelas.
    for _ in range(520):
        p, turn, size = rng.uniform(-1500, 1500, 2) + (72, 14), rng.choice([.25, .25 + math.pi / 2]) + rng.normal(0, .15), rng.uniform(40, 190)
        at = 0
        while at < size:
            rural.append(p + np.array([math.cos(turn), math.sin(turn)]) * at + rng.normal(0, 1.1, 2))
            at += rng.uniform(6, 22)
    # El campo empieza fuera de la muralla: nada dentro del plano del paseo.
    limit = sh.box(-205, -330, 300, 330)
    rural = [p for p in rural if not limit.contains(sh.Point(p)) and walkable.distance(sh.Point(p)) < 1500 and not known.contains(sh.Point(p))]
    rows = []
    for kind, group in ((0, today), (1, rural)):
        for p in group:
            i, j = int((p[1] - 14 + half) // PASO), int((p[0] - 72 + half) // PASO)
            if 0 <= i < RASTER and 0 <= j < RASTER:
                rows.append((math.floor(p[0] / CELL), math.floor(p[1] / CELL), kind, round(p[0] * 10), round(p[1] * 10)))
    rows.sort()
    print('árboles de hoy', len(today), 'del campo', len(rural))
    return rows


def main():
    folder = Path(sys.argv[1])
    gx, gz, grid, model = heights(folder)
    plan = json.loads((ROOT / 'mundo3d/web/data/city.json').read_text())['B']
    everything = outskirts() + centre()
    near, rows, known = missing(everything, plan)
    fresh = neighbours(near, plan, model)
    dates = renewed(everything, plan)
    CLOSE.write_text(json.dumps(dict(edificios=fresh, obra=dates), separators=(',', ':')))
    print('edificios del plano con la época de su obra actual', len(dates))
    print('edificios cercanos', len(near), 'lejanos', len(rows))
    found, when = build(rows, model)
    plan += fresh
    code, plants, streams, woods = land(rows + [(0, 0, '', [(b['p'],)]) for b in plan], when + [max(7, b['t']) for b in plan], known, folder)
    trees = planting(plants, streams, woods, code, known)
    split = lambda a: np.asarray(a).astype('<i2').view('u1').reshape(-1, 2).T.tobytes()

    def column(a):
        a = np.round(np.asarray(a, float)).astype('i4')
        return split(np.diff(a, prepend=0).astype('i2'))
    cells, houses, walls, points, faces = [], [], [], [], []
    for cell in sorted(found):
        group = sorted(found[cell], key=lambda h: h[0])
        cells.append([*cell, len(group)])
        for era, kind, storey, low, w, r in group:
            nv = 0
            for v, y, t in r:
                points += [(x * 10, z * 10, h * 10) for (x, z), h in zip(v, y)]
                faces += (t + nv).ravel().tolist()
                nv += len(v)
            houses.append((era, kind, storey, low, len(w), nv, sum(len(t) for _, _, t in r)))
            walls += [[c * 10 for c in q] for q in w]
    H, W, P = np.array(houses), np.array(walls), np.array(points)
    head = dict(casas=len(H), paredes=len(W), puntos=len(P), caras=len(faces), celda=CELL, celdas=cells,
                x=gx.astype(int).tolist(), z=gz.astype(int).tolist(), suelo=[RASTER, PASO, 72 - RASTER * PASO // 2, 14 - RASTER * PASO // 2], arboles=len(trees))
    text = json.dumps(head, separators=(',', ':')).encode()
    raw = b''.join([len(text).to_bytes(4, 'little'), text,
                    H[:, 0].astype('u1').tobytes(), H[:, 1].astype('u1').tobytes(), H[:, 2].astype('u1').tobytes(),
                    *(split(H[:, k]) for k in (3, 4, 5, 6)),
                    *(column(W[:, k]) for k in range(9)), *(column(P[:, k]) for k in range(3)),
                    split(np.array(faces)), column(grid.ravel() * 10), code.tobytes(),
                    np.array([t[2] for t in trees], 'u1').tobytes(), column([t[3] for t in trees]), column([t[4] for t in trees])])
    OUT.write_bytes(zlib.compress(raw, 9))
    print(len(H), 'casas', len(W), 'paredes', len(faces) // 3, 'triángulos de cubierta', len(raw), OUT.stat().st_size)


if __name__ == '__main__':
    main()

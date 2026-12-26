"""Plano de la ciudad en vectores: suelo de calle, calzadas, verde, agua, vías y nombres.

Uso: python3 plano.py directorio-de-datos
Entradas: over/{calles,usos,tierra,agua,infra}.parquet (OpenStreetMap a través de Overture Maps, ODbL), cp/CP.zip (parcelas del
catastro, GeoAraba) y entorno.bin con el año de cada edificio.
La calle es el espacio que el catastro deja entre parcelas. Su época es una estimación: la de los edificios que dan a ella.
Escribe plano.bin (polígonos por clase y época) y rotulos.json (ejes con nombre).
"""
import base64
import json
import math
import re
import sys
import zipfile
import zlib
from collections import defaultdict
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import pyproj
import shapely as sh
from lxml import etree as xml
from shapely.ops import linemerge

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_city import census  # noqa: E402

X, Y = 526750, 4743800
HERE = Path(__file__).resolve().parent
MARCO = sh.box(-6200, -5400, 5600, 5600)
BARRIO_NO = re.compile(r'[Pp]laza|lekua|Comunidad|Barrio|Rotonda|garaiak')
BARRIOS = {'Casco Viejo': 1181, 'Ensanche': 1812, 'Barrio de la Estación': 1888}
ALDEAS = ('Ali', 'Armentia', 'Betoño', 'Adurza', 'Arechavaleta', 'Arriaga', 'Lasarte', 'Gardélegui', 'Elorriaga', 'Gobeo', 'Abechuco')
# Calles que OpenStreetMap solo tiene en un idioma. Las que llevan None son accesos sin nombre propio.
NOMBRES = {
    'Tanis Agirrebengoa kalea': 'Calle Tanis Aguirrebengoa', 'Alaba Jeneralaren kalea': 'Calle General Álava', 'Arantzabela plaza': 'Plaza Aranzabela',
    'Astulezko gazteluaren kalea': 'Calle Castillo de Astúlez', 'Bukarest kalea': 'Calle Bucarest', 'Diputazio kalea': 'Calle Diputación',
    'Kolonbia kalea': 'Calle Colombia', 'Santa Katalina kalea': 'Calle Santa Catalina', 'Trebinuko Konderriaren kalea': 'Calle Condado de Treviño',
    'Trenbide kalea': 'Calle Ferrocarril', 'Uragana ibaiaren kalea': 'Calle Río Uragana', 'Zaia ibaiaren kalea': 'Calle Río Zaya',
    'Zubialde ibaiaren kalea': 'Calle Río Zubialde', 'Urkiola mendatearen kalea': 'Calle Puerto de Urkiola', 'Martin Olabe kalea': 'Calle Martín Olabe',
    'Maite Zuñiga Kalea': 'Calle Maite Zúñiga', 'Avenida de Olarambe': ('Avenida de Olarambe', 'Olaranbe hiribidea'),
    'Carretera de Gamarra': ('Carretera de Gamarra', 'Gamarrako errepidea'), 'Paseo de la música': ('Paseo de la Música', 'Musikaren ibilbidea'),
    **dict.fromkeys(['Acceso al cementerio', 'Camiones', 'Entrada Academia Ertzaintza', 'McDrive', 'Turismo', 'Mendateen zidorra'])}


def bilingue(name):
    """Pareja (castellano, euskera) de una calle que solo viene en un idioma."""
    if name in NOMBRES:
        other = NOMBRES[name]
        return other if other is None or isinstance(other, tuple) else (other, name.replace('Kalea', 'kalea'))
    match = re.fullmatch(r'(.+) [Kk]alea', name)
    return (f'Calle {match[1]}', f'{match[1]} kalea') if match else (name, name)


EPOCAS = [1888, 1932, 1956, 1977, 1991, 2026]
# Anchura de calzada en metros, según el tipo de vía de OpenStreetMap.
ANCHO = dict(motorway=11, trunk=10, primary=9.5, secondary=8.5, tertiary=7.5, residential=6.6, unclassified=5.5, living_street=5,
             service=4, unknown=4, pedestrian=0, cycleway=2.2, track=2.6)
RANGO = dict(motorway=0, trunk=0, primary=0, secondary=1, tertiary=2, residential=3, living_street=3, unclassified=3, pedestrian=3, service=4)
# Fechas documentadas de las calles del Casco Viejo; el resto se estima.
CASCO = {'Correría': 1202, 'Zapatería': 1202, 'Herrería': 1202, 'Cuchillería': 1256, 'Pintorería': 1256, 'Nueva Dentro': 1256,
         'Santa María': 1181, 'Fray Zacarías': 1181, 'Escuelas': 1181}
project = pyproj.Transformer.from_crs(4326, 25830, always_xy=True).transform


def leer(path, *columns):
    table = pq.read_table(path, columns=['geometry', *columns]).to_pydict()
    shapes = sh.from_wkb(np.array(table.pop('geometry'), object))
    shapes = sh.transform(shapes, lambda p: (lambda x, y: np.c_[np.subtract(x, X), np.subtract(Y, y)])(*project(p[:, 0], p[:, 1])))
    return shapes, table


def parcelas(path):
    out = []
    with zipfile.ZipFile(path) as z, z.open('ES.AFA.CP.0159_25830.gml') as stream:
        for _, el in xml.iterparse(stream, events=('end',), tag='{*}PolygonPatch'):
            rings = [(np.array(a.text.split(), float).reshape(-1, 2) - (X, Y)) * (1, -1) for a in el.findall('.//{*}posList')]
            out.append(sh.make_valid(sh.Polygon(rings[0], rings[1:])))
            el.clear()
    return np.array(out, object)


def edificios():
    old = json.loads(zlib.decompress(base64.b64decode((HERE / 'ciudad.deflate64').read_text())))
    shapes, years = [], []
    for _, _, year, _, _, blocks in old['edificios']:
        for block in blocks:
            flat = np.array(block[0][0], float).reshape(-1, 2) / 10
            shapes.append(sh.Polygon(flat)), years.append(year or 0)
    for points, year in census():
        if len(points) > 2:
            shapes.append(sh.Polygon(points)), years.append(year or 0)
    return np.array(shapes, object), np.array(years)


def nombre(row):
    if not row or not row['primary']:
        return None
    common = dict(row['common'] or [])
    return common.get('es') or row['primary'], common.get('eu') or row['primary']


def fechar(lines, names, shapes, years):
    """Año estimado de cada tramo: el de los edificios más antiguos que dan a él, sin contar los aislados."""
    known = years > 0
    tree, dates = sh.STRtree(shapes[known]), years[known]
    result = np.zeros(len(lines), int)
    for reach, need in ((22, 3), (60, 3), (160, 4), (400, 4)):
        todo = np.flatnonzero(result == 0)
        if not len(todo):
            break
        near, found = tree.query(lines[todo], predicate='dwithin', distance=reach)
        for i in np.unique(near):
            sample = np.sort(dates[found[near == i]])
            if len(sample) >= need:
                result[todo[i]] = sample[int(len(sample) * .16)]
    result[result == 0] = 2026
    for i, name in enumerate(names):
        for key, year in CASCO.items():
            # Solo el trazado del Casco; «Escuelas» y «Santa María» existen también en otros barrios.
            if name and key in name[0] and math.hypot(*(np.array(lines[i].centroid.coords[0]) - (0, -230))) < 420:
                result[i] = year
    # Una calle con nombre se abre entera: sus tramos toman la fecha en que ya existía la mitad.
    groups = defaultdict(list)
    for i, name in enumerate(names):
        if name:
            groups[name].append(i)
    for rows in groups.values():
        rows = np.array(rows)
        size = sh.length(lines[rows])
        order = np.argsort(result[rows])
        middle = result[rows][order][np.searchsorted(np.cumsum(size[order]), size.sum() * .4)]
        result[rows] = np.where(np.abs(result[rows] - middle) < 45, middle, result[rows])
    return result


def poligonos(shape, area=6):
    parts = [shape] if shape.geom_type == 'Polygon' else getattr(shape, 'geoms', [])
    for part in parts:
        if part.geom_type == 'Polygon' and part.area > area:
            yield part
        elif part.geom_type.startswith(('Multi', 'Geometry')):
            yield from poligonos(part, area)


def main():
    folder = Path(sys.argv[1])
    lines, row = leer(folder / 'over/calles.parquet', 'names', 'subtype', 'class', 'subclass', 'level_rules')
    kind, sub = np.array(row['class'], object), np.array(row['subtype'], object)
    names = [nombre(n) for n in row['names']]
    buried = np.array([bool(r) and all((q['value'] or 0) < 0 and not q['between'] for q in r) for r in row['level_rules']])
    inside = sh.intersects(lines, MARCO) & ~buried
    shapes, years = edificios()
    road = inside & (sub == 'road') & np.isin(kind, list(ANCHO)) & np.array([s not in ('driveway', 'parking_aisle') for s in row['subclass']])
    urban = road & ~np.isin(kind, ['track', 'cycleway'])
    ids = np.flatnonzero(urban)
    date = np.full(len(lines), 2026)
    date[ids] = fechar(lines[ids], [names[i] for i in ids], shapes, years)

    # Suelo de calle: lo que el catastro no incluye en ninguna parcela, cerca de una vía.
    plots = sh.union_all(sh.buffer(parcelas(folder / 'cp/CP.zip'), .12))
    built = sh.union_all(sh.buffer(shapes, .05))
    space = sh.difference(MARCO, sh.union_all([plots, built]))
    layers, before = [], sh.Polygon()
    for era, year in enumerate(EPOCAS):
        rows = ids[date[ids] <= year]
        reach = np.array([26 if kind[i] in ('primary', 'secondary', 'trunk', 'motorway') else 17 for i in rows])
        near = sh.union_all(sh.buffer(lines[rows], reach, quad_segs=3))
        street = sh.difference(sh.intersection(space, near), before)
        before = sh.union_all([before, near])
        layers += [(1, era, p) for p in poligonos(sh.simplify(street, .3), 12)]
        cars = rows if era == 0 else rows[date[rows] > EPOCAS[era - 1]]
        widths = np.array([ANCHO[kind[i]] for i in cars])
        lanes = sh.union_all(sh.buffer(lines[cars[widths > 0]], widths[widths > 0] / 2, quad_segs=3))
        layers += [(2, era, p) for p in poligonos(sh.simplify(sh.difference(lanes, built), .25))]
    paths = inside & np.isin(kind, ['track'])
    layers += [(3, 5, p) for p in poligonos(sh.simplify(sh.union_all(sh.buffer(lines[paths], 1.3, cap_style='flat', quad_segs=1)), .3))]
    rails = inside & (sub == 'rail')
    layers += [(4, 5, p) for p in poligonos(sh.simplify(sh.union_all(sh.buffer(lines[rails], 1.6, cap_style='flat', quad_segs=2)), .2))]
    bikes = inside & (kind == 'cycleway')
    layers += [(5, 5, p) for p in poligonos(sh.simplify(sh.union_all(sh.buffer(lines[bikes], 1.1, quad_segs=2)), .2))]
    use, tags = leer(folder / 'over/usos.parquet', 'class')
    land, soil = leer(folder / 'over/tierra.parquet', 'class')
    water, wet = leer(folder / 'over/agua.parquet', 'class', 'subtype')
    greens = [(6, use, tags, ('park', 'grass', 'garden', 'village_green', 'recreation_ground', 'golf_course', 'dog_park', 'cemetery', 'meadow')),
              (7, land, soil, ('forest', 'wood', 'scrub')), (8, use, tags, ('pitch', 'track', 'playground')),
              (9, use, tags, ('pedestrian', 'plaza'))]
    for code, geom, table, wanted in greens:
        keep = np.isin(np.array(table['class'], object), wanted) & np.isin(sh.get_type_id(geom), (3, 6)) & sh.intersects(geom, MARCO)
        joined = sh.union_all(sh.make_valid(geom[keep])) if code != 8 else sh.multipolygons([p for g in geom[keep] for p in poligonos(g)])
        layers += [(code, 5, p) for p in poligonos(sh.simplify(joined, .5), 25)]
    keep = sh.intersects(water, MARCO)
    flat = keep & np.isin(sh.get_type_id(water), (3, 6))
    course = keep & np.isin(sh.get_type_id(water), (1, 5)) & np.isin(np.array(wet['class'], object), ('river', 'stream', 'canal'))
    width = np.array([4 if c == 'river' else 1.6 for c in np.array(wet['class'], object)[course]])
    layers += [(10, 5, p) for p in poligonos(sh.simplify(sh.union_all([*sh.make_valid(water[flat]), *sh.buffer(water[course], width / 2, quad_segs=2)]), .5), 8)]

    layers.sort(key=lambda r: r[:2])
    rings = [np.round(np.array(q.coords)[:-1] * 10).astype(int) for _, _, p in layers for q in (p.exterior, *p.interiors)]
    # Un vértice cada 3 km como mucho, para que las diferencias quepan en 16 bits.
    long = [i for i, r in enumerate(rings) if len(r) > 1 and np.abs(np.diff(r, axis=0)).max() > 32000]
    assert not long, long
    delta = np.concatenate([np.diff(r, axis=0) for r in rings if len(r) > 1]).astype('<i2')
    split = lambda a: a.view('u1').reshape(-1, 2).T.tobytes()
    count = np.array([1 + len(p.interiors) for _, _, p in layers], '<u2')
    head = json.dumps(dict(n=len(layers), anillos=len(rings), puntos=sum(map(len, rings)), epocas=EPOCAS)).encode()
    head += b' ' * (-(len(head) + 4) % 4)
    raw = b''.join([len(head).to_bytes(4, 'little'), head, np.array([r[0] for r in rings], '<i4').tobytes(), np.array([len(r) for r in rings], '<u4').tobytes(),
                    count.tobytes(), np.array([a << 4 | b for a, b, _ in layers], 'u1').tobytes(), split(delta[:, 0].copy()), split(delta[:, 1].copy())])
    (HERE / 'plano.bin').write_bytes(zlib.compress(raw, 9))

    # Ejes con nombre, unidos por calle.
    streets = defaultdict(list)
    for i in np.flatnonzero(road & np.array([bool(n) for n in names]) & ~np.isin(kind, ['track', 'cycleway'])):
        streets[names[i]].append(i)
    # Algunos tramos solo llevan el nombre en euskera: van con la calle que ya tiene los dos.
    whole = {eu: (es, eu) for es, eu in streets if es != eu}
    for key in [k for k in streets if k[0] == k[1] and k[1] in whole]:
        streets[whole[key[1]]] += streets.pop(key)
    labels = []
    for (es, eu), rows in streets.items():
        if es == eu:
            both = bilingue(es)
            if not both:
                continue
            es, eu = both
        joined = linemerge(list(lines[rows])) if len(rows) > 1 else lines[rows[0]]
        parts = [p for p in getattr(joined, 'geoms', [joined]) if p.length > 24]
        if not parts:
            continue
        rank = min(RANGO.get(kind[i], 4) for i in rows)
        length = sh.length(lines[rows])
        order = np.argsort(date[rows])
        year = int(date[rows][order][np.searchsorted(np.cumsum(length[order]), length.sum() * .4)])
        paths = []
        for p in sorted(parts, key=lambda p: -p.length)[:12]:
            points = np.round(np.array(sh.simplify(p, 1.5).coords)).astype(int)
            paths.append([int(v) for v in np.concatenate([points[:1], np.diff(points, axis=0)]).ravel()])
        labels.append([es, eu if eu != es else 0, rank, year, paths])
    labels.sort(key=lambda r: (r[2], r[0]))
    # Barrios y pueblos. Un barrio aparece cuando ya existe una cuarta parte de los edificios de alrededor; las aldeas, medievales, desde 1256.
    points, table = leer(folder / 'over/barrios.parquet', 'subtype', 'names', 'local_type')
    where = sh.points([np.mean(p, axis=0) for p, _ in census()])
    built = np.array([y or 9999 for _, y in census()])
    tree, places = sh.STRtree(where), {}
    for point, kind_, name, local in zip(points, table['subtype'], table['names'], table['local_type']):
        main = name['primary']
        common = dict(name['common'] or {})
        if kind_ == 'county' or common.get('es', '').startswith('Vitoria') or BARRIO_NO.search(main) or not sh.intersects(point, MARCO):
            continue
        es = common.get('es') or main
        eu = main if '/' not in main and main != es else common.get('eu') or main
        near = built[tree.query(point, 'dwithin', 320)]
        if len(near) > 5 and (es, eu) not in places and 'Cuadrilla' not in es:
            village = dict(local or []).get('en') in ('hamlet', 'village') or es in ALDEAS
            year = 1256 if village else BARRIOS.get(es) or int(np.sort(near)[len(near) // 4])
            places[es, eu] = [es, eu if eu != es else 0, *np.round([point.x, point.y]).astype(int).tolist(), year, len(near)]
    districts = sorted(places.values(), key=lambda r: -r[5])
    labels = dict(calles=labels, barrios=[r[:5] for r in districts])
    (HERE / 'rotulos.json').write_text(json.dumps(labels, ensure_ascii=False, separators=(',', ':')))
    print(len(layers), len(rings), 'puntos', head[:120], (HERE / 'plano.bin').stat().st_size, 'calles', len(labels['calles']), 'barrios', len(districts), (HERE / 'rotulos.json').stat().st_size)
    print({e: int(np.isin(date[ids], range(0, y + 1)).sum()) for e, y in enumerate(EPOCAS)})
    from collections import Counter
    print(Counter((a, b) for a, b, _ in layers))


if __name__ == '__main__':
    main()

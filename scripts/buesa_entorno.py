#!/usr/bin/env python3
"""Mide el entorno real del Buesa Arena y escribe los datos que usa su modelo 3D.

Uso: python3 scripts/buesa_entorno.py CACHE [arboles] [edificios] [vuelos] [archivo]   (sin nombres, todo)
Necesita NumPy, SciPy y Pillow. CACHE guarda las teselas descargadas.

- arboles: posición, altura, copa y color de cada árbol, de la malla fotográfica de 2026 de geoEuskadi.
- edificios: planta, altura y año del catastro que ya están en laboratorio3d/entorno.bin.
- vuelos: ortofotos de 500 × 500 m y la vista lejana, del WMS de geoEuskadi.
- archivo: copias ligeras de las fotos para el panel (-m, 900 px) y su tira de miniaturas (-s, 112 px).
Todo queda en metros respecto al centro del pabellón: x al este, z al sur, y sobre la explanada.
Fuente: Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi. Catastro: Diputación Foral de Álava.
"""
import base64
import concurrent.futures as cf
import io
import json
import re
import struct
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from build_city import census

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / 'modelos3d/buesa-arena'
X, Y = 526750, 4743800                 # origen de los datos de laboratorio3d
CENTRO = 529271.76, 4745782.6, 512.31  # eje del pabellón, ajustado sobre la malla, y cota de la explanada
CUPULA = 213.1, 13.4                   # centro de la cúpula trasladada
WMS = 'https://www.geo.euskadi.eus/WMS_ORTOARGAZKIAK?'
VUELOS = {1989: ('ORTO_1989', 1200), 1991: ('ORTO_1991', 1200), 1995: ('ORTO_1995', 1200), 2001: ('ORTO_2001', 1200),
          2007: ('ORTO_2007', 2048), 2011: ('ORTO_2011', 2048), 2012: ('ORTO_2012', 2048), 2019: ('ORTO_2019', 2048),
          2026: ('ORTO_VERDADERA_URBANA_2026', 2048)}


def pedir(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                return r.read()
        except OSError:
            if i == 3:
                raise


def malla(cache, radio):
    """Triángulos con color de las teselas más finas alrededor del pabellón."""
    t = json.loads((ROOT / 'laboratorio3d/fotogrametria.json').read_text())
    cx, cz = CENTRO[0] - X, Y - CENTRO[1]

    def abrir(i):
        ruta, file = t['rutas'][i], cache / f'{i}.glb'
        if not file.exists():
            file.write_bytes(pedir(t['servicio'] + ruta + '.glb'))
        b = file.read_bytes()
        size = struct.unpack('<I', b[12:16])[0]
        head, data = json.loads(b[20:20 + size]), b[28 + size:]
        prim = head['meshes'][0]['primitives'][0]

        def leer(k, kind, n):
            a = head['accessors'][k]
            v = head['bufferViews'][a['bufferView']]
            return np.frombuffer(data, kind, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
        p = leer(prim['attributes']['POSITION'], '<f4', 3).astype(float)
        uv = leer(prim['attributes']['TEXCOORD_0'], '<f4', 2)
        ids = leer(prim['indices'], '<u2' if head['accessors'][prim['indices']]['componentType'] == 5123 else '<u4', 1).reshape(-1, 3)
        v = head['bufferViews'][head['images'][0]['bufferView']]
        foto = Image.open(io.BytesIO(data[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
        ox, oz, oy = (v / 10 for v in t['origen'][i * 3:i * 3 + 3])
        return np.stack([p[:, 0] + ox - cx, p[:, 2] + oz + 510 - CENTRO[2], oy - p[:, 1] - cz], 1)[ids], uv[ids], np.asarray(foto)

    own = []
    for i, ruta in enumerate(t['rutas']):
        x, _, z, w, _, d = (v / 10 for v in t['caja'][i * 6:i * 6 + 6])
        if ruta.startswith('L2') and np.hypot(max(abs(x - cx) - w, 0), max(abs(z - cz) - d, 0)) < radio:
            own.append(i)
    with cf.ThreadPoolExecutor(6) as pool:
        yield from pool.map(abrir, own)


def arboles(cache):
    lado, n = 520, 1040
    alto, color = np.full((n, n), -99.), np.zeros((n, n, 3), np.uint8)
    rng = np.random.default_rng(7)
    for tri, uv, foto in malla(cache, 370):
        area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) / 2
        k = np.repeat(np.arange(len(tri)), np.clip((area * 14).astype(int), 3, 4000))
        u = rng.random((len(k), 2))
        u[u.sum(1) > 1] = 1 - u[u.sum(1) > 1]
        w = np.c_[1 - u.sum(1), u][..., None]
        p, t = (tri[k] * w).sum(1), (uv[k] * w).sum(1)
        h, a = foto.shape[:2]
        c = foto[np.clip((t[:, 1] * h).astype(int), 0, h - 1), np.clip((t[:, 0] * a).astype(int), 0, a - 1)]
        i, j = ((p[:, 2] + lado / 2) * n / lado).astype(int), ((p[:, 0] + lado / 2) * n / lado).astype(int)
        order = np.argsort(p[:, 1])
        order = order[((i >= 0) & (i < n) & (j >= 0) & (j < n))[order]]
        i, j, y, c = i[order], j[order], p[order, 1], c[order]
        up = y > alto[i, j]
        alto[i[up], j[up]], color[i[up], j[up]] = y[up], c[up]
    alto[alto < -50] = np.nan
    alto = alto[tuple(nd.distance_transform_edt(np.isnan(alto), return_distances=False, return_indices=True))]
    suelo = nd.gaussian_filter(nd.minimum_filter(nd.median_filter(alto, 3), 41), 20)
    h = alto - suelo
    suave = nd.gaussian_filter(np.clip(h, 0, 30), 1.2)
    r, g, b = (color[..., k].astype(int) for k in range(3))
    verde = nd.uniform_filter(((g > b + 8) & (g >= r - 22)).astype(float), 5)
    ii, jj = np.mgrid[:n, :n]
    x, z = (jj + .5) * lado / n - lado / 2, (ii + .5) * lado / n - lado / 2
    peak = ((nd.maximum_filter(suave, 7) == suave) & (suave > 1.3) & (verde > .45) & (np.hypot(x, z) > 67)
            & (np.hypot(x - CUPULA[0], z - CUPULA[1]) > 46))
    rows = []
    for i, j in zip(*np.where(peak)):
        near = np.s_[max(0, i - 3):i + 4, max(0, j - 3):j + 4]
        top, reach = h[near].max(), 1
        for q in range(1, 12):
            ring = [suave[np.clip(int(i + q * np.sin(t)), 0, n - 1), np.clip(int(j + q * np.cos(t)), 0, n - 1)]
                    for t in np.linspace(0, 2 * np.pi, 9)[:-1]]
            if np.median(ring) < top * .4:
                break
            reach = q
        c = np.median(color[near].reshape(-1, 3), 0).astype(int)
        rows += [round(x[i, j] * 10), round(z[i, j] * 10), round(min(top, 22) * 10), round(min(5, reach * .5 + .3) * 10),
                 int(c[0] << 16 | c[1] << 8 | c[2])]
    print(len(rows) // 5, 'árboles')
    return rows


def edificios():
    """El año llega de census(); la altura, de la columna de cuerpos del mismo archivo."""
    import zlib
    raw = zlib.decompress((ROOT / 'laboratorio3d/entorno.bin').read_bytes())
    size = int.from_bytes(raw[:4], 'little')
    head = json.loads(raw[4:4 + size])
    altos = np.frombuffer(raw, '<i2', head['cuerpos'], 4 + size + head['anillos'] * 8 + head['n'] * 4)
    cx, cz = CENTRO[0] - X, Y - CENTRO[1]
    out = []
    for (points, year), h in zip(census(), altos):
        p = np.array(points) - (cx, cz)
        d = np.hypot(*p.mean(0))
        # El propio pabellón y la cúpula se modelan aparte.
        if d < 75 or np.hypot(*(p.mean(0) - CUPULA)) < 50 or d > 1000 or h <= 0:
            continue
        out.append([int(year), int(h), *np.round(p * 10).astype(int).ravel().tolist()])
    print(len(out), 'cuerpos de edificios')
    return out


def horizonte():
    code = re.search(r'atob\("([^"]+)', (ROOT / 'mundo3d/engine/horizon.js').read_text())[1]
    return list(base64.b64decode(code)[::2])


def vuelos():
    def bajar(row):
        name, layer, size, lado, x, z, quality = row
        e, n = CENTRO[0] + x, CENTRO[1] - z
        q = dict(SERVICE='WMS', VERSION='1.1.1', REQUEST='GetMap', LAYERS=layer, STYLES='', SRS='EPSG:25830', FORMAT='image/jpeg',
                 WIDTH=size, HEIGHT=size, BBOX=f'{e - lado / 2},{n - lado / 2},{e + lado / 2},{n + lado / 2}')
        im = Image.open(io.BytesIO(pedir(WMS + urllib.parse.urlencode(q)))).convert('RGB')
        if np.asarray(im).std() < 4:
            raise ValueError(f'{layer} no cubre el pabellón')
        file = MODEL / 'fotos' / f'buesa-{name}.jpg'
        im.save(file, quality=quality, optimize=True, progressive=True)
        return file.name, file.stat().st_size
    rows = [(y, layer, size, 500, 100, 0, 80) for y, (layer, size) in VUELOS.items()]
    rows.append(('cerca', VUELOS[2026][0], 2560, 260, 0, 0, 78))
    rows.append(('lejos', 'ORTO_VERDADERA_2025', 2048, 3000, 0, 0, 74))
    with cf.ThreadPoolExecutor(4) as pool:
        print(*pool.map(bajar, rows), sep='\n')


def archivo():
    fotos = MODEL / 'fotos'
    for file in sorted(fotos.glob('buesa-*.jpg')):
        if file.stem.endswith(('-m', '-s')) or file.stem in ('buesa-cerca', 'buesa-lejos'):
            continue
        im = Image.open(file).convert('RGB')
        side = min(im.size)
        box = [(im.width - side) // 2, (im.height - side) // 2, (im.width + side) // 2, (im.height + side) // 2]
        im.crop(box).resize((112, 112), Image.LANCZOS).save(fotos / f'{file.stem}-s.jpg', quality=80)
        if im.width > 1000:
            im.resize((900, 900), Image.LANCZOS).save(fotos / f'{file.stem}-m.jpg', quality=82)


def main():
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    parts = sys.argv[2:] or ['arboles', 'edificios', 'vuelos', 'archivo']
    file = MODEL / 'materia/buesa-entorno.json'
    data = json.loads(file.read_text()) if file.exists() else {}
    if 'arboles' in parts:
        data['arboles'] = arboles(cache)
    if 'edificios' in parts:
        data['edificios'], data['horizonte'] = edificios(), horizonte()
    if 'vuelos' in parts:
        vuelos()
    if 'archivo' in parts:
        archivo()
    file.write_text(json.dumps(data, separators=(',', ':')))
    print(file.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()

"""Relieve de la llanada, cauce del Zadorra y montes del horizonte.

  python3 batalla3d/relieve.py CARPETA_DE_TRABAJO

Cotas: Terrain Tiles en AWS (Terrarium, aquí EU-DEM). Cauce: OpenStreetMap a través de Overture.
EU-DEM no resuelve un río de 25 m: el lecho se excava siguiendo el eje, con la lámina siempre descendente.
"""
import concurrent.futures as cf
import io
import json
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
from PIL import Image
from shapely.ops import linemerge
from sklearn.isotonic import isotonic_regression

from marco import H, MERC, PASO, W, X0, Z0, metros

HERE = Path(__file__).resolve().parent
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
MUNDO = 2 * np.pi * 6378137


def mosaico(cache, zoom, px, py):
    x0, x1, y0, y1 = (int(v) for v in (px.min() // 256, px.max() // 256, py.min() // 256, py.max() // 256))

    def una(c):
        file = cache / f'{zoom}-{c[0]}-{c[1]}.png'
        if not file.is_file():
            file.write_bytes(urllib.request.urlopen(URL.format(z=zoom, x=c[0], y=c[1]), timeout=60).read())
        a = np.asarray(Image.open(io.BytesIO(file.read_bytes())).convert('RGB')).astype(np.float32)
        return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    lista = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with cf.ThreadPoolExecutor(12) as ex:
        t = list(ex.map(una, lista))
    n = x1 - x0 + 1
    return np.vstack([np.hstack(t[k:k + n]) for k in range(0, len(t), n)]), x0 * 256, y0 * 256


def cotas(cache, x, z, zoom, sigma):
    mx, my = MERC(526750 + x, 4743800 - z)
    lado = 256 * 2 ** zoom
    px, py = (mx / MUNDO + .5) * lado, (.5 - my / MUNDO) * lado
    m, ox, oy = mosaico(cache, zoom, px, py)
    m = cv2.GaussianBlur(m, (0, 0), sigma)
    return cv2.remap(m, (px - ox - .5).astype(np.float32), (py - oy - .5).astype(np.float32), cv2.INTER_CUBIC)


def zadorra(cache):
    filas = pq.read_table(cache / 'raw/agua.parquet').to_pylist()
    lineas = []
    for r in filas:
        nombre = (r['names'] or {}).get('primary') or ''
        g = shapely.from_wkb(r['geometry'])
        if 'Zadorra' in nombre and 'secundario' not in nombre and g.geom_type == 'LineString':
            lineas.append(shapely.transform(g, metros, interleaved=False))
    partes = shapely.get_parts(linemerge(shapely.union_all(lineas, grid_size=.5)))
    eje = max(partes, key=lambda g: g.length)
    print('Zadorra:', [round(p.length) for p in sorted(partes, key=lambda g: -g.length)][:5])
    return eje if eje.coords[0][0] > eje.coords[-1][0] else shapely.reverse(eje)


def main(cache):
    (cache / 'dem').mkdir(exist_ok=True)
    x, z = np.meshgrid(X0 + np.arange(W) * PASO, Z0 + np.arange(H) * PASO)
    h = cotas(cache / 'dem', x.astype(float), z.astype(float), 13, 1.6)
    # La colina de Vitoria sale del MDT de 2017 (el de la ciudad en 3D); EU-DEM incluye allí los edificios.
    c = json.load(open(cache / 'colina.json'))
    n = c['n']
    k = np.array(c['h'], np.float32).reshape(n, n)
    i, j = (c['x0'] - X0) // PASO, (c['x0'] - Z0) // PASO
    v = h[j:j + n, i:i + n]
    r = np.hypot(x, z)[j:j + n, i:i + n]
    w = np.clip((2150 - r) / 1100, 0, 1)
    v[:] = v * (1 - w) + k * w
    eje = zadorra(cache)
    # Perfil del agua: mínimo del entorno, suavizado y siempre hacia abajo.
    s = np.arange(0, eje.length, 12)
    p = shapely.get_coordinates(shapely.line_interpolate_point(eje, s))
    dentro = (p[:, 0] > X0) & (p[:, 0] < X0 + (W - 1) * PASO) & (p[:, 1] > Z0) & (p[:, 1] < Z0 + (H - 1) * PASO)
    p = p[dentro]
    bajo = cv2.erode(h, np.ones((5, 5)))
    i, j = np.round((p[:, 0] - X0) / PASO).astype(int), np.round((p[:, 1] - Z0) / PASO).astype(int)
    agua = isotonic_regression(bajo[j, i].astype(float), increasing=False)
    agua = cv2.GaussianBlur(agua.astype(np.float32).reshape(1, -1), (0, 0), 25).ravel() - .6
    # Excavación: distancia al eje y cota del agua más cercana, para cada nodo.
    from scipy.spatial import cKDTree
    d, k = cKDTree(p).query(np.c_[x.ravel(), z.ravel()], distance_upper_bound=170)
    d, k = d.reshape(h.shape), k.reshape(h.shape)
    cerca = np.isfinite(d)
    nivel = np.zeros_like(h)
    nivel[cerca] = agua[k[cerca]]
    ancho = 13
    t = np.clip((d - ancho) / 26, 0, 1)
    ribera = nivel - 1.7 + 3.3 * t * t * (3 - 2 * t)
    u = np.clip((d - 40) / 120, 0, 1)
    u = u * u * (3 - 2 * u)
    h = np.where(cerca, ribera * (1 - u) + np.maximum(h, nivel + 1.6) * u, h)
    q = np.clip(np.round((h - 400) * 20), 0, 65535).astype(np.int32)
    delta = np.diff(q, axis=1, prepend=0)
    delta[1:, 0] = np.diff(q[:, 0])
    raw = delta.astype('<i2').view(np.uint8).reshape(H, W, 2)
    import gzip
    dat = HERE / 'datos'
    dat.mkdir(exist_ok=True)
    (dat / 'relieve.bin').write_bytes(gzip.compress(raw[..., 0].tobytes() + raw[..., 1].tobytes(), 9, mtime=0))
    np.save(cache / 'h.npy', h.astype(np.float32))
    rio = np.c_[p, agua][::2]
    json.dump([[round(float(a), 1) for a in r] for r in rio], open(cache / 'rio.json', 'w'))
    # Montes del horizonte: 128 km de lado cada 500 m.
    n = 257
    a = (np.arange(n) - n // 2) * 500.
    x, z = np.meshgrid(a - 4000, a + 1000)
    lejos = np.clip(np.round(cotas(cache / 'dem', x, z, 9, .7)), 0, 65535).astype('<u2')
    (dat / 'horizonte.bin').write_bytes(gzip.compress(lejos.tobytes(), 9, mtime=0))
    print(f'{W}×{H} · {h.min():.0f}–{h.max():.0f} m · agua {agua[0]:.0f}→{agua[-1]:.0f} m',
          [(f.name, f.stat().st_size) for f in dat.iterdir()])


if __name__ == '__main__':
    main(Path(sys.argv[1]))

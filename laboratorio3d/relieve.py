"""Relieve del entorno en el encuadre del atlas (X al este, Z al sur, metros sobre la cota 510).

Fuente: Terrain Tiles en AWS (Mapzen/Tilezen, formato Terrarium), que en esta zona proceden de EU-DEM.
La colina usa el MDT 2017 de geoEuskadi de la malla del paseo (3 m). Aquí solo se prepara lo que queda fuera.

  python3 laboratorio3d/relieve.py CARPETA_DE_TESELAS

Requiere NumPy y Pillow. El resultado, `relieve.bin`, se versiona.
"""
import io
import math
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
ZOOM = 13
SIDE, STEP = 481, 50  # 24 km de lado
BOX = (-303568.25139325694, 5283233.975546054, -290877.8294428238, 5295561.814012188)  # EPSG:3857, el del atlas
WORLD = 2 * math.pi * 6378137


def pixels(x, z):
    """Del encuadre del atlas a píxeles globales de la pirámide de teselas."""
    mx = BOX[0] + (.48 + x / 9300) * (BOX[2] - BOX[0])
    my = BOX[3] - (.53 + z / 9040) * (BOX[3] - BOX[1])
    size = 256 * 2 ** ZOOM
    return (mx / WORLD + .5) * size, (.5 - my / WORLD) * size


def tile(cache, x, y):
    file = cache / f'{ZOOM}-{x}-{y}.png'
    if not file.is_file():
        file.write_bytes(urllib.request.urlopen(URL.format(z=ZOOM, x=x, y=y), timeout=60).read())
    rgb = np.asarray(Image.open(io.BytesIO(file.read_bytes())).convert('RGB')).astype(np.float32)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    axis = (np.arange(SIDE) - SIDE // 2) * STEP
    x, z = np.meshgrid(axis, axis)
    px, py = pixels(x, z)
    x0, x1 = int(px.min() - 4) // 256, int(px.max() + 4) // 256
    y0, y1 = int(py.min() - 4) // 256, int(py.max() + 4) // 256
    mosaic = np.vstack([np.hstack([tile(cache, a, b) for a in range(x0, x1 + 1)]) for b in range(y0, y1 + 1)])
    # Media en el entorno de cada nodo: el paso de la malla es mayor que el píxel de origen.
    pad = 2
    total = sum(np.roll(mosaic, (i, j), (0, 1)) for i in range(-pad, pad + 1) for j in range(-pad, pad + 1))
    mosaic = total / (2 * pad + 1) ** 2
    u, v = px - x0 * 256 - .5, py - y0 * 256 - .5
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    a, b = u - i, v - j
    h = ((mosaic[j, i] * (1 - a) + mosaic[j, i + 1] * a) * (1 - b)
         + (mosaic[j + 1, i] * (1 - a) + mosaic[j + 1, i + 1] * a) * b) - 510
    # EU-DEM es un modelo de superficie: en la ciudad incluye parte de los edificios. La diferencia mediana con el
    # MDT 2017 en el borde de la malla fina es de 5 m, que se descuentan en el casco urbano actual.
    h -= 5 * np.exp(-(np.hypot(x, z) / 2700) ** 4)
    q = np.clip(np.round((h + 200) * 10), 0, 65535).astype(np.int32)  # decímetros, con margen de 200 m
    delta = np.diff(q, axis=1, prepend=0)
    delta[1:, 0] = np.diff(q[:, 0])
    assert abs(delta).max() < 32768
    raw = delta.astype('<i2')
    # Bytes bajos y altos por separado: Brotli y gzip los comprimen mucho mejor.
    data = raw.view(np.uint8).reshape(SIDE, SIDE, 2)
    (HERE / 'relieve.bin').write_bytes(data[..., 0].tobytes() + data[..., 1].tobytes())
    print(f'{SIDE}×{SIDE} cada {STEP} m · {h.min() + 510:.0f}–{h.max() + 510:.0f} m s. n. m.')
    np.save(cache / 'relieve.npy', h)


if __name__ == '__main__':
    main(Path(sys.argv[1]))

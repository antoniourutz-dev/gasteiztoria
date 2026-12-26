"""Perfil de los montes visto desde el casco de Vitoria, para el cielo del paseo a pie.

Fuente: Terrain Tiles en AWS (Mapzen/Tilezen, formato Terrarium; en esta zona, EU-DEM).
Para cada rumbo guarda el ángulo más alto del terreno entre 1,5 y 45 km, con la curvatura
de la Tierra y una refracción media. El resultado es `engine/horizon.js`, que se versiona.

  python3 mundo3d/horizonte.py CARPETA_DE_TESELAS
"""
import base64
import io
import math
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
ZOOM, LAT, LON, EYE = 11, 42.8492, -2.6712, 548  # Plaza de la Virgen Blanca y ojo a pie en la colina
COUNT = 1024


def tile(cache, x, y):
    file = cache / f'{ZOOM}-{x}-{y}.png'
    if not file.is_file():
        file.write_bytes(urllib.request.urlopen(URL.format(z=ZOOM, x=x, y=y), timeout=60).read())
    rgb = np.asarray(Image.open(io.BytesIO(file.read_bytes())).convert('RGB')).astype(np.float32)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    size = 256 * 2 ** ZOOM
    cx = (LON + 180) / 360 * size
    cy = (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) / 2 * size
    metre = size / (2 * math.pi * 6378137 * math.cos(math.radians(LAT)))
    d = np.geomspace(1500, 45000, 900)
    best = np.zeros(COUNT)
    reach = int(45000 * metre) + 2
    x0, x1 = int(cx - reach) // 256, int(cx + reach) // 256
    y0, y1 = int(cy - reach) // 256, int(cy + reach) // 256
    land = np.vstack([np.hstack([tile(cache, a, b) for a in range(x0, x1 + 1)]) for b in range(y0, y1 + 1)])
    for i in range(COUNT):
        a = ((i + .5) / COUNT - .5) * 2 * math.pi  # 0 al norte, positivo al este
        u = (cx + np.sin(a) * d * metre - x0 * 256).astype(int)
        v = (cy - np.cos(a) * d * metre - y0 * 256).astype(int)
        h = land[v, u] - d * d * .87 / (2 * 6371000) - EYE
        best[i] = max(0, np.arctan2(h, d).max())
    top = best.argmax()
    print(f'Máximo {math.degrees(best[top]):.2f}° al rumbo {((top + .5) / COUNT - .5) * 360 % 360:.0f}°')
    q = np.clip(np.round(best / .25 * 255), 0, 255).astype(np.uint8)
    code = base64.b64encode(q.tobytes()).decode()
    Path(__file__).with_name('engine').joinpath('horizon.js').write_text(
        '// Perfil real de los montes que rodean Vitoria. Lo genera mundo3d/horizonte.py.\n'
        f'const horizon = Uint8Array.from(atob("{code}"), (c) => c.charCodeAt(0));\n', encoding='utf-8')


if __name__ == '__main__':
    main(Path(sys.argv[1]))

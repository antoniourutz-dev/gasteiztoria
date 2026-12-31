"""Campo alrededor de la ciudad antes de 1900: parcelas, caminos y arbolado reales, sin la ciudad.

  python3 laboratorio3d/paisaje.py

Parte del suelo que preparó `batalla3d/suelo.py`: el vuelo de 1956-57, anterior a la concentración parcelaria,
coloreado y sin lo construido después de 1813. Aquí se quita también la villa de 1813, porque cada época dibuja la suya.
La forma de las parcelas es la del vuelo; su cultivo y su color en cada siglo son una estimación.
Salen `paisaje.webp` (24,6 × 20,5 km), `vega.webp` (4,1 km en torno a la colina) y `campo.bin` (caminos y árboles).
"""
import gzip
import zlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
D, S = HERE.parent / 'batalla3d/datos', HERE / 'piel'
X0, Z0 = -16384, -9216
VX, VZ, VL = -2048, -2304, 4096  # recuadro de la vega


def pegar(img, res, ox, oz, cx, cz, rx, rz, dx, dz, pluma):
    """Copia campo de `dx, dz` metros más allá sobre una elipse, en espejo y con el borde fundido."""
    h, w = img.shape[:2]
    y, x = np.mgrid[:h, :w].astype(np.float32)
    x, y = ox + (x + .5) * res - cx, oz + (y + .5) * res - cz
    t = np.arctan2(y, x)
    onda = 1 + .07 * np.sin(5 * t) + .05 * np.sin(9 * t + 1)
    d = (np.sqrt((x / rx) ** 2 + (y / rz) ** 2) / onda - 1) * min(rx, rz)
    k = np.clip(.5 - d / pluma, 0, 1)[..., None]
    k = k * k * (3 - 2 * k)
    col = int(round((2 * (cx - ox) + dx) / res)) - w
    otro = np.roll(img[:, ::-1], (-int(round(dz / res)), col), (0, 1))
    return img * (1 - k) + otro * k


def tono(a):
    """Verano de la Llanada: menos verde vivo y más tierra; conserva la forma de cada suerte."""
    lab = cv2.cvtColor(np.clip(a / 255, 0, 1).astype(np.float32), cv2.COLOR_RGB2LAB)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    verde = np.clip(-A / 22, 0, 1)
    lab[..., 0] = np.where(L > 70, 70 + (L - 70) * .55, L) - 5
    lab[..., 1] = A * (1 - .30 * verde) + 1.2
    lab[..., 2] = B * (1 - .20 * verde) * .92
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


def guardar(a, nombre, lados, q):
    for sufijo, (w, h) in lados.items():
        im = Image.fromarray((cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA) * 255 + .5).astype(np.uint8))
        im.save(S / f'{nombre}{sufijo}.webp', quality=q, method=6)
        print(nombre + sufijo, w, h, (S / f'{nombre}{sufijo}.webp').stat().st_size)


def despejar(a, res):
    """Quita las manchas oscuras de árboles y setos que trae la foto: cerca de la ciudad cada época planta los suyos."""
    luz = a.mean(-1)
    lleno = cv2.morphologyEx(cv2.GaussianBlur(luz, (0, 0), 1.2), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    lleno = cv2.GaussianBlur(np.maximum(lleno, cv2.GaussianBlur(luz, (0, 0), 26) * .9), (0, 0), 3)
    h, w = luz.shape
    y, x = np.mgrid[:h, :w].astype(np.float32) * res
    borde = np.minimum.reduce([x, y, w * res - x, h * res - y])
    k = np.clip((borde - 150) / 500, 0, 1) 
    # Solo lo mucho más oscuro que su parcela; el surco y el grano del cultivo se quedan.
    k = (k * np.clip((lleno * .74 - luz) / .07, 0, 1))[..., None]
    campo = np.dstack([cv2.GaussianBlur(c, (0, 0), 9) for c in cv2.split(a)])
    campo = campo * (lleno * .86 / np.maximum(campo.mean(-1), .04))[..., None]
    return a * (1 - k) + campo * k


gen = np.asarray(Image.open(D / 'suelo.webp').convert('RGB'), np.float32)
gen = pegar(gen, 8, X0, Z0, 40, -340, 340, 520, -1500, 700, 120)
guardar(tono(gen), 'paisaje', {'': (2048, 1707), '-m': (1024, 853)}, 72)

mos = np.zeros((4096, 4096, 3), np.float32)
for a, i in enumerate((3, 4)):
    for b, j in enumerate((1, 2)):
        mos[b * 2048:(b + 1) * 2048, a * 2048:(a + 1) * 2048] = np.asarray(Image.open(D / f'suelo-{i}-{j}.webp').convert('RGB'))
# La villa y sus rondas, y la banda que dejó el ferrocarril.
mos = pegar(mos, 2, -4096, -5120, 40, -340, 330, 500, -900, -60, 90)
y, x = np.mgrid[:4096, :4096].astype(np.float32) * 2
x, y = x - 4096, y - 5120
via = np.interp(x, [-2000, -900, 200, 1500, 2500], [330, 430, 545, 545, 470]) + 14 * np.sin(x / 61) + 9 * np.sin(x / 23)
k = np.clip(1.5 - np.abs(y - via) / 58, 0, 1)[..., None]
mos = mos * (1 - k) + np.roll(mos, (-440, -120), (0, 1)) * k
a, b = (VX + 4096) // 2, (VZ + 5120) // 2
guardar(np.clip(despejar(tono(mos[b:b + VL // 2, a:a + VL // 2]), 2), 0, 1), 'vega', {'': (2048, 2048), '-m': (1024, 1024)}, 74)

mapa = json.loads((D / 'mapa.json').read_text())
raw = (D / 'arboles.bin').read_bytes()
raw = np.frombuffer(gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw, np.uint8)
n = mapa['arboles']
eje = [np.cumsum(raw[c * n * 2:c * n * 2 + n].astype(np.int64) | raw[c * n * 2 + n:c * n * 2 + 2 * n].astype(np.int64) << 8) & 65535 for c in (0, 1)]
x, z, t = eje[0] / 2 + X0, eje[1] / 2 + Z0, raw[n * 4:n * 5]
ok = np.hypot(x, z + 300) < 7000
print('árboles', ok.sum(), 'a menos de 2 km', (np.hypot(x, z + 300) < 2000).sum())
orden = np.argsort(np.hypot(x[ok], z[ok] + 300))
caminos = [[round(v) for p in c for v in p] for k, c in mapa['caminos'].items() if k in ('real-burgos', 'real-francia', 'bilbao', 'gamarra', 'salvatierra', 'subijana')]
caminos = [[v for i in range(0, len(c), 2) if np.hypot(c[i], c[i + 1]) < 9000 for v in c[i:i + 2]] for c in caminos]
cab = json.dumps({'n': int(ok.sum()), 'caminos': caminos}, separators=(',', ':')).encode()
cab += b' ' * (-(len(cab) + 4) % 4)
blob = np.uint32(len(cab)).tobytes() + cab + np.stack([x[ok][orden], z[ok][orden]], 1).round().astype('<i2').tobytes() + t[ok][orden].tobytes()
(HERE / 'campo.bin').write_bytes(zlib.compress(blob, 9))
print('campo.bin', (HERE / 'campo.bin').stat().st_size)

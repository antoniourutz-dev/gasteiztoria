"""Campo reciente alrededor de la ciudad, a 12 m por píxel: la ortofoto de 2025 y la de 1991 (para 1977 y 1991) de geoEuskadi.

  python3 laboratorio3d/campo.py CARPETA_2025 CARPETA_1991
Cada carpeta lleva 16 recortes I_J.jpg de 6144 × 5120 m (capas 191 y 8), de noroeste a sureste.
Salen `piel/campo-2025(-m).webp` y `piel/campo-1991(-m).webp`, con el mismo encuadre que `paisaje.webp`.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent / 'piel'


def juntar(folder):
    a = np.vstack([np.hstack([cv2.imread(f'{folder}/{i}_{j}.jpg') for i in range(4)]) for j in range(4)])
    a = cv2.resize(a, (2048, 1707), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.cvtColor(a, cv2.COLOR_BGR2LAB)


def guardar(lab, year):
    a = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), 0, 1)
    for s, size, q in (('', (2048, 1707), 74), ('-m', (1024, 853), 72)):
        b = (cv2.resize(a, size, interpolation=cv2.INTER_AREA) * 255).round().astype(np.uint8)
        cv2.imwrite(str(S / f'campo-{year}{s}.webp'), b, [cv2.IMWRITE_WEBP_QUALITY, q])
        print(year, size, (S / f'campo-{year}{s}.webp').stat().st_size)


hoy, antes = juntar(sys.argv[1]), juntar(sys.argv[2])
# Algo más de color y menos velo que el original.
hoy[..., 0] = np.clip((hoy[..., 0] - 50) * 1.08 + 49, 0, 96)
hoy[..., 1:] *= 1.22
guardar(hoy, 2025)
# La película de 1991 ha virado: cada canal toma el recorrido de la foto de 2025, sin llegar a igualarla del todo.
q = np.linspace(1, 99, 40)
for k in range(3):
    a, b = np.percentile(antes[..., k], q), np.percentile(hoy[..., k], q)
    antes[..., k] = np.interp(antes[..., k], a, a * .1 + b * .9)
guardar(antes, 1991)

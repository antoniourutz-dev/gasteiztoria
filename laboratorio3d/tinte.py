#!/usr/bin/env python3
"""Color de los vuelos en blanco y negro (1932, 1956, 1977) y nivelado del de 1991.

Uso: tinte.py CARPETA, con lo que escribe reconocer.py. Escribe piel/tinte-AÑO(-m).webp: a la izquierda, el color estimado
de cada zona a 4 m por píxel; a la derecha, cuánta luz tenía la fotografía allí. El visor pone el detalle con la foto.
El color es una estimación: sale de comparar cada vuelo con la ortofoto en color de 2012.
"""
import sys
from pathlib import Path
import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
VUELOS = {1932: ('174', {'174': 1}), 1956: ('1', {'1': .5, '181': .5}), 1977: ('3', {'3': 1}), 1991: ('8', {'8': 1})}
M = 1500                                # ±3 km a 4 m por píxel
# Tono de referencia de cada superficie, en Lab: tejado y copa de árbol. El suelo va de la hierba, oscura, al rastrojo y el camino, claros.
TEJA, COPA = (13., 19.), (-11., 19.)
SUELO_L, SUELO_A, SUELO_B = (20, 38, 52, 64, 76, 90), (-9., -9.5, -6., 1.5, 3.5, 1.5), (14., 21., 24., 23., 19., 9.)


def colorear(ab, light, roof, tree):
    """El cálculo se queda corto de color por prudencia: se amplía lo que distingue y se acerca al tono de cada superficie."""
    soft = cv2.GaussianBlur(light, (0, 0), 2.5)
    ground = np.dstack([np.interp(soft, SUELO_L, SUELO_A), np.interp(soft, SUELO_L, SUELO_B)])
    # Entre casas manda la calle: tierra pisada o pavimento, menos verde cuanto más clara.
    urbe = np.clip(cv2.GaussianBlur(roof, (0, 0), 11) * 2.4 - .25, 0, 1) * np.interp(soft, (30, 50), (.35, .85))
    ground = ground + (np.array((1.8, 9.)) - ground) * urbe[..., None]
    media = cv2.GaussianBlur(ab.astype('f4'), (0, 0), 90)
    own = (ab - media) * 1.5
    out = ground + own
    for w, tone, k in ((roof, TEJA, .9), (tree, COPA, .85)):
        w = (np.clip(w * 1.5 - .3, 0, 1) * k)[..., None]
        tone = np.array(tone) * (np.clip((104 - soft) / 40, .45, 1)[..., None] if tone is TEJA else 1)
        out = out * (1 - w) + (tone + own * .5) * w
    return cv2.GaussianBlur(out.astype('f4'), (0, 0), .8)


def main():
    folder = Path(sys.argv[1])
    load = lambda v, k: np.load(folder / f'p{v}-{k}.npy', mmap_mode='r')
    low = lambda a, s=(M, M): cv2.resize(np.asarray(a), s, interpolation=cv2.INTER_AREA).astype('f4')
    for year, (own, mix) in VUELOS.items():
        total = sum(mix.values())
        ab, light, roof, tree = (0, 0, 0, 0)
        for v, k in mix.items():
            lab = np.array(load(v, 'lab')).astype('f4')
            ab = ab + low(lab[..., :2] * 25) * k / total
            light = light + low(lab[..., 2] * 25 + 55) * k / total
            # Un tejado tiene altura: así no se toma por ciudad un campo claro.
            high = np.clip((cv2.GaussianBlur(low(load(v, 'alto')) / 4, (0, 0), 1.5) - .9) / 1.1, 0, 1)
            roof = roof + low(load(v, 'ed')) / 255 * high * k / total
            tree = tree + low(load(v, 'arb')) / 255 * k / total
        ab = colorear(ab, light, roof, tree)
        photo = np.load(folder / f'v{own}.npy', mmap_mode='r')
        if photo.ndim == 3:
            photo = np.asarray(photo).astype('f4').mean(-1)
        gray = low(photo.astype('f4') if photo.dtype != np.uint8 else photo) / 255
        # Luz: la del cálculo, a media escala, para que las sombras y los claros los ponga la fotografía.
        soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
        light = np.clip(soft(light, 2.2) * 1. + 1., 22, 84)
        color = np.clip(cv2.cvtColor(np.dstack([light, ab]).astype('f4'), cv2.COLOR_LAB2BGR), 0, 1)
        local = soft(gray ** 2.2, 2.2) ** (1 / 2.2)
        out = np.hstack([color, np.repeat(local[..., None], 3, 2)])
        out = (out * 255).round().astype('u1')
        cv2.imwrite(str(HERE / f'piel/tinte-{year}.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 82])
        cv2.imwrite(str(HERE / f'piel/tinte-{year}-m.webp'), cv2.resize(out, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
        print(year, [(HERE / f'piel/tinte-{year}{s}.webp').stat().st_size for s in ('', '-m')], 'L', light.mean().round(1), 'ab', ab.mean((0, 1)).round(1), flush=True)


if __name__ == '__main__':
    main()

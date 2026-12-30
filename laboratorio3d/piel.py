"""Materiales fotográficos de la ciudad dibujada, en dos tiras: color relativo y relieve.

  python3 laboratorio3d/piel.py

Cada capa mide 512 × 512 y se guarda respecto a su propio tono medio: el color lo pone el edificio o el suelo.
La segunda tira lleva la inclinación de la superficie en rojo y verde y su altura en azul.
Las fotos son las que ya usan los modelos de Mendizorrotza y de la batalla (Poly Haven, CC0).
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
B, M = HERE.parent / 'batalla3d/datos/figuras', HERE.parent / 'modelos3d/mendizorrotza/materia'
N = 512
# Mismo orden que CAPA en web/piel.mjs. (imagen, relieve o fuerza con que se deduce, cuánto color propio conserva)
CAPAS = [('teja', B / 'casa-teja.webp', B / 'casa-teja-n.webp', .55), ('muro', B / 'casa-muro.webp', B / 'casa-muro-n.webp', .6),
         ('sillar', B / 'casa-sillar.webp', B / 'casa-sillar-n.webp', .55), ('cal', M / 'cal.webp', 1.2, .3),
         ('madera', M / 'viga.webp', 2.5, .5), ('paja', B / 'suelo-paja.webp', 3., .6), ('adoquin', M / 'adoquin.webp', 3., .5),
         ('tierra', M / 'albero.webp', 1.6, .5), ('prado', B / 'suelo-prado.webp', B / 'suelo-prado-n.webp', .8),
         ('rastrojo', B / 'suelo-paja.webp', B / 'suelo-paja-n.webp', .7), ('barro', B / 'suelo-barro.webp', B / 'suelo-barro-n.webp', .6),
         ('ladrillo', None, 2.2, 1.)]


def abrir(f):
    return np.asarray(Image.open(f).convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 255


def ladrillo():
    """Aparejo a soga, 24 × 5 cm con llaga clara. La capa abarca 2 × 2 m."""
    r = np.random.default_rng(3)
    y, x = np.mgrid[:N, :N] / N
    filas, largo = 32, 8
    f = np.floor(y * filas).astype(int)
    u = x * largo + .5 * (f % 2)
    c = np.floor(u).astype(int) % largo
    tono = r.normal(1, .10, (filas, largo, 1)) * np.stack([r.normal(1, .03, (filas, largo)), r.normal(.98, .04, (filas, largo)), r.normal(.95, .05, (filas, largo))], -1)
    junta = np.minimum(np.minimum(u % 1, 1 - u % 1) * largo, np.minimum(y * filas % 1, 1 - y * filas % 1) * 4)
    k = np.clip((junta - .28) / .3, 0, 1)[..., None]
    grano = nd.gaussian_filter(r.normal(0, 1, (N, N)), 1.2, mode='wrap')[..., None]
    a = np.array([.62, .36, .26]) * tono[f, c] * (1 + .10 * grano) * k + np.array([.66, .60, .52]) * (1 - k)
    return np.clip(a, 0, 1).astype(np.float32), k[..., 0] * .8 + .1 * grano[..., 0]


color, relieve = [], []
for nombre, foto, norma, propio in CAPAS:
    alto = None
    if foto is None:
        a, alto = ladrillo()
    else:
        a = abrir(foto)
    if nombre == 'paja':
        # Techo vegetal: la misma paja, peinada en el sentido de la caída y a hiladas.
        g = nd.gaussian_filter1d(np.random.default_rng(5).normal(0, 1, (N, N)), 26, axis=0, mode='wrap')
        g = (g - g.mean()) / g.std()
        y = np.mgrid[:N, :N][0] / N
        hil = (y * 4) % 1
        a = nd.gaussian_filter1d(a, 9, axis=0, mode='wrap') * (1 + .17 * g + .16 * (hil - .5))[..., None]
        alto = .5 + .16 * g + .5 * hil
    if nombre == 'madera':
        a = np.concatenate([a[:, k * N // 4:(k + 1) * N // 4] * (.82 + .1 * ((k * 7) % 4)) for k in range(4)], 1)
    lin = a ** 2.2
    media = lin.reshape(-1, 3).mean(0)
    gris = lin @ [.3, .59, .11]
    rel = (lin / media) * propio + (gris / gris.mean())[..., None] * (1 - propio)
    # 0,5 es el tono medio: el sombreado multiplica por dos el cuadrado de lo leído.
    color.append(np.clip(np.sqrt(rel / 4), 0, 1))
    if isinstance(norma, Path):
        n = abrir(norma)
        out = np.stack([n[..., 0], n[..., 1], n[..., 2]], -1)
        h = nd.gaussian_filter(gris, 1)
        h = np.clip((h - np.percentile(h, 3)) / (np.percentile(h, 97) - np.percentile(h, 3)), 0, 1)
        out[..., 2] = h
    else:
        h = gris if alto is None else alto
        h = nd.gaussian_filter(h, .8, mode='wrap')
        h = (h - h.mean()) / (h.std() * 4) + .5
        gx, gy = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * norma, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * norma
        l = np.sqrt(gx ** 2 + gy ** 2 + 1)
        out = np.stack([gx / l * .5 + .5, gy / l * .5 + .5, np.clip(h, 0, 1)], -1)
    relieve.append(out)
for nombre, capas, q in (('color', color, 80), ('relieve', relieve, 78)):
    im = Image.fromarray((np.concatenate(capas, 0) * 255 + .5).clip(0, 255).astype(np.uint8))
    im.save(HERE / f'piel/{nombre}.webp', quality=q, method=6)
    im.resize((N // 2, N // 2 * len(capas)), Image.LANCZOS).save(HERE / f'piel/{nombre}-m.webp', quality=q, method=6)
for f in sorted((HERE / 'piel').glob('*.webp')):
    print(f.name, f.stat().st_size)

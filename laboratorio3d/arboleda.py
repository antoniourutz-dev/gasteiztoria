"""Árboles de la ciudad dibujada, vistos desde cuatro alturas y cuatro lados.

  python3 laboratorio3d/arboleda.py

Cada especie se construye rama a rama y hoja a hoja y se fotografía una vez. En pantalla, un árbol es un solo
cuadrado que elige la foto según desde dónde se mira. Salen tres imágenes: color, recorte y relieve.
Filas: altura de la mirada (6, 32, 57 y 84 grados). Columnas: giro (0, 90, 180 y 270 grados). Bloques de 4 × 2 especies.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
LADO, SOBRE = 128, 4
ALZA = np.radians([6, 32, 57, 84])
r = np.random.default_rng(1181)
# nombre, radio de la copa / altura, altura del centro, semieje vertical, ramos, hojas, tamaño del ramo, color de hoja, variación
ESPECIES = [
    ('quejigo', .47, .60, .37, 44, 52000, .150, (.105, .150, .042), .17),
    ('haya', .36, .60, .40, 40, 52000, .125, (.092, .165, .044), .15),
    ('encina', .45, .57, .36, 54, 60000, .130, (.074, .105, .046), .12),
    ('chopo', .115, .55, .45, 46, 34000, .066, (.098, .170, .046), .16),
    ('aliso', .30, .60, .39, 30, 30000, .120, (.120, .185, .060), .20),
    ('frutal', .47, .62, .34, 24, 24000, .150, (.150, .205, .062), .20),
    ('mata', .54, .42, .42, 22, 42000, .200, (.108, .140, .050), .20),
    ('castano', .45, .57, .42, 60, 64000, .135, (.080, .150, .038), .13),
]


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)


def arbol(radio, centro, semi, ramos, hojas, talla, color, var, nombre):
    """Puntos con posición, normal y color. La altura del árbol es 1 y el pie está en el origen."""
    c = np.array([0, centro, 0])
    g = np.arange(ramos) + .5
    y = 1 - 2 * g / ramos
    a = g * 2.39996 + r.normal(0, .25, ramos)
    dirs = np.stack([np.sqrt(1 - y * y) * np.cos(a), y, np.sqrt(1 - y * y) * np.sin(a)], 1)
    ancho = 1 + .16 * np.sin(a * 2 + r.uniform(0, 6)) + r.normal(0, .07, ramos)
    hondo = r.uniform(.62, .90, ramos)
    p = c + dirs * np.array([radio, semi, radio]) * (hondo * ancho)[:, None]
    if nombre == 'chopo':
        p[:, 1] = r.uniform(.12, .97, ramos)
        f = np.sin(np.clip((p[:, 1] - .05) / .97, 0, 1) ** .72 * np.pi) ** .6
        p[:, [0, 2]] = np.stack([np.cos(a), np.sin(a)], 1) * (radio * f * r.uniform(.25, .9, ramos))[:, None]
    p[:, 1] = np.maximum(p[:, 1], .10 if nombre == 'mata' else .22)
    tam = talla * r.uniform(.75, 1.25, ramos)
    dueno = r.choice(ramos, hojas, p=tam ** 2 / (tam ** 2).sum())
    v = unit(r.normal(size=(hojas, 3)))
    v[:, 1] = np.where((v[:, 1] < -.2) & (r.random(hojas) < .7), -v[:, 1], v[:, 1])
    rad = r.random(hojas) ** .28 * (1 + .30 * np.sin(v[:, 0] * 7 + dueno) * np.sin(v[:, 2] * 6 + dueno * 2))
    achata = np.array([1.12, .74 if nombre != 'chopo' else 1.9, 1.12])
    q = p[dueno] + v * achata * (rad * tam[dueno])[:, None]
    q[:, 1] = np.clip(q[:, 1], .03, 1.02)
    fuera = unit((q - c) / np.array([radio, semi, radio]) ** 1.5)
    n = unit(v * 1.0 + fuera * .55 + r.normal(0, .33, (hojas, 3)) + [0, .16, 0])
    k = np.array(color) * np.exp(r.normal(0, var, (hojas, 1))) * np.exp(r.normal(0, .10, ramos))[dueno][:, None]
    k = k * (1 + (r.random((hojas, 1)) - .5) * np.array([.42, .1, -.2]))
    # Tronco y ramas gruesas.
    pies, tn, tk = [], [], []
    def rama(a0, b0, r0, r1):
        m = max(20, int(np.linalg.norm(b0 - a0) * 900))
        t, w = r.random(m * 5), r.random(m * 5) * 2 * np.pi
        e = unit(b0 - a0)
        s = unit(np.cross(e, [.31, .2, .93]))
        o = np.cross(e, s)
        d = s * np.cos(w)[:, None] + o * np.sin(w)[:, None]
        pies.append(a0 + (b0 - a0) * t[:, None] + d * (r0 + (r1 - r0) * t)[:, None])
        tn.append(d)
        tk.append(np.array([.115, .088, .060]) * np.exp(r.normal(0, .28, (m * 5, 1))))
    if nombre != 'mata':
        g0 = .019 if nombre in ('chopo', 'aliso') else .030
        cruz = np.array([.01, .30 if nombre != 'frutal' else .26, .0])
        rama(np.zeros(3), cruz, g0 * 1.35, g0)
        for i in r.choice(ramos, min(ramos, 16), replace=False):
            rama(cruz, p[i], g0 * .62, .004)
    return np.concatenate([q, *pies]), np.concatenate([n, *tn]), np.concatenate([k, *tk]), len(q)


def luz(q, hojas):
    """Cuánta luz del cielo llega a cada hoja: se atraviesa la copa en doce direcciones."""
    N = 56
    esc = N / 1.3
    def celda(p):
        return tuple(np.clip(((p + [.65, .1, .65]) * esc).astype(int), 0, N - 1).T)
    d = np.zeros((N, N, N), np.float32)
    np.add.at(d, celda(q[:hojas]), 1)
    d = nd.gaussian_filter(d, .8) / hojas * 1500
    out = 0
    dirs = [(0, 1, 0)] + [(np.cos(a) * .7, .72, np.sin(a) * .7) for a in np.arange(5) * 1.2566] + [(np.cos(a) * .97, .22, np.sin(a) * .97) for a in np.arange(6) * 1.0472]
    w = [1.6] + [1.2] * 5 + [.62] * 6
    for v, k in zip(dirs, w):
        s = 0
        for t in np.arange(1, 14):
            s = s + d[celda(q + np.array(v) * t * .032)]
        out = out + k * np.exp(-s * .30)
    return out / sum(w)


def foto(q, n, k, ao, hojas, el, az):
    L = LADO * SOBRE
    d = np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)])
    der = np.array([np.cos(az), 0, -np.sin(az)])
    arr = np.cross(d, der)
    c = q - [0, .5, 0]
    x, y, z = c @ der, c @ arr, c @ d
    px, py = (x / 1.2 + .5) * L, (.5 - y / 1.2) * L
    nv = np.stack([n @ der, n @ arr, n @ d], 1)
    # Una hoja que da la espalda se ve por el envés, con la normal suavizada hacia fuera.
    nv[:, 2] = np.abs(nv[:, 2]) * .8 + .2
    nv = unit(nv)
    orden = np.argsort(z)
    col = np.zeros((L, L, 3), np.float32)
    nor = np.zeros((L, L, 3), np.float32)
    alf = np.zeros((L, L), np.float32)
    tono = k * (.16 + .84 * ao)[:, None]
    forma = [(i, j) for i in range(-3, 4) for j in range(-3, 4) if i * i + j * j <= 9]
    giro = r.random(len(q)) * 3.14
    # Se pinta de atrás adelante, por tandas de profundidad.
    for tanda in np.array_split(orden, 90):
        largo = np.where(tanda < hojas, 3.0, 1.6)
        for i, j in forma:
            u, v = i * np.cos(giro[tanda]) + j * np.sin(giro[tanda]), -i * np.sin(giro[tanda]) + j * np.cos(giro[tanda])
            ok = (u / largo) ** 2 + (v / (largo * .55)) ** 2 <= 1
            t = tanda[ok]
            a, b = (px[t] + i).astype(int), (py[t] + j).astype(int)
            m = (a >= 0) & (a < L) & (b >= 0) & (b < L)
            t, a, b = t[m], a[m], b[m]
            col[b, a], nor[b, a], alf[b, a] = tono[t], nv[t], 1
    f = lambda m: m.reshape(LADO, SOBRE, LADO, SOBRE, -1).mean((1, 3))
    al = f(alf)[..., 0]
    co, no = f(col), f(nor)
    # El color sigue fuera de la silueta para que el borde no salga negro.
    def seguir(m):
        ac, w = m.copy(), al.copy()
        for s in (1, 2, 4, 9):
            g = np.stack([nd.gaussian_filter(m[..., i], s) for i in range(3)], -1)
            h = nd.gaussian_filter(al, s)
            falta = w < .02
            ac[falta], w[falta] = g[falta], h[falta]
        falta = w < .02
        out = ac / np.maximum(w, 1e-4)[..., None]
        out[falta] = (m.sum((0, 1)) / al.sum())
        return out
    return seguir(co), unit(seguir(no)), al


F, C = 2, 4
color = np.zeros((F * 4 * LADO, C * 4 * LADO, 3), np.float32)
norma, alfa = color.copy(), color[..., 0].copy()
for s, (nombre, *forma) in enumerate(ESPECIES):
    q, n, k, hojas = arbol(*forma, nombre)
    ao = luz(q, hojas)
    ao = np.clip(ao / np.percentile(ao, 96), 0, 1) ** 1.35
    for i, el in enumerate(ALZA):
        for j in range(4):
            a, b, c = foto(q, n, k, ao, hojas, el, j * np.pi / 2)
            y, x = (s // C * 4 + i) * LADO, (s % C * 4 + j) * LADO
            color[y:y + LADO, x:x + LADO], norma[y:y + LADO, x:x + LADO], alfa[y:y + LADO, x:x + LADO] = a, b, c
    print(nombre, len(q), flush=True)
im8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
D = HERE / 'piel'
im = im8((color * 2.2) ** (1 / 2.2))
im.save(D / 'arboles.webp', quality=82, method=6)
im8(alfa).convert('RGB').save(D / 'arboles-t.webp', quality=86, method=6)
im8(norma * .5 + .5).resize((color.shape[1] // 2, color.shape[0] // 2), Image.BOX).save(D / 'arboles-n.webp', quality=80, method=6)
for n in ('arboles', 'arboles-t', 'arboles-n'):  # A la mitad, para el móvil.
    f = Image.open(D / f'{n}.webp').convert('RGB')
    f.resize((f.width // 2, f.height // 2), Image.BOX).save(D / f'{n}-m.webp', quality=84, method=6)
for f in sorted(D.glob('arboles*')):
    print(f.name, f.stat().st_size)
fondo = np.array([.36, .40, .20])
sol = unit(np.array([-.5, .6, .55]))
b = np.clip((norma * sol).sum(-1), 0, 1) * 1.6 + .55
v = (color * 2.2 * b[..., None]) * alfa[..., None] + fondo * .5 * (1 - alfa[..., None])
im8(v ** (1 / 2.2)).save('/tmp/s/arboleda.png')

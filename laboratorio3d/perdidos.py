#!/usr/bin/env python3
"""Edificios desaparecidos: los que se ven en los vuelos de 1932 a 1991 y el catastro ya no recoge.

Uso: perdidos.py CARPETA, con lo que escribe reconocer.py (probabilidad de edificio y altura estimada de cada vuelo).
Escribe perdidos.bin, con el formato de entorno.bin y dos columnas más: la primera y la última época en que se ven;
y arbolado.bin, con los árboles de cada época.
La planta es una estimación a partir de la fotografía, encuadrada en rectángulos; la altura, un cálculo por parecido
con los edificios que siguen en pie.
"""
import base64
import json
import math
import multiprocessing
import sys
import zlib
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage
from columnas import LADO, USOS, empaquetar, leer_entorno

HERE = Path(__file__).resolve().parent
N, R = 6000, 3000                      # una casilla por metro, ±3 km desde el centro
EPOCAS = {10: 1932, 11: 1956, 12: 1977, 13: 1991}
# Cuánto cuenta cada vuelo en cada época: el de su año y los vecinos.
PESOS = {10: {'174': 1., '0': .3}, 11: {'181': .6, '1': .45, '0': .1}, 12: {'3': 1., '104': .25}, 13: {'8': 1., '3': .25}}
# Un tejado que solo aparece en un vuelo suele ser un engaño de la foto: se pide que algún vecino lo confirme.
APOYO = {10: ('0', '1', '181'), 11: ('0', '104', '174'), 12: ('104', '181', '8'), 13: ('3', '104')}
UMBRAL, MENOR, TOPE = .5, 26, 11000
# La plaza de toros, redonda: centro medido en los siete vuelos y dos anillos, el de los palcos y el del tendido.
TOROS = (556., 533.), ((47., 38., 11., 'publicServices'), (38., 27., 5.5, 'ancillary'))


def en_pie():
    """Año y altura de lo que ya dibuja el atlas, metro a metro."""
    old = json.loads(zlib.decompress(base64.b64decode((HERE / 'ciudad.deflate64').read_text())))
    rows = [(e[2] or 9999, b[2] / 10, [np.array(r).reshape(-1, 2) / 10 for r in b[0]]) for e in old['edificios'] for b in e[5]]
    rows += [(y or 9999, h, r) for y, h, r in leer_entorno(HERE / 'entorno.bin')]
    year, high = np.zeros((N, N), 'u2'), np.zeros((N, N), 'f4')
    for y, h, rings in sorted(rows, key=lambda r: -r[0]):
        q = [np.int32((r + R) * 16 - 8) for r in rings]
        cv2.fillPoly(year, q, y, cv2.LINE_8, 4)
        cv2.fillPoly(high, q, float(h), cv2.LINE_8, 4)
    return year, high


def mejor_rectangulo(s):
    """Rectángulo de suma máxima. Devuelve (suma, y0, y1, x0, x1)."""
    h, w = s.shape
    c = np.zeros((h + 1, w), 'f4')
    np.cumsum(s, 0, out=c[1:])
    a, b = np.triu_indices(h + 1, 4)
    best, run, start = np.full(len(a), -1e9, 'f4'), np.zeros(len(a), 'f4'), np.zeros(len(a), 'i4')
    end, begin = np.zeros(len(a), 'i4'), np.zeros(len(a), 'i4')
    for x in range(w):
        v = c[b, x] - c[a, x]
        new = run <= 0
        run = np.where(new, v, run + v)
        start[new] = x
        win = (run > best) & (x + 1 - start >= 4)
        best[win], end[win], begin[win] = run[win], x + 1, start[win]
    k = int(best.argmax())
    return float(best[k]), int(a[k]), int(b[k]), int(begin[k]), int(end[k])


def rumbos(p, mask):
    """Hasta tres orientaciones de los bordes, en grados de 0 a 90."""
    q = cv2.GaussianBlur(p.astype('f4'), (0, 0), 1.3)
    gx, gy = cv2.Sobel(q, cv2.CV_32F, 1, 0), cv2.Sobel(q, cv2.CV_32F, 0, 1)
    w = np.hypot(gx, gy) * cv2.dilate(mask.astype('u1'), np.ones((5, 5)))
    hist = np.bincount((np.degrees(np.arctan2(gy, gx)) % 90 / 3).astype(int).ravel() % 30, w.ravel(), 30)
    hist = np.convolve(np.r_[hist[-3:], hist, hist[:3]], [.2, .6, 1, .6, .2], 'same')[3:-3]
    out = []
    for k in np.argsort(-hist):
        if all(min(abs(k - j), 30 - abs(k - j)) > 4 for j in out):
            out.append(int(k))
        if len(out) == 3:
            break
    return [k * 3 + 1.5 for k in out]


def encuadrar(job):
    """Cubre una mancha con rectángulos, de mayor a menor."""
    x0, y0, s, mask = job
    s, out = s.copy(), []
    for _ in range(60):
        left = (s > 0) & mask
        lab, n = ndimage.label(cv2.morphologyEx(left.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')))
        if not n:
            break
        size = np.bincount(lab.ravel())
        size[0] = 0
        k = int(size.argmax())
        if size[k] < MENOR:
            break
        ys, xs = np.nonzero(lab == k)
        a, b, c, d = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
        t = s[a:b, c:d]
        own = lab[a:b, c:d] == k
        # A más de 170 m, media definición: basta para una nave.
        f = 2 if max(t.shape) > 170 else 1
        top = None
        for ang in rumbos(np.where(own, 1., 0.), own):
            r = int(math.ceil(math.hypot(*t.shape) / 2)) + 2
            M = cv2.getRotationMatrix2D((t.shape[1] / 2, t.shape[0] / 2), ang, 1 / f)
            M[:, 2] += r / f - np.array([t.shape[1] / 2, t.shape[0] / 2])
            g = cv2.warpAffine(np.where(own | (t < 0), t, 0.).astype('f4'), M, (2 * r // f, 2 * r // f), flags=cv2.INTER_AREA if f > 1 else cv2.INTER_LINEAR, borderValue=-1.)
            keep = np.nonzero((g > 0).any(1))[0]
            cols = np.nonzero((g > 0).any(0))[0]
            if len(keep) < 4 or len(cols) < 4:
                continue
            u, v = keep[0], cols[0]
            found = mejor_rectangulo(g[u:keep[-1] + 1, v:cols[-1] + 1])
            if top is None or found[0] * f * f > top[0]:
                top = (found[0] * f * f, ang, M, [q + z for q, z in zip(found[1:], (u, u, v, v))], f)
        if top is None or top[0] < 9:
            s[a:b, c:d][own] = -.2
            continue
        _, ang, M, (j0, j1, i0, i1), f = top
        inv = cv2.invertAffineTransform(M)
        pts = np.array([[i0, j0], [i1, j0], [i1, j1], [i0, j1]], 'f4') - .5
        pts = pts @ inv[:, :2].T + inv[:, 2] + .5
        took = np.zeros(t.shape, 'u1')
        cv2.fillConvexPoly(took, np.int32((pts - .5) * 16), 1, cv2.LINE_8, 4)
        took = took > 0
        if took.sum() < 8:
            s[a:b, c:d][own] = -.2
            continue
        gain = float((s[a:b, c:d][took] > 0).mean())
        s[a:b, c:d][took] = -.6
        if gain > .62 and (i1 - i0) * (j1 - j0) * f * f >= MENOR:
            out.append(pts + (x0 + c, y0 + a))
    return out


def planta(pts):
    x0, y0 = np.floor(pts.min(0)).astype(int).clip(0, N - 2)
    x1, y1 = (np.ceil(pts.max(0)).astype(int) + 1).clip(1, N)
    took = np.zeros((y1 - y0, x1 - x0), 'u1')
    cv2.fillConvexPoly(took, np.int32((pts - (x0, y0) - .5) * 16), 1, cv2.LINE_8, 4)
    return took > 0, y0, y1, x0, x1


def repartir(pts, alto, prob, rng):
    """De un rectángulo a sus edificios: una nave entera, una hilera de casas o una manzana. La cumbrera va del punto 0 al 1."""
    if np.hypot(*(pts[1] - pts[0])) < np.hypot(*(pts[2] - pts[1])):
        pts = pts[[1, 2, 3, 0]]
    u, v = pts[1] - pts[0], pts[3] - pts[0]
    L, W = np.hypot(*u), np.hypot(*v)
    took, y0, y1, x0, x1 = planta(pts)
    h = alto[y0:y1, x0:x1][took]
    hs, dif = (float(np.percentile(h, 65)), float(np.percentile(h, 85) - np.percentile(h, 35))) if len(h) else (3., 0.)
    corte = lambda k: np.r_[0, np.cumsum(rng.uniform(.8, 1.2, k))]
    trozo = lambda a, b, c, d: np.array([pts[0] + u * a + v * c, pts[0] + u * b + v * c, pts[0] + u * b + v * d, pts[0] + u * a + v * d])
    nave = W > 13 and L * W > 380 and hs < 10.5 and dif < 3.6
    if nave:
        k = max(1, int(round(W / 17)))
        return [(trozo(0, 1, i / k, (i + 1) / k), True) for i in range(k)]
    if L < 19 and W < 19 or hs < 5.2 and W < 15:
        return [(pts, False)]
    n, m = max(1, int(round(L / 12.))), max(1, int(round(W / 14.)))
    out = []
    t = np.linspace(0, 1, m + 1)
    for j in range(m):
        s = corte(n)
        s = s / s[-1]
        for i in range(n):
            q = trozo(s[i], s[i + 1], t[j], t[j + 1])
            k, a, b, c, d = planta(q)
            if k.sum() and prob[a:b, c:d][k].mean() > .45:
                out.append((q, False))
    return out


def main():
    folder = Path(sys.argv[1])
    year, high = en_pie()
    half = lambda name: cv2.resize(np.load(folder / name, mmap_mode='r'), (N, N), interpolation=cv2.INTER_AREA)
    vuelos = sorted({v for p in PESOS.values() for v in p})
    prob = {v: half(f'p{v}-ed.npy').astype('f4') / 255 for v in vuelos}
    alto = {v: half(f'p{v}-alto.npy').astype('f4') / 4 for v in vuelos}
    logit = lambda p: np.log((p + .01) / (1.01 - p))
    P, V, H, libre = {}, {}, {}, {}
    for e, w in PESOS.items():
        P[e] = 1 / (1 + np.exp(-sum(k * logit(prob[v]) for v, k in w.items()) / sum(w.values())))
        P[e] *= .3 + .7 * np.max([cv2.blur(prob[v], (3, 3)) for v in APOYO[e]], 0)
        H[e] = sum(k * alto[v] for v, k in w.items()) / sum(w.values())
        # Un campo del tono de un tejado engaña al que reconoce, pero no al que calcula la altura.
        P[e] *= .25 + .75 * np.clip((cv2.GaussianBlur(H[e], (0, 0), 3) - .9) / 1.1, 0, 1)
        pie = (year > 0) & (year <= EPOCAS[e])
        ok = pie & (high > 2.5) & (P[e] > .6)
        # La altura que da el cálculo se corrige con la de los edificios que siguen en pie.
        q = [np.percentile(H[e][ok], k) for k in range(5, 100, 5)], [np.percentile(high[ok], k) for k in range(5, 100, 5)]
        # Los que siguen en pie son los más altos de su tiempo: la corrección no puede pasar de un cuarto de lo calculado.
        H[e] = np.minimum(np.interp(H[e], *q), H[e] * 1.25 + .6)
        print(EPOCAS[e], 'reconoce', f'{(P[e][pie & (high > 2.5)] > .5).mean():.2f}', 'altura, error mediano', f'{np.median(abs(H[e][ok] - high[ok])):.1f} m', flush=True)
        cerca = cv2.dilate(pie.astype('u1'), np.ones((3, 3), 'u1')) > 0
        libre[e] = ~cerca
    def copas(v):
        photo = half(f'v{v}.npy')
        return follaje(photo if photo.ndim == 2 else cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY), half(f'p{v}-arb.npy').astype('f4') / 255, prob[v])
    copa = {v: copas(v) for v in vuelos}
    arbolado({e: sum(k * copa[v] for v, k in w.items()) / sum(w.values()) for e, w in PESOS.items()},
             {e: sum(k * alto[v] for v, k in w.items()) / sum(w.values()) for e, w in PESOS.items()}, P, libre)
    rects, rng = [], np.random.default_rng(7)
    tomado = {e: np.zeros((N, N), bool) for e in EPOCAS}
    with multiprocessing.get_context('fork').Pool(int(sys.argv[2]) if len(sys.argv) > 2 else 3) as pool:
        for e in (11, 10, 12, 13):          # primero el vuelo más nítido
            free = libre[e] & ~tomado[e]
            mask = (P[e] > UMBRAL) & free
            # Fuera las tiras: el tejado de un edificio en pie que la fotografía muestra inclinado.
            mask = cv2.morphologyEx(mask.astype('u1'), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
            lab, n = ndimage.label(mask)
            jobs = []
            for k, (a, b) in enumerate(ndimage.find_objects(lab), 1):
                own = lab[a, b] == k
                if own.sum() < MENOR:
                    continue
                y0, y1, x0, x1 = max(0, a.start - 3), min(N, a.stop + 3), max(0, b.start - 3), min(N, b.stop + 3)
                p, f = P[e][y0:y1, x0:x1], free[y0:y1, x0:x1]
                m = lab[y0:y1, x0:x1] == k
                s = np.where(m, np.clip(p - .32, .05, 1), np.where(f, np.minimum(p - .62, -.18), -1.8))
                jobs.append((x0, y0, s.astype('f4'), m))
            found = [r for rs in pool.imap(encuadrar, jobs, 8) for r in rs]
            print(EPOCAS[e], 'manchas', len(jobs), 'rectángulos', len(found), flush=True)
            for pts in found:
                for casa, nave in repartir(pts, H[e], P[e], rng):
                    took, y0, y1, x0, x1 = planta(casa)
                    if took.sum() < 12:
                        continue
                    sel = lambda a: a[y0:y1, x0:x1][took]
                    vive = {q: float((sel(P[q]) * sel(libre[q])).mean()) > (.42 if q == e else .56) for q in EPOCAS}
                    if not vive[e]:
                        continue
                    a = b = e
                    while a - 1 in vive and vive[a - 1]:
                        a -= 1
                    while b + 1 in vive and vive[b + 1]:
                        b += 1
                    rects.append((casa - R, a, b, float(np.percentile(sel(H[e]), 65)), nave))
                    for q in range(a, b + 1):
                        grow = cv2.dilate(np.pad(took, 2).astype('u1'), np.ones((3, 3), 'u1')) > 0
                        v = tomado[q][max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2]
                        v |= grow[2 - min(2, y0):, 2 - min(2, x0):][:v.shape[0], :v.shape[1]]
    np.save(folder / 'rects.npy', np.array([np.r_[r[0].ravel(), r[1:]] for r in rects]))
    escribir(rects)


def follaje(gray, arb, roof):
    """Copas: las que reconoce el cálculo y lo oscuro y rugoso. Las sombras y los campos oscuros son lisos."""
    f, w = gray.astype('f4') / 255, (601, 601)
    m = cv2.blur(f, w, borderType=cv2.BORDER_REFLECT)
    f = (f - m) / (np.sqrt(np.maximum(cv2.blur(f * f, w, borderType=cv2.BORDER_REFLECT) - m * m, 0)) + .03)
    soft = lambda a, k: cv2.GaussianBlur(a, (0, 0), k)
    tone, grain = soft(f, 2.2), soft(f, .7) - soft(f, 3.5)
    grain = np.sqrt(np.maximum(soft(grain * grain, 4.5), 0))
    near = lambda n: soft(cv2.dilate((roof > .5).astype('f4'), np.ones((n, n))), 2)
    k = np.clip((-.62 - tone) / .45, 0, 1) * np.clip((grain - .13) / .10, 0, 1) * np.clip(1.15 - near(9), 0, 1)
    # Bosque cerrado: tan oscuro que no se le ve el grano; lejos de las casas, para no tomar su sombra.
    k = np.maximum(k, np.clip((-1.5 - tone) / .4, 0, 1) * np.clip(1 - near(29), 0, 1))
    k = cv2.morphologyEx(k, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    return np.maximum(np.minimum(arb * 1.35, 1), k)


def arbolado(arb, alto, edificio, libre):
    """Una copa por cada máximo de la mancha de arbolado, con el radio que cabe en ella."""
    rng, xz, rh, count = np.random.default_rng(3), [], [], {}
    for e in EPOCAS:
        m = (arb[e] > .5) & (arb[e] > edificio[e]) & libre[e]
        d = np.minimum(cv2.distanceTransform(m.astype('u1'), cv2.DIST_L2, 5), 6.5)
        q = cv2.GaussianBlur(d + arb[e] + .12 * np.minimum(alto[e], 18), (0, 0), 1.1) * m
        j, i = np.nonzero((q == cv2.dilate(q, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))) & (d >= 1.2))
        order = np.argsort(-q[j, i])
        busy, keep = np.zeros((N + 16, N + 16), bool), []
        for k in order:
            a, b, r = j[k] + 8, i[k] + 8, max(2., d[j[k], i[k]] * .85)
            if busy[a, b]:
                continue
            n = int(math.ceil(r))
            yy, xx = np.ogrid[-n:n + 1, -n:n + 1]
            busy[a - n:a + n + 1, b - n:b + n + 1] |= yy * yy + xx * xx <= r * r * 1.7
            keep.append(k)
        # Si sobran, primero los más cercanos al centro.
        keep = np.array(keep)
        far = np.hypot(i[keep] - R, j[keep] - R) * rng.uniform(.6, 1.4, len(keep))
        keep = rng.permutation(keep[np.argsort(far)[:TOPE]])
        r = np.clip(d[j[keep], i[keep]] * 1.05 + .5, 1.5, 6.5)
        h = np.clip(np.maximum(alto[e][j[keep], i[keep]] * 1.35, r * 1.5), 2.6, 24)
        x = (i[keep] - R + rng.uniform(0, 1, len(keep))) * 10, (j[keep] - R + rng.uniform(0, 1, len(keep))) * 10
        xz.append(np.stack(x, 1).round().astype('<i2'))
        rh.append(np.stack([r * 10, h * 5], 1).round().astype('u1'))
        count[e] = len(keep)
        print(EPOCAS[e], 'árboles', len(order), len(keep), flush=True)
    head = json.dumps({'n': count}, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    raw = len(head).to_bytes(4, 'little') + head + b''.join(a.tobytes() for a in xz) + b''.join(a.tobytes() for a in rh)
    (HERE / 'arbolado.bin').write_bytes(zlib.compress(raw, 9))
    print('arbolado.bin', (HERE / 'arbolado.bin').stat().st_size)


def escribir(rects):
    rows, extra = [], []
    giro = np.arange(32) / 32 * 2 * math.pi
    for r1, r0, h, use in TOROS[1]:
        rings = [np.round((np.array(TOROS[0]) + r * np.stack([np.cos(k), np.sin(k)], 1)) * 10).astype(int) for r, k in ((r1, giro), (r0, giro[::-1]))]
        rows.append((math.floor(TOROS[0][0] / LADO), math.floor(TOROS[0][1] / LADO), '', EPOCAS[10], 2, USOS.index(use), -32768, 0, [(round(h * 10), 0, 0, rings)]))
        extra.append((10, 13))
    rects = [r for r in rects if np.hypot(*(r[0].mean(0) - TOROS[0])) > TOROS[1][0][0]]
    for q, a, b, hs, nave in sorted(rects, key=lambda r: tuple(np.floor(r[0].mean(0) / LADO)) + tuple(r[0][0])):
        u, v = q[1] - q[0], q[3] - q[0]     # `u` lleva la cumbrera
        w = np.hypot(*v)
        hs = min(max(hs, 2.8), 26., 2.5 + 1.15 * w, 2 + .045 * w * np.hypot(*u))   # sin torres donde hay casetas
        rise = min(w / 2 * (.28 if nave else .42), hs * .45, 4.2)
        n, c = v / w, q.mean(0)
        area = np.hypot(*u) * w
        use = 'industrial' if nave else 'residential' if hs > 5 or area > 70 else 'ancillary'
        rows.append((math.floor(c[0] / LADO), math.floor(c[1] / LADO), '', EPOCAS[a], 1 if nave else min(9, max(1, round((hs - 1.2) / 3.1))), USOS.index(use), -32768, 0,
                     [(round((hs + rise * .5) * 10), round(rise * 10), round(math.atan2(n[1], n[0]) * 1e4), [np.round(q * 10).astype(int)])]))
        extra.append((a, b))
    order = sorted(range(len(rows)), key=lambda i: rows[i][:2])
    rows, extra = [rows[i] for i in order], [extra[i] for i in order]
    raw = empaquetar(rows, bytes(e[0] for e in extra) + bytes(e[1] for e in extra), refs=False)
    (HERE / 'perdidos.bin').write_bytes(raw)
    print(len(rows), 'edificios,', len(raw), 'bytes', {k: sum(e == k for e in extra) for k in sorted(set(extra))})


if __name__ == '__main__':
    if sys.argv[1:2] == ['repetir']:
        d = np.load(Path(sys.argv[2]) / 'rects.npy')
        escribir([(r[:8].reshape(4, 2), int(r[8]), int(r[9]), float(r[10]), bool(r[11])) for r in d])
    else:
        main()

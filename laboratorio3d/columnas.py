"""Formato de entorno.bin y perdidos.bin: cabecera JSON y columnas de números, comprimidas con zlib."""
import json
import zlib

import numpy as np

LADO = 700
USOS = ['', 'residential', 'publicServices', 'industrial', 'office', 'trade', 'ancillary', 'agriculture']


def empaquetar(rows, extra=b'', refs=True):
    """Edificios ordenados por zona, en columnas y comprimidos. `extra` va al final, tal cual."""
    solids = [p for r in rows for p in r[8]]
    points = [q for p in solids for q in p[3]]
    col = lambda rows, k, kind: np.array([r[k] for r in rows], kind).tobytes()
    first = np.array([p[0] for p in points], 'i4')
    delta = np.concatenate([np.diff(p, axis=0) for p in points]).astype('i2')
    # Los bytes bajos y altos van separados: así comprimen mejor.
    split_bytes = lambda a: a.astype('<i2').view('u1').reshape(-1, 2).T.tobytes()
    head = dict(n=len(rows), cuerpos=len(solids), anillos=len(points), puntos=int(sum(map(len, points))), lado=LADO,
                refs=[r[2] for r in rows] if refs else [])
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-(len(text) + 4) % 4)
    raw = b''.join([len(text).to_bytes(4, 'little'), text, first.tobytes(),
                    # Por edificio y, después, por cuerpo.
                    col(rows, 6, '<i2'), col(rows, 3, '<i2'), col(solids, 0, '<i2'), col(solids, 2, '<i2'),
                    np.array([len(p) for p in points], '<u2').tobytes(),
                    col(rows, 4, 'u1'), col(rows, 5, 'u1'), col(rows, 7, 'u1'), np.array([len(r[8]) for r in rows], 'u1').tobytes(),
                    col(solids, 1, 'u1'), np.array([len(p[3]) for p in solids], 'u1').tobytes(),
                    split_bytes(delta[:, 0]), split_bytes(delta[:, 1]), extra])
    return zlib.compress(raw, 9)


def leer_entorno(path):
    raw = zlib.decompress(path.read_bytes())
    size = int.from_bytes(raw[:4], 'little')
    h, at = json.loads(raw[4:4 + size]), 4 + size

    def take(kind, n):
        nonlocal at
        a = np.frombuffer(raw, kind, n, at)
        at += a.nbytes
        return a
    n, c, r, p = h['n'], h['cuerpos'], h['anillos'], h['puntos']
    first = take('<i4', r * 2).reshape(-1, 2)
    take('<i2', n)
    year = take('<i2', n)
    high = take('<i2', c)
    take('<i2', c)
    size = take('<u2', r)
    take('u1', 2 * n)
    take('u1', n)
    pieces = take('u1', n)
    take('u1', c)
    parts = take('u1', c)
    step = p - r
    low, up = take('u1', step), take('u1', step)
    dx = (low.astype('u2') | up.astype('u2') << 8).view('i2')
    low, up = take('u1', step), take('u1', step)
    dz = (low.astype('u2') | up.astype('u2') << 8).view('i2')
    out, k, ring, body = [], 0, 0, 0
    for i in range(n):
        for _ in range(pieces[i]):
            rings = []
            for _ in range(parts[body]):
                m = int(size[ring]) - 1
                d = np.stack([dx[k:k + m], dz[k:k + m]], 1)
                rings.append(np.concatenate([first[ring:ring + 1], first[ring] + np.cumsum(d, 0)]) / 10)
                k += m
                ring += 1
            out.append((int(year[i]), float(high[body] / 10), rings))
            body += 1
    return out

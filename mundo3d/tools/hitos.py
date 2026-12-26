"""Iglesias del paseo con su volumen real: recorta la malla fotográfica de 2026 y reúne su textura en una lámina.

Uso: python3 mundo3d/tools/hitos.py INDICE CACHE TERRENO TRABAJO/luz.npy SALIDA   (tras fachadas.py)
"""
import json, math, os, re, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from teselas import Malla

AQUI = os.path.dirname(os.path.abspath(__file__))


def dentro(P, x, z, holgura):
    """Puntos dentro del contorno, con una holgura en metros."""
    x0, z0, s = min(p[0] for p in P) - 8, min(p[1] for p in P) - 8, 10
    W, H = int((max(p[0] for p in P) + 8 - x0) * s), int((max(p[1] for p in P) + 8 - z0) * s)
    im = Image.new("L", (W, H))
    ImageDraw.Draw(im).polygon([((a - x0) * s, (b - z0) * s) for a, b in P], fill=1)
    m = nd.distance_transform_edt(np.asarray(im) == 0) <= holgura * s
    i, j = np.clip(((x - x0) * s).astype(int), 0, W - 1), np.clip(((z - z0) * s).astype(int), 0, H - 1)
    return m[j, i]


def grupos(n, a, b):
    return connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), (n, n)), directed=False)[1]


def recorta(M, b, terreno, T, lado=2048):
    P = b["p"]
    xs, zs = [p[0] for p in P], [p[1] for p in P]
    X, S, I, de, fotos = [], [], [], [], []
    base = 0
    for t in M.cerca(min(xs) - 1, max(xs) + 1, min(zs) - 1, max(zs) + 1):
        xyz, st, ids, foto = M.lee(t)
        c = xyz[ids].mean(1)
        ok = dentro(P, c[:, 0], c[:, 2], 1.4)
        ok &= c[:, 1] > np.array([terreno(x, z) for x, z in c[:, [0, 2]]]) - 0.4
        if ok.any():
            X.append(xyz), S.append(st * [foto.shape[1], foto.shape[0]]), I.append(ids[ok] + base)
            de.append(np.full(ok.sum(), len(fotos))), fotos.append(foto)
            base += len(xyz)
    X, S, I, de = map(np.concatenate, (X, S, I, de))
    # Fuera los trozos sueltos: ramas, cables y coches.
    _, junto = np.unique(np.round(X * 50).astype(int), axis=0, return_inverse=True)
    junto = junto.ravel()
    cruz = np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]])
    J = junto[I]
    g = grupos(J.max() + 1, np.r_[J[:, 0], J[:, 1]], np.r_[J[:, 1], J[:, 2]])[J[:, 0]]
    vale = np.bincount(g, np.linalg.norm(cruz, axis=1) / 2)[g] > 60
    I, de, cruz, J = I[vale], de[vale], cruz[vale], J[vale]
    N = np.zeros((J.max() + 1, 3))
    for k in range(3):
        np.add.at(N, J[:, k], cruz)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    # Cada isla de la textura pasa a la lámina común, con la luz del vuelo descontada según su orientación.
    isla = grupos(len(X), np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])[I[:, 0]]
    orden = np.argsort(isla, kind="stable")
    cortes = np.split(orden, np.nonzero(np.diff(isla[orden]))[0] + 1)
    R = []
    for c in cortes:
        v = np.unique(I[c])
        lo, hi = np.floor(S[v].min(0)).astype(int) - 1, np.ceil(S[v].max(0)).astype(int) + 2
        n = cruz[c].sum(0)
        n /= np.linalg.norm(n) + 1e-9
        muro = T[int(math.degrees(math.atan2(n[0], n[2])) % 360 / 5) % 72]
        techo = np.array([0.5, 1, 1])
        f = np.clip((n[1] - 0.35) / 0.3, 0, 1)
        luz = muro * (1 - f) + techo * f
        R.append((c, v, np.maximum(lo, 0), hi, luz))
    R.sort(key=lambda r: -(r[3] - r[2])[1])
    s = 1.0
    while True:
        x = y = alto = 0
        sitio = []
        for _, _, lo, hi, _ in R:
            w, h = (np.ceil((hi - lo) * s) + 4).astype(int)
            if x + w > lado:
                x, y, alto = 0, y + alto, 0
            sitio.append((x + 2, y + 2))
            x, alto = x + w, max(alto, h)
        if y + alto <= lado:
            break
        s *= 0.97
    L = np.zeros((lado, lado, 3), np.uint8)
    pos, uv, nor, idx = [], [], [], []
    n0 = 0
    nuevo = np.zeros(len(X), int)
    for (c, v, lo, hi, luz), (x, y) in zip(R, sitio):
        foto = fotos[de[c[0]]]
        trozo = foto[lo[1] : hi[1], lo[0] : hi[0]]
        w, h = max(1, round(trozo.shape[1] * s)), max(1, round(trozo.shape[0] * s))
        trozo = np.asarray(Image.fromarray(trozo).resize((w, h), Image.LANCZOS if s < 1 else Image.BILINEAR)).astype(np.float32) / 255
        lin = trozo**2.2 * 0.38 / luz[0] / [luz[1] ** 0.25, 1, luz[2] ** 0.25]
        trozo = (np.clip(lin, 0, 0.9) ** (1 / 2.2) * 255).astype(np.uint8)
        t = np.pad(trozo, ((2, 2), (2, 2), (0, 0)), mode="edge")[: lado - y + 2, : lado - x + 2]
        L[y - 2 : y - 2 + t.shape[0], x - 2 : x - 2 + t.shape[1]] = t
        nuevo[v] = np.arange(len(v)) + n0
        n0 += len(v)
        pos.append(X[v]), nor.append(N[junto[v]])
        uv.append(((S[v] - lo) * s + [x, y]) / lado)
        idx.append(nuevo[I[c]])
    return np.concatenate(pos), np.concatenate(uv), np.concatenate(nor), np.concatenate(idx), L, s


def main(indice, cache, terreno, luz, salida):
    from fachadas import Suelo, luz_del_vuelo
    suelo = Suelo(terreno)
    T = luz_del_vuelo(np.load(luz))
    M = Malla(indice, cache)
    B = {b["i"]: b for b in json.load(open(os.path.join(AQUI, "..", "web", "data", "city.json")))["B"]}
    os.makedirs(salida, exist_ok=True)
    for i in (45571520, 41719168, 41719930, 458682752):
        p, uv, n, t, L, s = recorta(M, B[i], suelo, T)
        o = p.min(0)
        paso = (p.max(0) - o).max() / 65000
        q = np.round((p - o) / paso).astype("<u2")
        cab = struct.pack("<4f2I", *o, paso, len(p), t.size)
        with open(os.path.join(salida, f"{i}.bin"), "wb") as f:
            f.write(cab + q.tobytes() + np.round(np.clip(uv, 0, 1) * 65535).astype("<u2").tobytes())
            f.write(np.round(n * 127).astype("i1").tobytes() + b"\0" * (-3 * len(p) % 4) + t.astype("<u2").tobytes())
        Image.fromarray(L).save(os.path.join(salida, f"{i}.webp"), quality=78, method=5)
        print(i, B[i]["name"], len(p), "vértices", len(t), "triángulos, escala", round(s, 2), [round(os.path.getsize(os.path.join(salida, f"{i}.{e}")) / 1e3) for e in ("bin", "webp")], "KB")


if __name__ == "__main__":
    main(*sys.argv[1:6])

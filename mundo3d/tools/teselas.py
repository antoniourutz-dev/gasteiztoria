"""Lectura de la malla fotográfica de 2026 (geoEuskadi) para medir fachadas: descarga, despieza y endereza."""
import json, struct, io, os, urllib.request
from functools import lru_cache
import numpy as np
from PIL import Image


class Malla:
    def __init__(self, indice, cache):
        d = json.load(open(indice))
        self.servicio, self.rutas, self.cache = d["servicio"], d["rutas"], cache
        self.origen = np.array(d["origen"], float).reshape(-1, 3) / 100
        caja = np.array(d["caja"], float).reshape(-1, 6) / 10
        self.centro, self.medio = caja[:, :3], caja[:, 3:]
        self.nivel = np.array([int(r[1]) for r in self.rutas])
        self.padre = np.array(d["padre"])
        os.makedirs(cache, exist_ok=True)

    def cerca(self, x0, x1, z0, z1):
        """Las teselas más finas que cubren un rectángulo del suelo."""
        c, m = self.centro, self.medio
        toca = (c[:, 0] + m[:, 0] > x0) & (c[:, 0] - m[:, 0] < x1) & (c[:, 2] + m[:, 2] > z0) & (c[:, 2] - m[:, 2] < z1)
        finas = [i for i in np.nonzero(toca & (self.nivel == 0))[0]]
        con = {self.padre[i] for i in np.nonzero(self.nivel == 0)[0]}
        medias = [i for i in np.nonzero(toca & (self.nivel == 1))[0] if i not in con]
        con1 = {self.padre[i] for i in np.nonzero(self.nivel == 1)[0]}
        return finas + medias + [i for i in np.nonzero(toca & (self.nivel == 2))[0] if i not in con1]

    def fichero(self, i):
        return os.path.join(self.cache, self.rutas[i].replace("/", "_") + ".glb")

    def baja(self, i):
        f = self.fichero(i)
        if not os.path.exists(f):
            for intento in range(4):
                try:
                    b = urllib.request.urlopen(self.servicio + self.rutas[i] + ".glb", timeout=40).read()
                    break
                except Exception:
                    if intento == 3:
                        raise
            open(f + ".p", "wb").write(b)
            os.replace(f + ".p", f)
        return f

    @lru_cache(maxsize=48)
    def lee(self, i):
        b = open(self.baja(i), "rb").read()
        n = struct.unpack_from("<I", b, 12)[0]
        m, at = json.loads(b[20 : 20 + n]), 28 + n
        p = m["meshes"][0]["primitives"][0]

        def lista(k, tipo, ancho):
            a = m["accessors"][k]
            w = m["bufferViews"][a["bufferView"]]
            s = at + w.get("byteOffset", 0) + a.get("byteOffset", 0)
            return np.frombuffer(b, tipo, a["count"] * ancho, s).reshape(-1, ancho)

        q = lista(p["attributes"]["POSITION"], "<f4", 3).astype(float)
        xyz = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1) + self.origen[i]
        st = lista(p["attributes"]["TEXCOORD_0"], "<f4", 2)
        corto = m["accessors"][p["indices"]]["componentType"] == 5123
        ids = lista(p["indices"], "<u2" if corto else "<u4", 1).reshape(-1, 3).astype(int)
        w = m["bufferViews"][m["images"][0]["bufferView"]]
        s = at + w.get("byteOffset", 0)
        return xyz, st, ids, np.asarray(Image.open(io.BytesIO(b[s : s + w["byteLength"]])).convert("RGB"))


def muestra(foto, uv):
    """Color interpolado de la foto en coordenadas 0 a 1."""
    H, W = foto.shape[:2]
    x, y = np.clip(uv[:, 0] * W - 0.5, 0, W - 1.001), np.clip(uv[:, 1] * H - 0.5, 0, H - 1.001)
    i, j = x.astype(int), y.astype(int)
    a, b = (x - i)[:, None], (y - j)[:, None]
    return (foto[j, i] * (1 - a) + foto[j, i + 1] * a) * (1 - b) + (foto[j + 1, i] * (1 - a) + foto[j + 1, i + 1] * a) * b + 0.5


def endereza(malla, A, C, bajo, alto, paso=0.04, fuera=1.7, dentro=1.3):
    """Vista de frente de una fachada: color y distancia al plano (positiva hacia la calle).

    A y C son los extremos vistos desde la calle, de izquierda a derecha."""
    A, C = np.array(A, float), np.array(C, float)
    w = np.hypot(*(C - A))
    e = (C - A) / w
    n = np.array([-e[1], e[0]])  # hacia la calle
    W, H = max(2, int(round(w / paso))), max(2, int(round((alto - bajo) / paso)))
    color, fondo = np.zeros((H, W, 3), np.uint8), np.full((H, W), -9.0)
    q = np.array([A + n * fuera, C + n * fuera, A - n * dentro, C - n * dentro])
    for i in malla.cerca(*np.array([q[:, 0].min(), q[:, 0].max()]), q[:, 1].min(), q[:, 1].max()):
        xyz, st, ids, foto = malla.lee(i)
        d = xyz[:, [0, 2]] - A
        P = np.stack([d @ e, xyz[:, 1], d @ n], 1)
        T = P[ids]
        lo, hi = T.min(1), T.max(1)
        ok = (hi[:, 0] > 0) & (lo[:, 0] < w) & (hi[:, 1] > bajo) & (lo[:, 1] < alto) & (hi[:, 2] > -dentro) & (lo[:, 2] < fuera)
        # Solo las caras que miran a la calle.
        g = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
        ok &= g[:, 2] > -0.3 * np.linalg.norm(g, axis=1)
        T, S = T[ok], st[ids[ok]]
        if not len(T):
            continue
        lado = np.maximum.reduce([np.abs(T[:, a, :2] - T[:, b, :2]).max(1) for a, b in ((0, 1), (1, 2), (2, 0))])
        K = np.clip(np.ceil(lado / (paso * 0.7)), 1, 200).astype(int)
        for k in np.unique(K):
            t, s = T[K == k], S[K == k]
            u, v = np.meshgrid(np.arange(k + 1), np.arange(k + 1), indexing="ij")
            u, v = u[u + v <= k] / k, v[u + v <= k] / k
            r = np.stack([1 - u - v, u, v], 1)
            for j in range(0, len(t), 4000):
                X = np.einsum("pk,tkc->tpc", r, t[j : j + 4000]).reshape(-1, 3)
                U = np.einsum("pk,tkc->tpc", r, s[j : j + 4000]).reshape(-1, 2)
                a, b = np.floor(X[:, 0] / paso).astype(int), np.floor((alto - X[:, 1]) / paso).astype(int)
                m = (a >= 0) & (a < W) & (b >= 0) & (b < H) & (X[:, 2] > -dentro) & (X[:, 2] < fuera)
                a, b, z, U = a[m], b[m], X[m, 2], U[m]
                o = np.argsort(z)
                a, b, z, U = a[o], b[o], z[o], U[o]
                m = z > fondo[b, a]
                a, b, z, U = a[m], b[m], z[m], U[m]
                fondo[b, a] = z
                color[b, a] = muestra(foto, U)
    return color, fondo

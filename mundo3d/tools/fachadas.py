"""Fachadas reales del paseo: endereza la malla fotográfica de 2026 sobre cada cara a la calle.

De cada fachada salen su imagen sin la sombra del día del vuelo, la línea del bajo, el alero medido y los cuerpos
que sobresalen (miradores y balcones). La imagen se reparte en láminas de 2048 px, a 5 cm por píxel.

Las iglesias no caben en un plano y las recorta hitos.py con su volumen.

Uso: python3 mundo3d/tools/fachadas.py INDICE CACHE TERRENO TRABAJO SALIDA
  INDICE   salida de malla.mjs
  CACHE    teselas GLB ya descargadas; pide las que falten
  TERRENO  h.bin del paseo
  TRABAJO  fachadas enderezadas sin retocar, para repetir solo el acabado
"""
import glob, io, json, math, os, re, sys, time
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from teselas import Malla, endereza

AQUI = os.path.dirname(os.path.abspath(__file__))
DATOS = os.path.join(AQUI, "..", "web", "data")
PASO, HOJA, ALTO_BAJO = 0.05, 2048, (2.7, 5.4)


def lineal(c):
    return (c.astype(np.float32) / 255) ** 2.2


def difumina(a, peso, s):
    """Media suave que ignora los huecos."""
    p = nd.gaussian_filter(peso.astype(np.float32), s) + 1e-4
    return np.stack([nd.gaussian_filter(a[..., k] * peso, s) / p for k in range(a.shape[2])], 2)


def rellena(c, ok):
    """Los huecos toman el color cercano, de lo grueso a lo fino."""
    if ok.all():
        return c
    if min(c.shape[:2]) < 3 or not ok.any():
        m = c[ok].mean(0) if ok.any() else np.array([0.3, 0.28, 0.25])
        return np.where(ok[..., None], c, m)
    h, w = (c.shape[0] + 1) // 2, (c.shape[1] + 1) // 2
    P = np.pad(c * ok[..., None], ((0, h * 2 - c.shape[0]), (0, w * 2 - c.shape[1]), (0, 0)))
    K = np.pad(ok.astype(np.float32), ((0, h * 2 - c.shape[0]), (0, w * 2 - c.shape[1])))
    s, k = P.reshape(h, 2, w, 2, -1).sum((1, 3)), K.reshape(h, 2, w, 2).sum((1, 3))
    m = rellena(s / np.maximum(k, 1)[..., None], k > 0)
    g = np.repeat(np.repeat(m, 2, 0), 2, 1)[: c.shape[0], : c.shape[1]]
    g = nd.uniform_filter(g, (3, 3, 1))
    return np.where(ok[..., None], c, g)


class Suelo:
    """Altura del terreno del paseo."""

    def __init__(self, f):
        self.h = np.fromfile(f, "<u2").astype(float) * 0.05

    def __call__(self, x, z, w=333):
        u, v = max(0, min(331.99, (x + 425.5) / 3)), max(0, min(364.99, (z + 534.5) / 3))
        i, a, b = int(u) + int(v) * w, u % 1, v % 1
        h = self.h
        return (h[i] * (1 - a) + h[i + 1] * a) * (1 - b) + (h[i + w] * (1 - a) + h[i + w + 1] * a) * b


TALLER = {}


def prepara(indice, cache, terreno):
    TALLER.update(malla=Malla(indice, cache), suelo=Suelo(terreno))


def levanta(lote):
    for b, k, A, C, o in lote:
        if os.path.exists(o):
            continue
        g = [TALLER["suelo"](*A), TALLER["suelo"](*C)]
        lo, hi = min(g) - 0.6, max(g) + b["h"] + 7
        c, z = endereza(TALLER["malla"], A, C, lo, hi, PASO)
        # Soportales, terrazas y planos mal situados: si no aparece el muro se busca más lejos.
        y = hi - (np.arange(len(z)) + 0.5) * PASO
        q = (y > max(g) + 3.2) & (y < max(g) + b["h"] - 1)
        if math.dist(A, C) > 5 and q.any() and (z[q] > -9).mean() < 0.7:
            c, z = endereza(TALLER["malla"], A, C, lo, hi, PASO, 3, 8)
        np.savez(o, c=c, z=(np.clip(z, -9, 9) * 13).astype(np.int8), lo=lo, hi=hi, g=g)


def lee_fachada(f):
    q = np.load(f)
    z = q["z"].astype(np.float32) / 13
    return q["c"], z, z > -8, float(q["lo"]), float(q["hi"]), q["g"]


def mide(c, z, ok, lo, hi, g):
    """Plano del muro, alero por columnas, línea del bajo y cuerpos salientes, en metros desde la esquina baja."""
    H, W = ok.shape
    y = hi - (np.arange(H) + 0.5) * PASO  # altura de cada fila
    alta = ok & (y[:, None] > max(g) + 3)
    muestra = z[alta] if alta.sum() > 400 else z[ok]
    if not len(muestra):
        return None
    n, b = np.histogram(muestra, np.arange(-8, 3.2, 0.1))
    n = np.convolve(n, [1, 2, 1], "same") * np.exp(-np.abs(b[:-1] + 0.05) / 2.5)
    muro = b[n.argmax()] + 0.05
    d = z - muro
    pared = nd.binary_opening(ok & (d > -0.5), np.ones((5, 5)))
    arriba = np.where(pared.any(0), pared.argmax(0), H)
    arriba = nd.median_filter(arriba, 9, mode="nearest")
    alero = hi - arriba * PASO
    fila = np.arange(H)[:, None]
    dentro = fila >= arriba[None]
    # Línea del bajo: la franja con menos bordes verticales, a la altura de un primer piso.
    lum = c.astype(np.float32).mean(2)
    borde = np.abs(np.diff(nd.gaussian_filter(lum, 1.2), axis=1)).mean(1)
    borde = nd.uniform_filter1d(borde, 9) / (borde[dentro.mean(1) > 0.8].mean() + 1e-3 if (dentro.mean(1) > 0.8).any() else 1)
    suelo = float(np.mean(g))
    cand = np.nonzero((y > max(suelo + ALTO_BAJO[0], max(g) + 2.2)) & (y < suelo + ALTO_BAJO[1]) & (y < np.median(alero) - 1.5))[0]
    bajo = None
    if len(cand):
        coste = borde[cand] + 0.16 * np.abs(y[cand] - suelo - 3.9)
        bajo = float(y[cand[coste.argmin()]])
    cuerpos = []
    if W > 24:
        e = nd.zoom(nd.median_filter(np.where(dentro & ok, d, 0), 5), 0.5, order=0)
        h, w = e.shape
        yy = hi - (np.arange(h) + 0.5) * PASO * 2
        sale = e > 0.33
        if bajo is not None:
            sale &= (yy > bajo - 0.2)[:, None]
        techo = np.median(alero)
        cornisa = (sale.mean(1) > 0.6) & (yy > techo - 1.4)
        sale[cornisa] = False
        torre = nd.binary_opening(sale, np.ones((15, 9)))
        resto = nd.binary_opening(sale & ~nd.binary_dilation(torre, iterations=2), np.ones((4, 7)))
        for clase, m in (("mirador", torre), ("balcon", resto)):
            lab, k = nd.label(m)
            for i, s in enumerate(nd.find_objects(lab)):
                v = lab[s] == i + 1
                a, b2 = s[0].start * 2 * PASO, s[0].stop * 2 * PASO
                l, r = s[1].start * 2 * PASO, s[1].stop * 2 * PASO
                if v.mean() < 0.6 or r - l < 0.7 or (clase == "balcon" and not 0.4 < b2 - a < 1.9):
                    continue
                cuerpos.append([round(l, 2), round(hi - b2, 2), round(r, 2), round(hi - a, 2), round(float(np.clip(np.median(e[s][v]), 0.3, 1.3)), 2), clase])
    return dict(muro=float(muro), arriba=arriba, dentro=dentro, bajo=bajo, cuerpos=cuerpos, alero=float(np.median(alero[4:-4] if W > 12 else alero)), cubre=float((ok & dentro).sum() / max(1, dentro.sum())))


def aclara(c, ok, dentro):
    """Quita la luz del vuelo a gran escala: devuelve color lineal y el color de referencia del muro."""
    a = rellena(lineal(c), ok & dentro)
    s = 4
    H, W = ok.shape
    p = (ok & dentro).astype(np.float32)
    b = a[::s, ::s]
    q = difumina(b, p[::s, ::s] + 0.02, 1.7 / PASO / s)
    lum = q @ np.array([0.3, 0.59, 0.11], np.float32)
    v = lum[p[::s, ::s] > 0]
    if len(v) < 8:
        return a, q.reshape(-1, 3).mean(0)
    ref = q[(lum >= np.percentile(v, 70)) & (lum <= np.percentile(v, 97))]
    ref = ref.mean(0) if len(ref) else q.reshape(-1, 3).mean(0)
    k = np.clip((ref / np.maximum(q, 1e-3)) ** 0.75, 0.6, 3.2)
    k = np.stack([nd.zoom(k[..., i], (H / k.shape[0], W / k.shape[1]), order=1) for i in range(3)], 2)
    return a * k, ref


# Luz del vuelo según hacia dónde mira la fachada: la de un muro claro en cada rumbo, y su matiz.
def luz_del_vuelo(R):
    lum = R[:, 1:] @ np.array([0.3, 0.59, 0.11])
    rg, bg = R[:, 1] / R[:, 2], R[:, 3] / R[:, 2]
    base = np.median(rg[lum > 0.35]), np.median(bg[lum > 0.35])
    T = np.zeros((72, 3))
    for i in range(72):
        lejos = np.abs((R[:, 0] - i * 5 + 180) % 360 - 180)
        m = lejos < 14
        if m.sum() < 12:
            m = lejos <= np.sort(lejos)[12]
        T[i] = np.percentile(lum[m], 90), np.median(rg[m]) / base[0], np.median(bg[m]) / base[1]
    return nd.gaussian_filter1d(T, 1.5, axis=0, mode="wrap")


def rumbo(A, C):
    return math.degrees(math.atan2(-(C[1] - A[1]), C[0] - A[0])) % 360


def primera(q):
    i, k, A, C, f = q
    r = lee_fachada(f)
    m = mide(*r)
    if not m or m["cubre"] < 0.7 or r[0].shape[1] < 100:
        return None
    return [rumbo(A, C), *aclara(r[0], r[2], m["dentro"])[1]]


def segunda(q):
    """La imagen final de una fachada y sus medidas; None si la malla no la ve."""
    i, k, A, C, f, T = q
    c, z, ok, lo, hi, g = lee_fachada(f)
    m = mide(c, z, ok, lo, hi, g)
    if not m:
        return None
    H, W = ok.shape
    y = hi - (np.arange(H) + 0.5) * PASO
    sobre = m["dentro"] & (y[:, None] > max(g) + 3.2)
    if sobre.sum() < 60 or m["alero"] - np.mean(g) < 3 or (ok & sobre).sum() < 0.8 * sobre.sum():
        return None
    # Un hueco grande rellenado se ve como una mancha: mejor la fachada dibujada que esa.
    faltan, cuantos = nd.label((sobre & ~ok)[::4, ::4])
    if cuantos and np.bincount(faltan.ravel())[1:].max() * 16 > 0.13 * sobre.sum():
        return None
    a, ref = aclara(c, ok, m["dentro"])
    t = T[int(rumbo(A, C) / 5) % 72]
    lum = float(ref @ np.array([0.3, 0.59, 0.11]))
    muro = float(np.clip(0.46 * (lum / t[0]) ** 0.95, 0.07, 0.5))
    a = a * (muro / lum) / np.array([t[1] ** 0.25, 1, t[2] ** 0.25], np.float32)
    im = np.clip(a, 0, 1) ** (1 / 2.2) * 255
    im = im + 0.7 * (im - nd.gaussian_filter(im, (1.2, 1.2, 0)))
    alfa = m["dentro"].copy()
    alta = max(0, int(m["arriba"][m["arriba"] < H].min()) - 2)
    im = np.dstack([np.clip(im, 0, 255), alfa * 255]).astype(np.uint8)[alta:]
    if W > HOJA - 8:  # una cara muy larga se estrecha: sus medidas van en metros
        im = np.asarray(Image.fromarray(im).resize((HOJA - 8, im.shape[0]), Image.LANCZOS))
    color = np.clip(ref * (muro / lum) / np.array([t[1] ** 0.25, 1, t[2] ** 0.25]), 0, 1) ** (1 / 2.2) * 255
    return dict(i=i, k=k, A=A, C=C, im=im, alto=round(hi - alta * PASO, 2), alero=round(m["alero"], 2),
                bajo=round(m["bajo"], 2) if m["bajo"] and i > 0 else 0, color=int(color[0]) << 16 | int(color[1]) << 8 | int(color[2]), cuerpos=m["cuerpos"])


class Calles:
    """Ancho libre delante de una fachada, hasta el edificio de enfrente."""

    def __init__(self, B):
        im = Image.new("L", (2200, 2200))
        g = ImageDraw.Draw(im)
        for b in B:
            if b["i"] > 0:
                g.polygon([((x + 500) * 2, (z + 560) * 2) for x, z in b["p"]], fill=1)
        self.m = np.asarray(im) > 0

    def __call__(self, A, C):
        w = math.dist(A, C)
        e = ((C[0] - A[0]) / w, (C[1] - A[1]) / w)
        d = np.arange(1.2, 20, 0.4)
        anchos = []
        for s in np.linspace(0.12, 0.88, 9):
            x, z = A[0] + e[0] * w * s - e[1] * d, A[1] + e[1] * w * s + e[0] * d
            toca = self.m[np.clip(((z + 560) * 2).astype(int), 0, 2199), np.clip(((x + 500) * 2).astype(int), 0, 2199)]
            anchos.append(d[toca.argmax()] if toca.any() else 20)
        return float(np.median(anchos))


def curva(x, z, n=64):
    """Orden de Hilbert: las fachadas vecinas acaban en la misma lámina."""
    d, s = 0, n // 2
    while s:
        rx, rz = int(x & s > 0), int(z & s > 0)
        d += s * s * ((3 * rx) ^ rz)
        if not rz:
            if rx:
                x, z = n - 1 - x, n - 1 - z
            x, z = z, x
        s //= 2
    return d


def reparte(F):
    """Coloca las imágenes en láminas, por estantes, sin separar a las vecinas."""
    F.sort(key=lambda f: curva(int((f["A"][0] + f["C"][0]) / 2 + 460) >> 4, int((f["A"][1] + f["C"][1]) / 2 + 500) >> 4))
    hojas, i = [], 0
    while i < len(F):
        def cabe(n):
            x = y = alto = 0
            sitio = {}
            for f in sorted(F[i : i + n], key=lambda f: -f["im"].shape[0]):
                h, w = f["im"].shape[0] + 8, f["im"].shape[1] + 8
                if x + w > HOJA:
                    x, y, alto = 0, y + alto, 0
                if y + h > HOJA:
                    return None
                sitio[id(f)] = (x + 4, y + 4)
                x, alto = x + w, max(alto, h)
            return sitio
        n, bien = 1, cabe(1)
        while i + n < len(F):
            s = cabe(n + 1)
            if not s:
                break
            n, bien = n + 1, s
        for f in F[i : i + n]:
            f["xy"], f["hoja"] = bien[id(f)], len(hojas)
        hojas.append(F[i : i + n])
        i += n
    return hojas


def pinta(q):
    n, hoja, salida = q
    L = np.zeros((HOJA, HOJA, 4), np.uint8)
    for f in hoja:
        (x, y), (h, w) = f["xy"], f["im"].shape[:2]
        L[y - 4 : y + h + 4, x - 4 : x + w + 4] = np.pad(f["im"], ((4, 4), (4, 4), (0, 0)), mode="edge")
    o = os.path.join(salida, f"{n:02d}.webp")
    Image.fromarray(L).save(o, quality=76, method=5, alpha_quality=60)
    p = L.reshape(HOJA // 4, 4, HOJA // 4, 4, 4).astype(np.float32)
    s = (p[..., :3] * (p[..., 3:] + 1)).sum((1, 3)) / (p[..., 3:] + 1).sum((1, 3))
    return n, np.dstack([s, p[..., 3].mean((1, 3))]).astype(np.uint8), os.path.getsize(o)


def main(indice, cache, terreno, trabajo, salida):
    t = time.time()
    D = json.load(open(os.path.join(DATOS, "city.json")))
    B = D["B"] + json.load(open(os.path.join(DATOS, "cercanos.json")))["edificios"]
    motor = open(os.path.join(AQUI, "..", "engine", "terrain.js")).read()
    iglesias = {int(n) for n in re.findall(r"(\d{5,})\s*:", motor[motor.index("const churchT") : motor.index("squares = [")])}
    caras = [(b, k, b["p"][k], b["p"][(k + 1) % len(b["p"])], os.path.join(trabajo, f"{b['i']}_{k}.npz")) for b in B if b["i"] not in iglesias for k, _ in b["f"]]
    caras = sorted((q for q in caras if math.dist(q[2], q[3]) >= 1.5), key=lambda q: (round(q[2][1] / 30), q[2][0]))
    os.makedirs(trabajo, exist_ok=True)
    with Pool(initializer=prepara, initargs=(indice, cache, terreno)) as p:
        for _ in p.imap_unordered(levanta, [caras[i : i + 24] for i in range(0, len(caras), 24)]):
            pass
    print("enderezadas", len(caras), "en", round(time.time() - t), "s", flush=True)
    L = [(b["i"], k, A, C, f) for b, k, A, C, f in caras]
    os.makedirs(salida, exist_ok=True)
    for v in glob.glob(os.path.join(salida, "*.webp")):
        os.remove(v)
    with Pool() as p:
        R = np.array([r for r in p.imap_unordered(primera, L, 32) if r])
        np.save(os.path.join(trabajo, "luz.npy"), R)
        T = luz_del_vuelo(R)
        F = [r for r in p.imap_unordered(segunda, [(*q, T) for q in L], 24) if r]
        F.sort(key=lambda f: (f["i"], f["k"]))
        hojas = reparte(F)
        G = list(p.imap_unordered(pinta, [(n, h, salida) for n, h in enumerate(hojas)]))
    # La lámina general no pasa de 4096 px de alto: es lo que admite cualquier móvil.
    lado = 10
    celda = min(512, 4096 // lado, 4096 // -(-len(hojas) // lado))
    lejos = np.zeros((-(-len(hojas) // lado) * celda, lado * celda, 4), np.uint8)
    for n, im, _ in G:
        lejos[n // lado * celda : (n // lado + 1) * celda, n % lado * celda : (n % lado + 1) * celda] = Image.fromarray(im).resize((celda, celda), Image.LANCZOS)
    Image.fromarray(lejos).save(os.path.join(salida, "lejos.webp"), quality=70, method=5, alpha_quality=50)
    calles = Calles(B)
    cm = lambda v: int(round(v * 100))
    datos = dict(paso=PASO, hoja=HOJA, lado=lado, lejos=[lejos.shape[1], lejos.shape[0]], hojas=[[
        [f["i"], f["k"], *f["xy"], f["im"].shape[1], f["im"].shape[0], cm(f["alto"]), cm(f["alero"]), cm(f["bajo"]), f["color"], round(calles(f["A"], f["C"]) * 10),
         [v for c in f["cuerpos"] for v in (*map(cm, c[:5]), int(c[5] == "mirador"))]] for f in h] for h in hojas])
    o = os.path.join(salida, "fachadas.json")
    json.dump(datos, open(o, "w"), separators=(",", ":"))
    print(len(F), "fachadas de", len(L), "en", len(hojas), "láminas;", round(sum(g[2] for g in G) / 1e6, 1), "MB +", round(os.path.getsize(os.path.join(salida, "lejos.webp")) / 1e6, 2), "MB lejos +", round(os.path.getsize(o) / 1e3), "KB;", round(time.time() - t), "s")


if __name__ == "__main__":
    main(*sys.argv[1:6])

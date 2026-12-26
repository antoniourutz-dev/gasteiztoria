"""Suelo del paseo en 2025: ortofoto verdadera de geoEuskadi sin edificios, sombras, copas ni toldos.

Uso: python3 mundo3d/tools/suelo.py ORTO.png HUELLA.png SALIDA.webp
     python3 mundo3d/tools/suelo.py clases LAND.bin SALIDA.webp
  ORTO    ORTO_VERDADERA_2025 del WMS, a 0,25 m desde x=-290, z=-472 en el encuadre del paseo; si falta, se descarga
  HUELLA  planta de edificios a 0,5 m desde x=-500, z=-700 (mundo3d/tools/huella.py)
  clases  distancia al borde de la calzada (rojo) y del césped (verde), del plano de laboratorio3d/plano.bin:
          128 en el borde, 32 por metro hacia dentro, un punto por metro. LAND.bin son las zonas del motor:
          dentro del Casco no hay asfalto
"""
import io, json, os, sys, urllib.request, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from fachadas import rellena, difumina

AQUI = os.path.dirname(os.path.abspath(__file__))
X, Z, P = -290, -472, 0.25
ESTE, NORTE = 526728.1653238231, 4744113.050241958  # origen del paseo en ETRS89 / UTM 30N


def descarga(destino, ancho=3056, alto=3696, lado=1528):
    orto = Image.new("RGB", (ancho, alto))
    for i in range(0, ancho, lado):
        for j in range(0, alto, lado):
            w, h = min(lado, ancho - i), min(lado, alto - j)
            e, n = ESTE + X + i * P, NORTE - Z - j * P
            url = (
                "https://www.geo.euskadi.eus/WMS_ORTOARGAZKIAK?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES="
                "&LAYERS=ORTO_VERDADERA_2025&CRS=EPSG:25830&FORMAT=image/jpeg"
                f"&BBOX={e},{n - h * P},{e + w * P},{n}&WIDTH={w}&HEIGHT={h}"
            )
            with urllib.request.urlopen(url, timeout=60) as r:
                orto.paste(Image.open(io.BytesIO(r.read())).convert("RGB"), (i, j))
    orto.save(destino)


def main(orto, huella, salida):
    if not os.path.exists(orto):
        descarga(orto)
    im = np.asarray(Image.open(orto).convert("RGB")).astype(np.float32) / 255
    H, W = im.shape[:2]
    lin = im**2.2
    lum = lin @ np.array([0.3, 0.59, 0.11], np.float32)
    # Edificios del catastro y del plano del paseo.
    planta = np.asarray(Image.open(huella))
    planta = planta[..., 0] if planta.ndim == 3 else planta
    i0, j0 = round((X + 500) / 0.5), round((Z + 700) / 0.5)
    casa = np.repeat(np.repeat(planta[j0 : j0 + H // 2, i0 : i0 + W // 2] > 0, 2, 0), 2, 1)
    dibujo = Image.fromarray(casa.astype(np.uint8))
    g = ImageDraw.Draw(dibujo)
    for b in json.load(open(os.path.join(AQUI, "..", "web", "data", "city.json")))["B"]:
        if b["i"] > 0:
            g.polygon([((x - X) / P, (z - Z) / P) for x, z in b["p"]], fill=1)
    casa = nd.binary_dilation(np.asarray(dibujo) > 0, iterations=3)
    # Los aleros salen de la planta: junto a los edificios, lo anaranjado es teja.
    casa |= nd.binary_dilation(casa, iterations=9) & nd.binary_dilation(lin[..., 0] > lin[..., 2] * 1.7, iterations=2)
    # Copas: verde oscuro o con mucha textura. El césped, más claro y liso, se queda.
    verde = lin[..., 1] > (lin[..., 0] + lin[..., 2]) * 0.56
    suave = nd.gaussian_filter(lum, 4)
    textura = nd.gaussian_filter(np.abs(lum - nd.gaussian_filter(lum, 1.5)), 4) / (suave + 0.01)
    copa = nd.binary_opening(nd.gaussian_filter((verde & ((suave < 0.075) | (textura > 0.16))).astype(np.float32), 3) > 0.45, iterations=2)
    copa = nd.binary_dilation(copa, iterations=5)
    blanco = nd.binary_dilation(nd.binary_opening((lum > 0.62), iterations=2), iterations=4)
    libre = ~casa & ~copa & ~blanco
    # Sombra del vuelo: oscuro y sin verde. Su ganancia sale de comparar los dos lados del borde.
    sombra = nd.binary_opening(nd.gaussian_filter((lum < 0.062).astype(np.float32), 1.2) > 0.5, iterations=2) & libre
    fuera = nd.binary_dilation(sombra, iterations=10) & ~nd.binary_dilation(sombra, iterations=4) & libre
    dentro = sombra & ~nd.binary_erosion(sombra, iterations=10)
    k = np.array([np.median(lin[..., c][fuera]) / np.median(lin[..., c][dentro]) for c in range(3)]) * [1.04, 0.97, 0.88]
    borde = nd.binary_dilation(sombra, iterations=3) & ~nd.binary_erosion(sombra, iterations=2)
    out = np.where(sombra[..., None], lin * k, lin)
    ok = libre & ~borde
    out = rellena(np.clip(out, 0, 0.8), ok)
    out = np.where(ok[..., None], out, np.stack([nd.gaussian_filter(out[..., c], 3) for c in range(3)], 2))
    print("ganancia de la sombra", k.round(2), "sombra", round(sombra.mean(), 3), "copas", round(copa.mean(), 3), "libre", round(ok.mean(), 3))
    # El color dudoso de los arreglos se apaga; el verde del césped se conserva.
    gris = (out @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    pasto = np.clip((out[..., 1:2] * 2 / (out[..., :1] + out[..., 2:] + 1e-3) - 1.08) / 0.15, 0, 1)
    out = gris + (out - gris) * (0.45 + 0.55 * pasto)
    im = Image.fromarray((np.clip(out * 0.78, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
    im.save(salida, quality=80, method=5)
    print(im.size, round(os.path.getsize(salida) / 1e6, 2), "MB")


def clases(tierra, salida, fino=4):
    raw = zlib.decompress(open(os.path.join(AQUI, "..", "..", "laboratorio3d", "plano.bin"), "rb").read())
    at = 4 + int.from_bytes(raw[:4], "little")
    cab = json.loads(raw[4:at])
    n, r, p = cab["n"], cab["anillos"], cab["puntos"]

    def toma(tipo, k):
        nonlocal at
        a = np.frombuffer(raw, tipo, k, at)
        at += a.nbytes
        return a

    inicio, largo, partes, clase = toma("<i4", 2 * r).reshape(-1, 2), toma("<u4", r), toma("<u2", n), toma("u1", n)
    d = [(toma("u1", p - r).astype("u2") | toma("u1", p - r).astype("u2") << 8).view("i2").astype(int) for _ in "xz"]
    ancho, alto = 764, 924
    # Del encuadre del levantamiento al del paseo.
    dx, dz = 526750 - ESTE - X, NORTE - 4743800 - Z
    planos = [Image.new("L", (ancho * fino, alto * fino)) for _ in range(2)]
    pluma = [ImageDraw.Draw(q) for q in planos]
    k = anillo = 0
    for i in range(n):
        c = {1: 0, 5: 1, 6: 1}.get(int(clase[i]) >> 4)
        for j in range(partes[i]):
            m = int(largo[anillo]) - 1
            xy = np.stack([inicio[anillo, e] + np.concatenate([[0], np.cumsum(d[e][k : k + m])]) for e in (0, 1)], 1) / 10 + (dx, dz)
            k += m
            anillo += 1
            if c is not None and len(xy) > 2 and xy[:, 0].max() > 0 and xy[:, 1].max() > 0 and xy[:, 0].min() < ancho and xy[:, 1].min() < alto:
                pluma[c].polygon([tuple(q * fino) for q in xy], fill=0 if j else 1)
    zona = np.fromfile(tierra, "u1").reshape(-1, 1000)[Z + 537 : Z + 537 + alto, X + 428 : X + 428 + ancho] // 4 >= 5
    zona = np.repeat(np.repeat(nd.binary_opening(zona, iterations=3), fino, 0), fino, 1)
    capas = []
    for q in planos:
        m = (np.asarray(q) > 0) & (zona | (q is planos[1]))
        s = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) / fino
        s = nd.uniform_filter(s, fino)[fino // 2 :: fino, fino // 2 :: fino]
        capas.append(np.clip(128 + s * 32, 0, 255).astype(np.uint8))
    im = Image.fromarray(np.dstack([*capas, np.full_like(capas[0], 128)]))
    im.save(salida, quality=88, method=6)
    print(im.size, "calzada", round((capas[0] > 128).mean(), 3), "césped", round((capas[1] > 128).mean(), 3), os.path.getsize(salida))


if __name__ == "__main__":
    clases(*sys.argv[2:4]) if sys.argv[1] == "clases" else main(*sys.argv[1:4])

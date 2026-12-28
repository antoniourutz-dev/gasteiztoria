"""Suelo, caminos, arbolado y pueblos de la llanada, a partir del vuelo de 1956-57.

  python3 batalla3d/suelo.py CARPETA_DE_TRABAJO   (después de relieve.py)

El vuelo es anterior a la concentración parcelaria: conserva las suertes de labor, las dehesas y los caminos de
herradura. Se retira lo posterior a 1813 (ciudad crecida, ferrocarril, aeródromo) y se colorea como un 21 de junio.
El color de cada parcela es una estimación; su forma, no.
"""
import concurrent.futures as cf
import gzip
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import cv2
import numpy as np
import pyarrow.parquet as pq
import shapely
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from skimage.segmentation import watershed

from marco import NX, NZ, PASO, TESELA, X0, Z0, metros

HERE = Path(__file__).resolve().parent
DATOS = HERE / 'datos'
RES = 2  # metros por píxel
ANCHO, ALTO = TESELA * NX // RES, TESELA * NZ // RES
# Teselas finas: donde se combate o se mueve la cámara a ras de suelo. El resto usa la imagen general.
FINAS = [(3, 0), (4, 0), *((i, 1) for i in range(1, 6)), *((i, 2) for i in range(1, 6)), (0, 3), (1, 3), (2, 3), (3, 3),
         (0, 4), (1, 4)]

# Caminos de 1813: puntos de paso; el trazado sigue la red actual más antigua que los une.
CAMINOS = {
    'real-francia': [(1569, -2012), (2151, -3085), (2679, -4784), (3563, -6634), (4480, -7782)],
    'bilbao': [(-550, -2425), (-1046, -3699), (-2297, -4655), (-3030, -7905), (-3000, -9000)],
    'gamarra': [(800, -2500), (1269, -3525), (263, -8604)],
    'salvatierra': [(2562, -456), (3058, -583), (6053, -1579), (8100, -1800)],
    'subijana': [(-1225, 1737), (-1499, 3114), (-3016, 3696), (-4192, 3897), (-6777, 4316), (-8529, 4350), (-10900, 4450)],
    'hueto': [(-10540, -4241), (-8809, -3097), (-8616, -1456), (-6755, -149), (-5979, 32), (-4167, 727), (-2481, -687)],
    'mendoza': [(-8616, -1456), (-9442, 98), (-9312, 1559), (-11223, 3284)],
    'arinez': [(-6755, -149), (-6653, 2105)],
    'crispijana': [(-6755, -149), (-4814, -773), (-3572, -1923), (-460, -2275)],
    'trespuentes': [(-9442, 98), (-6653, 2105)],
    'puebla': [(-12587, 8022), (-8529, 4350)],
}
# Tramos calcados del vuelo, donde la red actual ya no sigue el camino antiguo. Van delante de la ruta calculada.
CALCADO = {
    'real-burgos': [(-70, 40), (-300, 130), (-850, 444), (-1560, 762), (-2467, 1133), (-2667, 1207), (-3133, 1400), (-3667, 1650), (-4133, 1850),
                    (-4533, 1950), (-5000, 1977), (-6000, 2043), (-6600, 2200), (-7200, 2390), (-7600, 2420), (-7900, 2475),
                    (-8500, 2850), (-9250, 3325), (-9900, 3700), (-10300, 4000), (-10650, 4325), (-11350, 4700), (-11690, 5067),
                    (-12222, 5733), (-12436, 6467), (-12511, 7311), (-12587, 8022), (-12836, 8600), (-12978, 8911), (-13089, 9267),
                    (-13311, 10022), (-13867, 10444)],
    'real-francia': [(110, -660), (275, -700), (931, -1469), (1250, -1750)],
    'bilbao': [(20, -690), (-62, -1075), (-250, -1937)],
    'gamarra': [(60, -690), (125, -1262), (631, -2012)],
    'salvatierra': [(250, -90), (462, -100), (1287, -212)],
    'subijana': [(-90, 60), (-850, 762)],
}
PESO = {'primary': 1, 'secondary': 1, 'trunk': 1.6, 'tertiary': 1.1, 'unclassified': 1.3, 'residential': 1.4, 'living_street': 1.5,
        'service': 2.2, 'track': 1.8, 'path': 3, 'pedestrian': 2, 'unknown': 2.5, 'footway': 4}


def px(p):
    p = np.asarray(p, float)
    return np.c_[(p[:, 0] - X0) / RES, (p[:, 1] - Z0) / RES]


def filas(cache, n):
    for r in pq.read_table(cache / f'raw/{n}.parquet').to_pylist():
        g = shapely.transform(shapely.from_wkb(r['geometry']), metros, interleaved=False)
        yield r, g


def red(cache):
    """Rutas mínimas entre los puntos de paso y, aparte, las vías menores y el ferrocarril."""
    ids, xy, ii, jj, ww, menores, rail = {}, [], [], [], [], [], []
    for r, g in filas(cache, 'vias'):
        c = r['class']
        if g.geom_type != 'LineString':
            continue
        p = shapely.get_coordinates(g)
        if c == 'standard_gauge':
            rail.append(p)
        if c in ('tertiary', 'unclassified', 'track'):
            menores.append((c, p))
        if c not in PESO:
            continue
        k = []
        for a in p:
            t = (round(a[0]), round(a[1]))
            if t not in ids:
                ids[t] = len(xy)
                xy.append(a)
            k.append(ids[t])
        d = np.hypot(*np.diff(p, axis=0).T) * PESO[c]
        ii += k[:-1]
        jj += k[1:]
        ww += list(d)
    xy = np.array(xy)
    n = len(xy)
    m = coo_matrix((np.maximum(ww, .01), (ii, jj)), (n, n)).tocsr()
    # Solo nodos de la componente principal.
    from scipy.sparse.csgraph import connected_components
    _, comp = connected_components(m, False)
    buenos = np.flatnonzero(comp == np.bincount(comp).argmax())
    arbol = cKDTree(xy[buenos])
    out = {}
    out['real-burgos'] = np.array(CALCADO['real-burgos'], float)
    for name, pasos in CAMINOS.items():
        nod = buenos[arbol.query(pasos)[1]]
        linea = []
        for a, b in zip(nod[:-1], nod[1:]):
            _, prev = dijkstra(m, False, indices=a, return_predecessors=True)
            t = [b]
            while t[-1] != a:
                t.append(prev[t[-1]])
            linea += t[::-1]
        q = shapely.simplify(shapely.LineString(np.vstack([np.reshape(CALCADO.get(name, []), (-1, 2)), xy[linea]])), 1.5)
        out[name] = shapely.get_coordinates(q)
        print(name, round(q.length), end=' · ')
    print()
    return out, menores, rail


PUENTES = {  # nombre: (x, z, arcos). El punto se ajusta al cruce real de camino y río más cercano.
    'La Puebla': (-13044, 8711, 6), 'Conchas': (-12600, 8022, 3), 'Nanclares': (-10000, 2925, 7), 'Víllodas': (-9050, 1475, 8),
    'Trespuentes': (-9475, 325, 13), 'Mendoza': (-8250, 25, 6), 'Asteguieta': (-5200, -1500, 4), 'Gobeo': (-3300, -2100, 5),
    'Yurre': (-2300, -3000, 5), 'Abechuco': (-800, -3150, 7), 'Gamarra Mayor': (1000, -3300, 7), 'Escalmendi': (2150, -3085, 5),
    'Durana': (2750, -4700, 5),
}


def puentes(caminos, menores, rio):
    r = shapely.LineString(rio[:, :2])
    vias_ = [shapely.LineString(p) for p in caminos.values()] + [shapely.LineString(p) for _, p in menores if len(p) > 1]
    out = []
    for n, (x, z, arcos) in PUENTES.items():
        p = shapely.Point(x, z)
        mejor = None
        for v in vias_:
            if v.distance(p) > 450:
                continue
            for q in shapely.get_parts(v.intersection(r)):
                if q.geom_type == 'Point' and q.distance(p) < 450 and (mejor is None or q.distance(p) < mejor[0]):
                    s = v.project(q)
                    a, b = v.interpolate(s - 14), v.interpolate(s + 14)
                    mejor = (q.distance(p), q.x, q.y, np.arctan2(b.y - a.y, b.x - a.x))
        s = r.project(shapely.Point(*mejor[1:3]) if mejor else p)
        c, a, b = r.interpolate(s), r.interpolate(s - 30), r.interpolate(s + 30)
        normal = np.arctan2(b.y - a.y, b.x - a.x) + np.pi / 2
        ang = mejor[3] if mejor and abs(np.sin(mejor[3] - normal)) < .75 else normal
        y = rio[np.hypot(rio[:, 0] - c.x, rio[:, 1] - c.y).argmin(), 2]
        out.append([n, round(c.x, 1), round(c.y, 1), round(float(ang), 3), arcos, round(float(y), 1)])
        print(n, out[-1][1:], round(mejor[0]) if mejor else 'sin cruce')
    return out


def pueblos(cache):
    lista = []
    for r, g in filas(cache, 'nombres'):
        if r['subtype'] == 'locality' and X0 < g.x < X0 + TESELA * NX and Z0 < g.y < Z0 + TESELA * NZ:
            n = r['names']['primary']
            if 'Comunidad' in n or 'Iruña' in n or n.startswith('Vitoria') or 'Arratzua-Ub' in n or 'kuadrilla' in n:
                continue
            lista.append((n, g.x, g.y))
    return lista


def casas(cache, lugares):
    """Huellas del catastro en los núcleos antiguos; iglesias de OpenStreetMap."""
    centros = np.array([l[1:] for l in lugares])
    arbol = cKDTree(centros)

    ns = {'gml': 'http://www.opengis.net/gml/3.2'}
    out = []
    for f in sorted((cache / 'ara').glob('*.gml')):
        for _, el in ET.iterparse(f):
            if not el.tag.endswith('}Building'):
                continue
            pos = el.find('.//gml:posList', ns)
            if pos is not None:
                q = np.array(pos.text.split(), float).reshape(-1, 2)
                x, z = q[:, 0] - 526750, 4743800 - q[:, 1]
                d, k = arbol.query((x.mean(), z.mean()))
                if d < 330:
                    anio = next((e.text[:4] for e in el.iter() if e.tag.endswith(('anyPoint', 'beginning', 'end')) and e.text), '0')
                    out.append((k, d, int(anio or 0), shapely.Polygon(np.c_[x, z])))
            el.clear()
    iglesias = [(r, g) for r, g in filas(cache, 'iglesias') if g.geom_type == 'Polygon']
    ig = shapely.STRtree([g for _, g in iglesias])
    filas_ = []
    rng = np.random.default_rng(1813)

    def caja(g):
        r = shapely.get_coordinates(shapely.minimum_rotated_rectangle(g))
        a, b = r[1] - r[0], r[2] - r[1]
        if np.hypot(*a) < np.hypot(*b):
            a, b = b, a
        return *r[:4].mean(0), np.hypot(*a), np.hypot(*b), np.arctan2(a[1], a[0])
    cuenta = {}
    for k, (n, cx, cz) in enumerate(lugares):
        grupo = [o for o in out if o[0] == k and 45 < o[3].area < 900 and not ig.query(o[3], 'intersects').size]
        viejas = [o for o in grupo if 0 < o[2] <= 1900]
        resto = sorted((o for o in grupo if not 0 < o[2] <= 1900 and o[1] < 190), key=lambda o: o[1])
        usa = viejas + resto[:max(0, 14 - len(viejas))]
        if not usa:  # fuera de Álava, sin catastro foral: caserío estimado
            m = 42 if 'Puebla' in n else 11
            for _ in range(m):
                a, d = rng.random() * 6.28, 25 + rng.random() * (110 if m > 20 else 80)
                filas_.append((cx + np.cos(a) * d, cz + np.sin(a) * d, 9 + rng.random() * 8, 8 + rng.random() * 4, a + rng.integers(2) * 1.57, 0))
        for o in usa:
            x, z, l, w, a = caja(o[3])
            if w > 3:
                filas_.append((x, z, min(l, 34), min(w, 22), a, 0))
        cuenta[n] = len(usa)
    for r, g in iglesias:
        c = g.centroid
        d, k = arbol.query((c.x, c.y))
        if np.hypot(c.x, c.y - 100) < 1500 or g.area < 40 or g.area > 1500 or d > 420:
            continue
        x, z, l, w, a = caja(g)
        filas_.append((x, z, l, w, a, 1 if d < 420 else 2))
    print('casas', len(filas_), cuenta)
    return filas_


def limpiar(m, lugares, caminos, rail, rio):
    """Quita del vuelo la ciudad de 1956, el tren y el aeródromo copiando labranza cercana."""
    g = 16
    peq = cv2.resize(m, (ANCHO // 8, ALTO // 8), interpolation=cv2.INTER_AREA).astype(np.float32)
    media = cv2.GaussianBlur(peq, (0, 0), 45)
    cv2.multiply(m, cv2.resize((128 / np.maximum(media, 40)) ** .55, (ANCHO, ALTO)), dst=m, dtype=cv2.CV_8U)
    via = np.zeros((ALTO, ANCHO), np.uint8)
    for p in rail:
        cv2.polylines(via, [np.int32(px(p))], False, 255, 15)
    # Parches limpios: labranza sin pueblos, río, vías ni caminos principales.
    lado = 800
    t = lado // RES
    est = cKDTree(np.vstack([[l[1:] for l in lugares], rio[:, :2], *[p for p in rail], *[c for c in caminos.values()], [(0, 0)]]))
    rng = np.random.default_rng(7)
    buenos = []
    for _ in range(40000):
        x, z = rng.uniform(-9500, 6500), rng.uniform(-8000, 3500)
        if np.hypot(x, z) < 2800 or est.query((x, z))[0] < 760 or any(np.hypot(x - b[0], z - b[1]) < 500 for b in buenos):
            continue
        i, j = px([(x - lado / 2, z - lado / 2)])[0].astype(int)
        q = m[j:j + t, i:i + t]
        if q.mean() > 122 and np.percentile(q, 6) > 78 and q.std() > 13:
            buenos.append((x, z))
        if len(buenos) > 11:
            break
    print('parches', len(buenos))

    def tapar(x0, x1, z0, z1, fuera=lambda x, z: False):
        paso = lado * .62
        n = 0
        for z in np.arange(z0, z1, paso):
            for x in np.arange(x0, x1, paso):
                if fuera(x, z):
                    continue
                sx, sz = buenos[(n * 5 + int(rng.integers(3))) % len(buenos)]
                n += 1
                a, b = px([(sx - lado / 2, sz - lado / 2)])[0].astype(int)
                q = np.rot90(m[b:b + t, a:a + t], int(rng.integers(4))).astype(np.float32)
                yy, xx = np.mgrid[:t, :t] / (t - 1) * 2 - 1
                r = np.maximum(abs(xx), abs(yy)) + .05 * np.sin(xx * 9 + n) + .05 * np.cos(yy * 11 + n)
                w = np.clip((.97 - r) / .1, 0, 1).astype(np.float32)
                i, j = px([(x - lado / 2, z - lado / 2)])[0].astype(int)
                d = m[j:j + t, i:i + t]
                d[:] = d * (1 - w) + q * w
    tapar(-1650, 1250, -1200, 1400)
    m2 = m.copy()
    # Aeródromo: la dehesa de al lado.
    a = np.int32(px([(1500, -1420), (2060, -1420), (2060, 40), (1500, 40)]))
    k = np.zeros_like(via)
    cv2.fillPoly(k, [np.int32(px([(1480, -1270), (1800, -1330), (2010, -150), (1960, -20), (1500, -260)]))], 255)
    i0, j0 = a[0]
    i1, j1 = a[2]
    s = 330 // RES * 2
    dest = m[j0:j1, i0:i1]
    src = m2[j0 + 60:j1 + 60 - 180, i0 + s:i1 + s]
    src = np.vstack([src, src[::-1]])[:j1 - j0]
    w = cv2.GaussianBlur(k[j0:j1, i0:i1], (0, 0), 6).astype(np.float32) / 255
    dest[:] = dest * (1 - w) + src * w
    peque = cv2.resize(via, (ANCHO // 2, ALTO // 2), interpolation=cv2.INTER_AREA)
    medio = cv2.inpaint(cv2.resize(m, (ANCHO // 2, ALTO // 2), interpolation=cv2.INTER_AREA), (peque > 20).astype(np.uint8), 5, cv2.INPAINT_TELEA)
    grande = cv2.resize(medio, (ANCHO, ALTO), interpolation=cv2.INTER_CUBIC)
    m[via > 0] = grande[via > 0]
    return m


PAL = np.array([[186, 172, 104], [158, 160, 86], [202, 190, 134], [138, 152, 84], [104, 128, 66], [160, 140, 98], [118, 138, 74], [174, 164, 94]], np.float32)
#               trigo      trigo verde   cebada        avena         habas        barbecho      prado         trigo


def colorear(a):
    """Una franja horizontal: parcelas por cuencas del gradiente y un color de junio para cada una."""
    m, cota, j0, semilla = a
    b = cv2.resize(m, (m.shape[1] // 2, m.shape[0] // 2), interpolation=cv2.INTER_AREA)
    s = cv2.bilateralFilter(b, 7, 28, 4)
    s = cv2.medianBlur(s, 5)
    gx, gy = cv2.Sobel(s, cv2.CV_32F, 1, 0), cv2.Sobel(s, cv2.CV_32F, 0, 1)
    grad = np.clip(cv2.GaussianBlur(cv2.magnitude(gx, gy), (0, 0), 1), 0, 255).astype(np.uint8)
    marcas, n = nd.label(grad < 9)
    tam = np.bincount(marcas.ravel())
    marcas[tam[marcas] < 24] = 0
    lab = watershed(grad, marcas)
    n = lab.max() + 1
    cnt = np.maximum(np.bincount(lab.ravel(), minlength=n), 1)
    med = np.bincount(lab.ravel(), s.ravel(), n) / cnt
    rng = np.random.default_rng(semilla)
    u = rng.random(n)
    t = np.clip((med - 84) / 80, 0, 1)  # oscuro → claro
    clase = np.select([(t < .22) & (u < .5), t < .22, (t < .45) & (u < .25), (t < .45) & (u < .5), (t < .45), (t < .75) & (u < .2), (t < .75) & (u < .62), (t < .75), u < .5],
                      [4, 6, 5, 4, 3, 5, 1, 0, 2], 7)
    base = PAL[clase] * (rng.uniform(.93, 1.06, (n, 1)).astype(np.float32))
    base[:, 0] *= rng.uniform(.97, 1.03, n)
    col = base[lab]
    col = cv2.GaussianBlur(col, (0, 0), .8)
    f = b.astype(np.float32)
    # Monte: oscuro en conjunto. Ladera: pendiente fuerte o cota alta.
    amplio = cv2.GaussianBlur(f, (0, 0), 7)
    fino = cv2.GaussianBlur(f, (0, 0), 1.2)
    monte = np.clip((92 - np.minimum(amplio, fino + 14)) / 14, 0, 1)
    hh = cv2.resize(cota, (f.shape[1], f.shape[0]), interpolation=cv2.INTER_LINEAR)
    px4 = RES * 2
    pend = cv2.GaussianBlur(cv2.magnitude(cv2.Sobel(hh, cv2.CV_32F, 1, 0, scale=1 / (8 * px4)), cv2.Sobel(hh, cv2.CV_32F, 0, 1, scale=1 / (8 * px4))), (0, 0), 12)
    ladera = np.clip(np.maximum((pend - .13) / .09, (hh - 640) / 70), 0, 1)
    ladera = np.maximum(ladera - monte, 0)
    matorral = np.stack([98 + .62 * (f - 100), 108 + .52 * (f - 100), 60 + .5 * (f - 100)], -1)
    clara = np.clip((f - 150) / 50, 0, 1)[..., None]
    matorral = matorral * (1 - clara) + np.array([206, 196, 170], np.float32) * clara
    bosque = np.stack([58 + .42 * (f - 80), 78 + .46 * (f - 80), 36 + .3 * (f - 80)], -1)
    reg = np.maximum(med[lab], 60).astype(np.float32)
    rel = np.clip((f + 6) / (reg + 6), .45, 1.5)[..., None]
    tono = (.9 + .18 * t[lab])[..., None].astype(np.float32)
    col = col * tono * rel ** .8
    # Lindes y setos: más verdes cuanto más oscuros que su parcela.
    seto = np.clip((.86 - rel[..., 0]) / .22, 0, 1)[..., None]
    col = col * (1 - seto) + np.stack([84 + .4 * (f - 80), 100 + .42 * (f - 80), 48 + .3 * (f - 80)], -1) * seto
    col = col * (1 - ladera[..., None]) + matorral * ladera[..., None]
    col = col * (1 - monte[..., None]) + bosque * monte[..., None]
    col = np.clip(col, 0, 255).astype(np.uint8)
    # El detalle a 2 m vuelve del vuelo.
    g = cv2.resize(col, (m.shape[1], m.shape[0]), interpolation=cv2.INTER_CUBIC)
    alto = (m.astype(np.float32) + 10) / (cv2.resize(b, (m.shape[1], m.shape[0]), interpolation=cv2.INTER_LINEAR).astype(np.float32) + 10)
    g = np.clip(g * np.clip(alto, .7, 1.35)[..., None], 0, 255).astype(np.uint8)
    return j0, g, (np.maximum(monte, seto[..., 0] * .8) * 255).astype(np.uint8), b


def huertas(color):
    """Cinturón de huertas y tierra pisada alrededor de la ciudad de 1812, con sus calles."""
    e = json.load(open(Path(sys.argv[1]) / 'ciudad.json'))
    i0, j0 = px([(-700, -1100)])[0].astype(int)
    t = 1600 // RES
    v = color[j0:j0 + t, i0:i0 + t].astype(np.float32)
    zz, xx = np.mgrid[:t, :t] * float(RES)
    xx, zz = xx - 700, zz - 1100
    r = np.hypot((xx - 25) / 262, (zz + 300) / 375)
    luz = v.mean(-1, keepdims=True) / 130
    verde = np.array([110, 132, 70], np.float32) * luz
    k = (np.clip((1.75 - r) / .5, 0, 1) * .75)[..., None]
    v = v * (1 - k) + verde * k
    k = np.clip((1.04 - r) / .1, 0, 1)[..., None] * .85
    v = v * (1 - k) + np.array([172, 156, 124], np.float32) * k
    c = np.zeros((t, t), np.uint8)
    for w, p in e['calles']:
        q = np.int32((np.array(p) + [700, 1100]) / RES * 16)
        cv2.polylines(c, [q], False, 255, max(1, round(w / RES)), cv2.LINE_AA, 4)
    k = c[..., None] / 255.
    color[j0:j0 + t, i0:i0 + t] = np.clip(v * (1 - k) + np.array([204, 188, 156]) * k, 0, 255)


def arboles(verde, gris, rio, cota):
    """Copas: mínimos locales del vuelo dentro del monte y de los setos, a 4 m por píxel."""
    f = cv2.GaussianBlur(gris, (0, 0), 1).astype(np.int16)
    minimo = cv2.erode(f.astype(np.uint8), np.ones((3, 3), np.uint8))
    y, x = np.nonzero((f == minimo) & (verde > 110) & (f < 88))
    p = np.c_[X0 + (x + .5) * 4, Z0 + (y + .5) * 4]
    # Importancia: cerca del campo de batalla, todos; lejos, uno de cada varios.
    zona = np.minimum(1, np.exp(-(np.maximum(0, cKDTree(rio[::20, :2]).query(p)[0] - 1100) / 900)))
    rng = np.random.default_rng(3)
    vale = rng.random(len(p)) < np.maximum(zona * .8, .05)
    vale &= np.hypot((p[:, 0] - 25) / 330, (p[:, 1] + 300) / 430) > 1
    return p[vale], f[y, x][vale]


def main(cache):
    rio = np.array(json.load(open(cache / 'rio.json')))
    lugares = pueblos(cache)
    caminos, menores, rail = red(cache)
    m = limpiar(cv2.imread(str(cache / 'mos.png'), 0), lugares, caminos, rail, rio)
    cota = np.load(cache / 'h.npy')
    n = 8
    alto = ALTO // n
    e = 24 * 8  # solape
    trozos = []
    for k in range(n):
        a, b = max(0, k * alto - e), min(ALTO, (k + 1) * alto + e)
        ca = cv2.remap(cota, *np.meshgrid(np.arange(0, ANCHO, 8, np.float32) * RES / PASO, np.arange(a, b, 8, np.float32) * RES / PASO), cv2.INTER_LINEAR)
        trozos.append((m[a:b], ca, a, k))
    color = np.zeros((ALTO, ANCHO, 3), np.uint8)
    verde, gris = np.zeros((ALTO // 2, ANCHO // 2), np.uint8), np.zeros((ALTO // 2, ANCHO // 2), np.uint8)
    with cf.ProcessPoolExecutor(4) as ex:
        for k, (j0, g, v, b) in enumerate(ex.map(colorear, trozos)):
            a = k * alto
            color[a:a + alto] = g[a - j0:a - j0 + alto]
            verde[a // 2:(a + alto) // 2] = v[(a - j0) // 2:(a - j0 + alto) // 2]
            gris[a // 2:(a + alto) // 2] = b[(a - j0) // 2:(a - j0 + alto) // 2]
    # Caminos de tierra y lecho.
    capa = np.zeros((ALTO, ANCHO), np.uint8)
    for c, p in menores:
        if np.hypot(*p.mean(0)) > 1300:
            cv2.polylines(capa, [np.int32(px(p) * 16)], False, 90 if c != 'track' else 50, 2, cv2.LINE_AA, 4)
    for name, p in caminos.items():
        real = name.startswith('real') or name == 'salvatierra'
        cv2.polylines(capa, [np.int32(px(p) * 16)], False, 235 if real else 170, 5 if real else 3, cv2.LINE_AA, 4)
    w = (cv2.GaussianBlur(capa, (0, 0), .8).astype(np.float32) / 255)[..., None]
    agua = np.zeros((ALTO, ANCHO), np.uint8)
    cv2.polylines(agua, [np.int32(px(rio) * 16)], False, 255, 14, cv2.LINE_AA, 4)
    a = (cv2.GaussianBlur(agua, (0, 0), 2).astype(np.float32) / 255)[..., None]
    for j in range(0, ALTO, 1024):
        s = slice(j, j + 1024)
        c = color[s].astype(np.float32)
        ruido = np.random.default_rng(j).normal(0, 5, c.shape[:2])[..., None]
        c = c * (1 - a[s]) + np.array([78, 88, 62], np.float32) * a[s]
        c = c * (1 - w[s]) + (np.array([205, 184, 146], np.float32) + ruido) * w[s]
        color[s] = np.clip(c, 0, 255)
    huertas(color)
    p, tono = arboles(verde, gris, rio, cota)
    print('árboles', len(p))
    np.savez_compressed(cache / 'suelo.npz', p=p, tono=tono)
    cv2.imwrite(str(cache / 'color.png'), color[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1])
    json.dump({k: v.round(1).tolist() for k, v in caminos.items()}, open(cache / 'caminos.json', 'w'))
    json.dump(puentes(caminos, menores, rio), open(cache / 'puentes.json', 'w'), ensure_ascii=False)
    json.dump(casas(cache, lugares), open(cache / 'casas.json', 'w'))
    json.dump(lugares, open(cache / 'lugares.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main(Path(sys.argv[1]))

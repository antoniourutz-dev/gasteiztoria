"""Reconoce edificios, arbolado, alturas y color en los vuelos antiguos, para perdidos.py y tinte.py.

  python3 reconocer.py bajar CARPETA                 # ortofotos de geoEuskadi a 0,5 m, 6 × 6 km
  python3 reconocer.py preparar CARPETA              # las une y pinta encima el catastro y el LiDAR
  python3 reconocer.py aprender CARPETA 45 1         # minutos y fase
  python3 reconocer.py aprender CARPETA 25 2
  python3 reconocer.py aplicar CARPETA 174 0 1 181 104 3 8

Es una red pequeña (U-Net) entrenada solo con Vitoria. En la primera fase aprende con la ortofoto en color de 2012, pasada
a gris y envejecida, con las plantas del catastro y las alturas del LiDAR de 2012 como solución. En la segunda ve los vuelos
antiguos: allí sabe seguro que son edificios los que siguen en pie, y del resto se guía por lo ya aprendido.
CARPETA lleva `edif.json` (plantas y años del catastro) y `h/mds12.npy` y `h/mdt.npy` (alturas a 1 m, origen 522060, 4747060).
Necesita torch y opencv, que no hacen falta para compilar la web. El resultado cambia un poco en cada entrenamiento.
"""
import concurrent.futures as cf
import json
import queue
import subprocess
import sys
import threading
import time
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

X, Y, N, LADO = 526750, 4743800, 2000, 3     # hojas de 1 km a 0,5 m, de -3 a 3 km
H = W = 2 * LADO * N
VIEJOS = {'174': 1932, '0': 1946, '1': 1956, '181': 1958, '104': 1968, '3': 1977, '8': 1991}
COLOR = '56'                                  # ortofoto de 2012
HILOS = 3


def bajar(folder):
    def hoja(a):
        capa, i, j = a
        f = folder / 'vuelos' / f'{capa}-{i}-{j}.jpg'
        f.parent.mkdir(parents=True, exist_ok=True)
        if f.exists() and f.stat().st_size > 3000:
            return
        box = f'{X + i * 1000},{Y - (j + 1) * 1000},{X + (i + 1) * 1000},{Y - j * 1000}'
        url = ('https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export'
               f'?bboxSR=25830&imageSR=25830&format=jpg&f=image&layers=show:{capa}&bbox={box}&size={N},{N}')
        for k in range(4):
            subprocess.run(['curl', '-s', '-m', '60', '-o', str(f), url], check=False)
            if f.exists() and f.read_bytes()[:2] == b'\xff\xd8':
                return
            time.sleep(2 + 3 * k)
        print('falta', a)
    r = range(-LADO, LADO)
    with cf.ThreadPoolExecutor(5) as pool:
        list(pool.map(hoja, [(c, i, j) for c in [*VIEJOS, COLOR] for i in r for j in r]))


def preparar(folder):
    for capa in [*VIEJOS, COLOR]:
        a = np.zeros((H, W, 3) if capa in (COLOR, '8') else (H, W), np.uint8)
        for i in range(-LADO, LADO):
            for j in range(-LADO, LADO):
                im = cv2.imread(str(folder / 'vuelos' / f'{capa}-{i}-{j}.jpg'), 1 if a.ndim == 3 else 0)
                a[(j + LADO) * N:(j + LADO + 1) * N, (i + LADO) * N:(i + LADO + 1) * N] = im
        np.save(folder / f'v{capa}.npy', a)
    year = np.zeros((H, W), np.uint16)
    for _, y, _, _, rings in sorted(json.loads((folder / 'edif.json').read_text()), key=lambda b: -(b[1] or 0)):
        q = [np.int32(((np.array(r) - [X - LADO * 1000, Y + LADO * 1000]) * [2, -2]) * 16) for r in rings]
        cv2.fillPoly(year, q, int(max(1, min(y, 2030))) if y else 1, cv2.LINE_8, 4)
    np.save(folder / 'anio.npy', year)            # 1: edificio sin fecha
    h = np.clip(np.load(folder / 'h/mds12.npy') - np.load(folder / 'h/mdt.npy'), -1, 80)
    mx = np.arange(W) * .5 + X - LADO * 1000 + .25 - 522060 - .5
    my = 4747060 - (Y + LADO * 1000 - np.arange(H) * .5 - .25) - .5
    g = cv2.remap(h.astype('f4'), np.tile(mx.astype('f4'), (H, 1)), np.tile(my.astype('f4')[:, None], (1, W)), cv2.INTER_LINEAR, borderValue=np.nan)
    np.save(folder / 'alto.npy', np.where(np.isfinite(g), np.clip(g * 10, 0, 255), 255).astype(np.uint8))
    np.save(folder / 'alto_ok.npy', np.isfinite(g))


class Bloque(nn.Module):
    def __init__(self, a, b):
        super().__init__()
        self.c1, self.n1 = nn.Conv2d(a, b, 3, padding=1, bias=False), nn.GroupNorm(8, b)
        self.c2, self.n2 = nn.Conv2d(b, b, 3, padding=1, bias=False), nn.GroupNorm(8, b)
        self.p = nn.Conv2d(a, b, 1) if a != b else nn.Identity()

    def forward(self, x):
        return F.silu(self.n2(self.c2(F.silu(self.n1(self.c1(x))))) + self.p(x))


class Red(nn.Module):
    """Del gris a seis planos: edificio, árbol, altura (logaritmo) y color (a, b y L)."""

    def __init__(self, k=(16, 32, 64, 104, 144, 176)):
        super().__init__()
        self.ent = nn.Conv2d(1, k[0], 5, padding=2)
        self.e = nn.ModuleList([Bloque(k[max(0, i - 1)], k[i]) for i in range(len(k))])
        self.d = nn.ModuleList([Bloque(k[i] + k[i - 1], k[i - 1]) for i in range(len(k) - 1, 0, -1)])
        self.s = nn.Conv2d(k[0], 6, 1)

    def forward(self, x):
        x, h = self.ent(x), []
        for i, b in enumerate(self.e):
            x = b(x if i == 0 else F.avg_pool2d(x, 2))
            h.append(x)
        for b, q in zip(self.d, h[-2::-1]):
            x = b(torch.cat([F.interpolate(x, scale_factor=2, mode='nearest'), q], 1))
        return self.s(x)


def norma(g):
    return (g - float(g.mean())) / (float(g.std()) + .04)


class Muestras:
    """Recortes de 256 px girados, ampliados y reflejados al azar."""

    def __init__(self, folder, fase):
        abre = lambda n: np.load(folder / f'{n}.npy', mmap_mode='r')
        self.year, self.alto, self.ok, self.rgb = abre('anio'), abre('alto'), abre('alto_ok'), abre('v' + COLOR)
        self.fase, self.P, self.rng = fase, 256, np.random.default_rng()
        self.viejo = {k: abre('v' + k) for k in VIEJOS} if fase == 2 else {}

    def pelicula(self, c):
        """Una foto en color, como la habría dado una cámara antigua."""
        r, P = self.rng, self.P
        g = (c.astype('f4') / 255 * r.dirichlet([1.2, 2, 3])).sum(-1)
        if r.random() < .6:
            g = cv2.GaussianBlur(g, (0, 0), r.uniform(.2, 1.3))
        g = r.uniform(.33, .62) + (g - g.mean()) / (g.std() + .03) * r.uniform(.13, .30)
        g = g + cv2.resize(r.normal(0, 1, (4, 4)).astype('f4'), (P, P), interpolation=cv2.INTER_CUBIC) * r.uniform(0, .09)
        g = np.clip(g, 0, 1) ** r.uniform(.7, 1.45)
        g = g + r.normal(0, r.uniform(0, .11) * (r.random() < .8), g.shape)
        if r.random() < .3:
            g = cv2.GaussianBlur(g.astype('f4'), (0, 0), r.uniform(.3, .7))
        return np.clip(g, 0, 1).astype('f4')

    def corte(self, x, y, scale, angle, flip, fuentes):
        P, R = self.P, int(self.P * scale * .75) + 4
        A = cv2.getRotationMatrix2D((R, R), angle, 1 / scale)
        A[:, 2] += [P / 2 - R, P / 2 - R]
        out = []
        for a, inter in fuentes:
            t = np.array(a[max(0, y - R):y + R, max(0, x - R):x + R])
            if t.ndim == 3 and a is not self.rgb:
                t = cv2.cvtColor(t, cv2.COLOR_BGR2GRAY)
            q = cv2.warpAffine(t, A, (P, P), flags=inter, borderMode=cv2.BORDER_REFLECT)
            out.append(q[:, ::-1].copy() if flip else q)
        return out

    def una(self):
        r, P = self.rng, self.P
        scale, angle, flip = r.uniform(.8, 1.3), r.uniform(-18, 18), r.random() < .5
        m, cero = int(P * scale * .75) + 6, np.zeros((P, P), 'f4')
        capas = [(self.year, cv2.INTER_NEAREST), (self.alto, cv2.INTER_LINEAR), (self.ok.view(np.uint8), cv2.INTER_NEAREST)]
        if self.fase == 2 and r.random() < .62:
            k = list(VIEJOS)[r.integers(len(VIEJOS))]
            for _ in range(12):
                s = 2500 if r.random() < .75 else 5400
                x, y = int(np.clip(W / 2 + r.normal(0, .45) * s, m, W - m)), int(np.clip(H / 2 - 300 + r.normal(0, .45) * s, m, H - m))
                q = self.year[y - 90:y + 90:6, x - 90:x + 90:6]
                if ((q > 1) & (q <= VIEJOS[k])).mean() > .02 or r.random() < .15:
                    break
            g, a, h, _ = self.corte(x, y, scale, angle, flip, [(self.viejo[k], cv2.INTER_LINEAR), *capas])
            g = g.astype('f4') / 255
            if r.random() < .5:
                g = np.clip((g - .5) * r.uniform(.75, 1.25) + .5 + r.uniform(-.08, .08), 0, 1)
            if r.random() < .3:
                g = g + r.normal(0, .05, g.shape).astype('f4')
            pie = cv2.erode(((a > 1) & (a <= VIEJOS[k])).astype(np.uint8), np.ones((5, 5), np.uint8)).astype('f4')
            return norma(g), cero, cero, h.astype('f4') / 10 * (h < 255), np.zeros((3, P, P), 'f4'), pie, cero, np.float32(1)
        while True:
            x, y = int(r.integers(m, W - m)), int(r.integers(m, int(H * .75) - m))
            if (self.year[y - 100:y + 100:8, x - 100:x + 100:8] > 1).mean() > .08 or r.random() < .25:
                break
        c, a, h, o = self.corte(x, y, scale, angle, flip, [(self.rgb, cv2.INTER_LINEAR), *capas])
        alto, casa = h.astype('f4') / 10 * (h < 255), ((a >= 1) & (a <= 2012)).astype('f4')
        arbol, w = ((alto > 2.2) & (cv2.dilate(casa, np.ones((5, 5), np.uint8)) < .5)).astype('f4'), o.astype('f4')
        lab = cv2.cvtColor(c.astype('f4') / 255, cv2.COLOR_BGR2LAB)
        lab = np.stack([lab[..., 1] / 25, lab[..., 2] / 25, (lab[..., 0] - 55) / 25])
        return norma(self.pelicula(c)), casa * w, arbol * w, alto * w, lab, w, w, np.float32(0)


def aprender(folder, minutos, fase):
    torch.set_num_threads(HILOS)
    cv2.setNumThreads(1)
    muestras, cola = Muestras(folder, fase), queue.Queue(12)

    def llenar():
        while True:
            q = [muestras.una() for _ in range(8)]
            cola.put([torch.from_numpy(np.stack([a[i] for a in q])) for i in range(8)])
    threading.Thread(target=llenar, daemon=True).start()
    red, maestro, file = Red(), None, folder / f'red{fase}.pt'
    if fase == 2:
        red.load_state_dict(torch.load(folder / 'red1.pt'))
        maestro = Red()
        maestro.load_state_dict(red.state_dict())
        maestro.eval()
    red = red.to(memory_format=torch.channels_last)
    rate, start, n = 2.2e-3 if fase == 1 else 6e-4, time.time(), 0
    op, bce = torch.optim.AdamW(red.parameters(), rate, weight_decay=1e-3), F.binary_cross_entropy_with_logits
    while (t := (time.time() - start) / 60 / minutos) < 1:
        for g in op.param_groups:
            g['lr'] = rate * min(1, n / 150 + .05) * (.5 + .5 * np.cos(np.pi * t)) + 1e-5
        x, casa, arbol, alto, lab, w, wa, viejo = cola.get()
        x = x[:, None].to(memory_format=torch.channels_last)
        with torch.autocast('cpu', dtype=torch.bfloat16):
            p = red(x)
        p, v, wb, wh = p.float(), viejo[:, None, None], w, w
        if maestro is not None and v.sum() > 0:
            with torch.no_grad():
                if n and n % 150 == 0:            # el maestro sigue despacio al alumno
                    for a, b in zip(maestro.parameters(), red.parameters()):
                        a.mul_(.6).add_(b, alpha=.4)
                q = torch.sigmoid(maestro(x)[:, :2].float())
                pie = w > .5
                obj = torch.where(pie, torch.ones_like(w), (q[:, 0] > .5).float())
                conf = torch.where(pie, torch.full_like(w, 1.5), ((q[:, 0] < .12) | (q[:, 0] > .85)).float())
                conf_a = (((q[:, 1] < .15) | (q[:, 1] > .8)) & ~pie).float()
            casa, wb = torch.where(v > .5, obj, casa), torch.where(v > .5, conf, w)
            arbol, wa, wh = torch.where(v > .5, (q[:, 1] > .5).float(), arbol), torch.where(v > .5, conf_a, wa), torch.where(v > .5, w * .5, w)
        s = torch.sigmoid(p[:, 0])
        loss = bce(p[:, 0], casa, weight=wb * (1 + casa * .6))
        loss = loss + .5 * (1 - (2 * (s * casa * wb).sum() + 1) / ((s * wb).sum() + (casa * wb).sum() + 1))
        loss = loss + .6 * bce(p[:, 1], arbol, weight=wa)
        loss = loss + .7 * (F.smooth_l1_loss(p[:, 2], torch.log1p(alto.clamp(0, 50)), reduction='none') * wh * (.3 + casa + arbol)).mean()
        loss = loss + .9 * (F.smooth_l1_loss(p[:, 3:6], lab, reduction='none').mean(1) * (1 - v)).mean()
        op.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(red.parameters(), 2.)
        op.step()
        n += 1
        if n % 50 == 0:
            print(n, f'{(time.time() - start) / 60:.1f} min', round(loss.item(), 3), flush=True)
    torch.save(red.state_dict(), file)


def aplicar(folder, capas):
    """Por teselas de 1024 px con solape. Escribe p<capa>-ed, -arb, -alto (cuartos de metro) y -lab (a 2 m)."""
    torch.set_num_threads(HILOS)
    red = Red()
    red.load_state_dict(torch.load(folder / 'red2.pt'))
    red.eval().to(memory_format=torch.channels_last)
    P, B = 1024, 128
    v = np.hanning(P + 2)[1:-1]
    w = (np.outer(v, v) ** .5 + 1e-3).astype('f4')
    for capa in capas:
        im = np.array(np.load(folder / f'v{capa}.npy', mmap_mode='r'))
        im = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) if im.ndim == 3 else im
        f = np.pad(im, ((B, B + P), (B, B + P)), 'reflect').astype('f4') / 255
        m = cv2.blur(f, (256, 256))
        f = (f - m) / (np.sqrt(np.maximum(cv2.blur(f * f, (256, 256)) - m * m, 0)) + .04)
        out, peso = np.zeros((6, *f.shape), 'f4'), np.zeros(f.shape, 'f4')
        with torch.no_grad(), torch.autocast('cpu', dtype=torch.bfloat16):
            for j in range(0, H + B, P - 2 * B):
                for i in range(0, W + B, P - 2 * B):
                    q = torch.from_numpy(f[j:j + P, i:i + P].copy())[None, None].to(memory_format=torch.channels_last)
                    out[:, j:j + P, i:i + P] += red(q)[0].float().numpy() * w
                    peso[j:j + P, i:i + P] += w
        out = (out / np.maximum(peso, 1e-6))[:, B:B + H, B:B + W]
        prob = lambda a: (255 / (1 + np.exp(-np.clip(a, -20, 20)))).astype('u1')
        np.save(folder / f'p{capa}-ed.npy', prob(out[0]))
        np.save(folder / f'p{capa}-arb.npy', prob(out[1]))
        np.save(folder / f'p{capa}-alto.npy', np.clip(np.expm1(np.clip(out[2], 0, 4)) * 4, 0, 255).astype('u1'))
        np.save(folder / f'p{capa}-lab.npy', np.stack([cv2.resize(out[k], (W // 4, H // 4), interpolation=cv2.INTER_AREA) for k in (3, 4, 5)], -1).astype('f2'))
        print(capa, flush=True)


if __name__ == '__main__':
    orden, folder, *resto = sys.argv[1:]
    folder = Path(folder)
    if orden == 'aprender':
        aprender(folder, float(resto[0]), int(resto[1]))
    elif orden == 'aplicar':
        aplicar(folder, resto)
    else:
        {'bajar': bajar, 'preparar': preparar}[orden](folder)

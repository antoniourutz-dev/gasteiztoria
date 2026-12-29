"""Sonidos de la batalla, montados con grabaciones CC0 de OpenGameArt (carpeta con las tomas: /tmp/fig/son).

  python sonido.py DESTINO
Los bucles llevan 0,15 s repetidos por delante y por detrás para que no se note la costura del MP3.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, O, D = 32000, Path('/tmp/fig/son'), Path(sys.argv[1])
D.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1813)


def lee(n, corta=True):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(O / n), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(b, 'f4').astype(float)
    if corta:
        i = np.argmax(np.abs(a) > np.abs(a).max() * .08)
        a = a[max(0, i - 40):]
    return a / np.abs(a).max()


def tono(a, k):  # más grave y largo si k<1
    return np.interp(np.arange(0, len(a) - 1, k), np.arange(len(a)), a)


def filtra(a, bajo=None, alto=None, ancho=.35):
    f = np.fft.rfftfreq(len(a), 1 / SR) + 1e-3
    h = np.ones_like(f)
    if bajo:
        h /= 1 + (f / bajo) ** 4
    if alto:
        h /= 1 + (alto / f) ** 4
    return np.fft.irfft(np.fft.rfft(a) * h, len(a))


def pon(o, a, t, g=1., bucle=False):
    i = int(t * SR)
    if bucle:
        np.add.at(o, (i + np.arange(len(a))) % len(o), a * g)
    elif 0 <= i < len(o):
        n = min(len(a), len(o) - i)
        o[i:i + n] += a[:n] * g


def cola(s, bajo=1800, caida=.55, pre=.02):  # eco de campo abierto
    n = int(s * SR)
    r = rng.normal(size=n) * np.exp(-np.arange(n) / SR / caida)
    r[:int(pre * SR)] = 0
    r = filtra(r, bajo, 60)
    return r / np.sqrt((r ** 2).sum())


def conv(a, r, mezcla):
    n = len(a) + len(r)
    h = np.fft.irfft(np.fft.rfft(a, n) * np.fft.rfft(r, n), n)
    h[:len(a)] += a * (1 - mezcla) / max(mezcla, 1e-3)
    return h


def fin(a, s=.15):
    n = int(s * SR)
    a = a.copy()
    a[-n:] *= np.linspace(1, 0, n) ** 2
    return a


def guarda(n, a, k=64, pico=.92, satura=0, bucle=False):
    a = a / np.abs(a).max()
    if satura:
        a = np.tanh(a * satura)
        a /= np.abs(a).max()
    if bucle:
        m = int(.15 * SR)
        a = np.concatenate([a[-m:], a, a[:m]])
    a = (a * pico).astype('f4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{k}k', str(D / (n + '.mp3'))], input=a.tobytes(), check=True)
    e = np.sqrt((a ** 2).mean())
    f = np.abs(np.fft.rfft(a)) ** 2
    print(f'{n:10s} {len(a) / SR:6.2f} s  rms {e:.3f}  centro {(f * np.fft.rfftfreq(len(a), 1 / SR)).sum() / f.sum():6.0f} Hz  {(D / (n + ".mp3")).stat().st_size // 1024} KB')


polvora, canon, golpe, lejos, lejos2 = [lee(n) for n in ('polvora.wav', 'canon.ogg', 'golpe.ogg', 'lejos.wav', 'lejos2.mp3')]
campo = cola(2.4)


def tiro(k=1.):
    a = tono(polvora, k)[:int(1.5 * SR)]
    t = np.arange(len(a)) / SR
    cebo = filtra(rng.normal(size=len(a)), 9000, 2500) * np.exp(-t / .02) * .25   # el chispazo de la cazoleta, un instante antes
    return fin(np.concatenate([cebo[:int(.035 * SR)] * .6, a + .5 * np.sin(2 * np.pi * 85 * t * np.exp(-t * 3)) * np.exp(-t / .06)]))


# Un mosquete cerca, tres versiones
for i, k in enumerate((.86, .78, .94)):
    guarda(f'mosquete{i + 1}', fin(conv(tiro(k), campo, .22)[:int(1.9 * SR)], .5), 72, satura=1.6)
# Descarga de una sección: una veintena de disparos casi a la vez
for v in (1, 2):
    o = np.zeros(int(3.6 * SR))
    for t in np.sort(np.concatenate([[0], rng.gamma(2.2, .075, 21)])):
        pon(o, tiro(rng.uniform(.72, .98)), t, rng.uniform(.35, 1))
    guarda(f'descarga{v}', fin(conv(o, campo, .3)[:int(4 * SR)], 1.2), 72, satura=2.2)
# Cañón: el golpe, el cuerpo grave y el eco que vuelve de los montes
t = np.arange(int(5 * SR)) / SR
o = np.zeros(len(t))
pon(o, tono(canon, .8), 0, 1)
pon(o, tono(golpe, .7), .01, .35)
o += .9 * np.sin(2 * np.pi * (34 * t + 9 * (1 - np.exp(-t * 9)))) * np.exp(-t / .28)
pon(o, filtra(tono(lejos, .8), 700), 1.1, .22)
guarda('canon', fin(conv(o, cola(3.5, 900, .9), .3)[:int(5.5 * SR)], 2), 80, satura=1.8)
o = np.zeros(int(5.5 * SR))
pon(o, tono(lejos, .85), 0, 1)
pon(o, tono(lejos2, .7), .05, .5)
guarda('lejos', fin(conv(filtra(o, 900), cola(3, 500, 1), .35)[:int(5.5 * SR)], 2), 48)
# Bala de cañón que da en el suelo: silbido corto, golpe y tierra que cae
t = np.arange(int(3.2 * SR)) / SR
n = rng.normal(size=len(t))
silba = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, .55], [1500, 620])) / SR) * np.interp(t, [0, .5, .56], [0, 1, 0])
o = silba * .16 + filtra(n, 1500, 500) * np.interp(t, [0, .5, .56], [0, .5, 0])
pon(o, tono(golpe, .85), .55, 1.2)
o += .9 * np.sin(2 * np.pi * 46 * t) * np.exp(-np.maximum(t - .55, 0) / .14) * (t > .55)
llueve = filtra(rng.normal(size=len(t)) * (rng.random(len(t)) > .992), 5000, 500) * 9 * np.interp(t, [.9, 1.3, 3.1], [0, 1, 0])
guarda('impacto', fin(conv(o + llueve * .5, campo, .15)[:len(t)], .4), 72, satura=1.5)

# Paso de una compañía: ocho pasos, 108 por minuto
paso = [lee(f'paso{i}.ogg') for i in range(1, 7)]
T = 60 / 108
o = np.zeros(int(round(8 * T * SR)))
for k in range(8):
    for _ in range(26):
        a = tono(paso[rng.integers(6)], rng.uniform(.62, .95))[:int(.45 * SR)]
        pon(o, fin(a, .08), k * T + rng.normal(0, .022) + .1, rng.uniform(.2, 1), True)
    for _ in range(5):   # correas, cartucheras y bayonetas
        m = np.arange(int(.09 * SR)) / SR
        pon(o, np.sin(2 * np.pi * rng.uniform(2300, 4700) * m) * np.exp(-m / .014), k * T + rng.uniform(0, T), rng.uniform(.02, .07), True)
guarda('pasos', filtra(o, 5200, 70), 64, .8, satura=1.6, bucle=True)
# Caballos
tr = lee('trote.ogg')
o = np.zeros(int(8 * SR))
for _ in range(7):
    a = tono(tr, rng.uniform(.86, 1.12))
    pon(o, a[:int(8 * SR)] * np.hanning(int(8 * SR))[:len(a[:int(8 * SR)])], rng.uniform(0, 8), rng.uniform(.4, 1), True)
guarda('caballos', filtra(o, 4200, 50), 64, .8, satura=1.6, bucle=True)
# Una compañía gritando a la carga
gritos = [lee(p.name) for p in sorted(O.glob('y_*.wav'))]
o = np.zeros(int(5 * SR))
for k in range(44):
    a = tono(gritos[rng.integers(len(gritos))], rng.uniform(.82, 1.08))
    pon(o, fin(a, .1), min(3.4, rng.gamma(2, .5)), rng.uniform(.15, .8) * (.6 if k > 4 else 1))
guarda('gritos', fin(conv(filtra(o, 4500, 160), campo, .4)[:int(5 * SR)], 1), 64, satura=1.8)
# Voces y ruido de gente, sin que se entienda nada
ge = lee('gente.ogg', False)[:int(20 * SR)]
L = int(12 * SR)
o = ge[:L].copy()
m = len(ge) - L
o[:m] = o[:m] * np.linspace(0, 1, m) + ge[L:] * np.linspace(1, 0, m)
o2 = np.roll(tono(np.tile(o, 2), .87)[:L], 5 * SR)
w = np.hanning(L)
guarda('gente', filtra(o + o2 * np.roll(w, L // 2), 2600, 130), 48, .75, satura=1.4, bucle=True)
# Paso de carga: toque aproximado de varias cajas
caja = tono(lee('caja.wav'), .66)
B = .5
o = np.zeros(int(8 * B * SR))
for b, g in ((0, 1), (.667, .5), (1, .9), (2, 1), (2.667, .5), (3, .9), (4, 1), (4.333, .45), (4.667, .5), (5, .95), (5.333, .45), (5.667, .5), (6, 1), (7, .95)):
    for _ in range(4):
        j = rng.normal(0, .007)
        pon(o, tono(caja, rng.uniform(.93, 1.05)), b * B + .06 + j, g * rng.uniform(.6, 1), True)
        if g > .8:
            pon(o, caja, b * B + .06 + j - .045, g * .3, True)
e = np.fft.irfft(np.fft.rfft(o) * np.fft.rfft(cola(1.6, 1500, .3), len(o)), len(o))
guarda('tambor', filtra(o + e * .5, 6000, 70), 64, .8, satura=1.4, bucle=True)
# Campo tranquilo: viento en el trigo y pájaros
L = int(16 * SR)
t = np.arange(L) / L
ola = .55 + .25 * np.sin(2 * np.pi * t * 2 + 1) + .2 * np.sin(2 * np.pi * t * 5)
f = np.fft.rfftfreq(L, 1 / SR)
v = np.fft.irfft(np.fft.rfft(rng.normal(size=L)) / (1 + (f / 420) ** 1.6) * (f > 60), L)
h = np.fft.irfft(np.fft.rfft(rng.normal(size=L)) * np.exp(-((f - 5200) / 2600) ** 2), L)
o = v / v.std() * .1 * ola + h / h.std() * .022 * ola ** 2
for _ in range(13):
    pon(o, filtra(tono(lee('aves.wav'), rng.uniform(.8, 1.25)), None, 1600), rng.uniform(0, 16), rng.uniform(.04, .22), True)
guarda('campo', o, 48, .6, bucle=True)
# Fragor lejano: fusilería y artillería a kilómetros
o = np.zeros(L)
gr = filtra(tiro(.7), 900)
for _ in range(620):
    pon(o, gr, rng.uniform(0, 16), rng.exponential(.12), True)
for _ in range(16):
    pon(o, filtra(tono(lejos, rng.uniform(.6, .9)), 420), rng.uniform(0, 16), rng.uniform(.3, 1), True)
guarda('fragor', filtra(o, 1100, 30), 48, .8, satura=1.5, bucle=True)

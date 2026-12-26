"""Planta de los edificios del catastro alrededor del paseo, con la primera época en que existen.

Uso: python mundo3d/tools/huella.py BU_25830_GML.zip TRABAJO/huella.png
Cada píxel mide medio metro y vale 15 × (época + 1); cero es calle. El año es el que declara el catastro."""
import sys
from bisect import bisect_left
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'laboratorio3d'))
from entorno import catastro  # noqa: E402

EPOCAS = [850, 1025, 1181, 1202, 1256, 1431, 1600, 1812, 1848, 1888, 1911, 1932, 1956, 1977, 1991, 2025]
X0, Z0, ANCHO, ALTO = -500, -700, 1200, 1400  # metros, en el encuadre del paseo


def main(source, target):
    rows = []
    for ref, year, _, _, rings in catastro(source):
        plan = [[((e - 526728.1653238231 - X0) * 2, (4744113.050241958 - n - Z0) * 2) for e, n in ring] for ring in rings]
        xs, zs = zip(*plan[0])
        if max(xs) > 0 and min(xs) < ANCHO * 2 and max(zs) > 0 and min(zs) < ALTO * 2:
            rows.append((min(bisect_left(EPOCAS, year), 15) if year else 15, plan))
    image = Image.new('L', (ANCHO * 2, ALTO * 2))
    for epoch, plan in sorted(rows, key=lambda r: -r[0]):
        # Los patios se vacían en una capa aparte para no borrar al edificio vecino.
        layer = Image.new('1', image.size)
        draw = ImageDraw.Draw(layer)
        draw.polygon(plan[0], fill=1, outline=1)
        for hole in plan[1:]:
            draw.polygon(hole, fill=0)
        box = layer.getbbox()
        if box:
            image.paste(15 * (epoch + 1), box, layer.crop(box))
    image.save(target, optimize=True)
    print(len(rows), 'edificios', Path(target).stat().st_size, 'bytes')


main(Path(sys.argv[1]), sys.argv[2])

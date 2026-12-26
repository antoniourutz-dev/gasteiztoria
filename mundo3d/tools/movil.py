"""Copias a media resolución de las imágenes del paseo, para el móvil.

Uso: python3 mundo3d/tools/movil.py mundo3d/web/data

El teléfono ya las reducía al abrirlas; con la copia hecha descarga la cuarta parte y no necesita descomprimir
la imagen grande. Se guardan al lado de la original, con el sufijo «-m».
"""

import sys
from pathlib import Path

from PIL import Image


def main(datos):
    antes = despues = 0
    for ruta in [*(datos / "fachadas").glob("*.webp"), *(datos / "hitos").glob("*.webp"), datos / "suelo-2025.webp"]:
        if ruta.stem.endswith("-m"):
            continue
        with Image.open(ruta) as original:
            copia = original.resize((original.width // 2, original.height // 2), Image.LANCZOS)
        destino = ruta.with_name(ruta.stem + "-m.webp")
        copia.save(destino, quality=80, alpha_quality=80, method=6)
        antes += ruta.stat().st_size
        despues += destino.stat().st_size
    print(f"{antes / 1e6:.1f} MB en ordenador, {despues / 1e6:.1f} MB en móvil")


if __name__ == "__main__":
    main(Path(sys.argv[1]))

#!/usr/bin/env python3
"""Convierte a WebP las imágenes de una carpeta de originales del estadio.

    python3 modelos3d/optimizar.py <originales> modelos3d/mendizorrotza

Solo hace falta al añadir o cambiar una fotografía. Requiere Pillow. Cada foto
genera una copia de 1600 px como máximo (1920 px en las ortofotos del entorno,
que sirven de suelo) y una miniatura `-min` para las tiras del archivo.
"""
import sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps
import io

def srgb(im):
    perfil = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    if perfil and im.mode == 'RGB':
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(perfil)), ImageCms.createProfile('sRGB'))
    return im if im.mode in ('RGB', 'L') else im.convert('RGB')

def main(src, dst):
    out = dst / 'fotos'
    out.mkdir(parents=True, exist_ok=True)
    for f in sorted(src.iterdir()):
        if f.suffix.lower() not in ('.jpg', '.png'):
            continue
        with Image.open(f) as im:
            im = srgb(im)
        top = 1920 if f.name.startswith('wide') else 1600
        full = im.copy()
        full.thumbnail((top, top), Image.LANCZOS)
        full.save(out / (f.stem + '.webp'), quality=78, method=6)
        im.thumbnail((180, 180), Image.LANCZOS)
        im.save(out / (f.stem + '-min.webp'), quality=70, method=6)

if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))

#!/usr/bin/env python3
"""Genera las copias ligeras de las fotografías que usan las tarjetas y las listas.

    python3 scripts/build_thumbnails.py

Se ejecuta a mano al añadir o cambiar una foto en `dist/city/photos/`; el
resultado se guarda en el repositorio. Requiere Pillow. `validate.py` comprueba
que ninguna foto se quede sin su copia.
"""
from pathlib import Path

DIST = Path(__file__).resolve().parents[1] / 'dist'
WIDTH = 640


def save(source, target, size, quality):
    from PIL import Image
    with Image.open(source) as original:
        profile = original.info.get('icc_profile')
        image = original.convert('RGB')
    image.thumbnail(size, Image.LANCZOS)
    image.save(target, quality=quality, method=6, **({'icc_profile': profile} if profile else {}))
    if target.suffix == source.suffix and target.stat().st_size >= source.stat().st_size:
        target.write_bytes(source.read_bytes())


def main():
    out = DIST / 'city/mini'
    out.mkdir(exist_ok=True)
    photos = sorted((DIST / 'city/photos').glob('*.webp'))
    for photo in photos:
        save(photo, out / photo.name, (WIDTH, 900), 74)
    for old in set(out.glob('*.webp')) - {out / p.name for p in photos}:
        old.unlink()
    save(DIST / '1888.webp', DIST / '1888-640.webp', (WIDTH, WIDTH), 70)
    save(DIST / '1888.webp', DIST / '1888-fondo.webp', (850, 850), 26)  # textura muy tenue de las cabeceras
    print(f'{len(photos)} copias ligeras en {out.relative_to(DIST.parent)}')


if __name__ == '__main__':
    main()

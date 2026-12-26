#!/usr/bin/env python3
"""Dibuja el logotipo único de Gasteiztoria: `dist/logo.svg`.

    pip install fonttools brotli uharfbuzz
    python3 scripts/build_logo.py

Une el perfil de iglesias de `dist/favicon.svg` con el nombre en Newsreader,
apoyado en la misma línea de suelo. Las letras van como trazos: el logotipo sale
igual en todas las páginas y no espera a que se cargue la letra. Los huecos de
las ventanas son transparentes, y por eso el mismo archivo sirve en claro
(`.gt-logo`) y sobre fondo oscuro (`.gt-logo claro`). Solo hay que volver a
ejecutarlo si cambia el emblema o la letra.
"""
from io import BytesIO
from pathlib import Path
import re

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import uharfbuzz as hb

DIST = Path(__file__).resolve().parent.parent / 'dist'
NAME = 'Gasteiztoria'
SIZE, WEIGHT, OPTICAL, TRACKING = 42, 540, 42, -0.04
EMBLEM_WIDTH, GAP, BASELINE = 56, 8, 45.5


def letters(x: float) -> tuple[str, float]:
    font = TTFont(DIST / 'fonts/newsreader-latin-standard-normal.woff2')
    font.flavor = None
    font = instantiateVariableFont(font, {'wght': WEIGHT, 'opsz': OPTICAL})
    data = BytesIO()
    font.save(data)
    face = hb.Face(data.getvalue())
    buffer = hb.Buffer()
    buffer.add_str(NAME)
    buffer.guess_segment_properties()
    hb.shape(hb.Font(face), buffer, {'liga': False})
    scale = SIZE / face.upem
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    for info, position in zip(buffer.glyph_infos, buffer.glyph_positions):
        move = (scale, 0, 0, -scale, x + position.x_offset * scale, BASELINE)
        glyphs[order[info.codepoint]].draw(TransformPen(pen, move))
        x += position.x_advance * scale + TRACKING * SIZE
    return pen.getCommands(), x - TRACKING * SIZE


def main() -> None:
    icon = (DIST / 'favicon.svg').read_text(encoding='utf-8')
    walls, lines, windows = re.findall(r'<path[^>]*/>', icon)
    windows = windows.replace('#faf7ef', '#000')
    path, end = letters(EMBLEM_WIDTH + GAP)
    width = round(end + 1)
    (DIST / 'logo.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 50" fill="#184038">\n'
        f' <title>{NAME}</title>\n'
        f' <mask id="v" maskUnits="userSpaceOnUse" x="0" y="0" width="56" height="50">'
        f'<path fill="#fff" d="M0 0h56v50H0z"/>{windows}</mask>\n'
        f' <g mask="url(#v)">{walls}{lines}</g>\n'
        f' <path d="{path}"/>\n</svg>\n', encoding='utf-8')
    print(f'dist/logo.svg: {width} × 50')


if __name__ == '__main__':
    main()

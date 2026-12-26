#!/usr/bin/env python3
"""Comprueba que toda la web usa el mismo logotipo, `/logo.svg`.

    python3 scripts/check_logo.py site-output

Cada enlace de marca debe llevar el dibujo único, sin otro emblema ni el nombre
escrito con otra letra, y la página tiene que cargar `tokens.css`, donde se
decide su tamaño.
"""
from pathlib import Path
import re
import sys

BRAND = re.compile(r'<a\b[^>]*?(?:class="[^"]*\b(?:brand|wordmark|citybrand|marca|footBrand|logo)\b[^"]*"|id="(?:brandLink|wHome)")[^>]*>(.*?)</a>', re.S)
LOGO = re.compile(r'<img\b[^>]*class="gt-logo[^"]*"[^>]*src="/logo\.svg"[^>]*alt="Gasteiztoria"')


def check(out: Path) -> int:
    pages, bad = 0, []
    for page in sorted(out.rglob('*.html')):
        html = page.read_text(encoding='utf-8')
        name = page.relative_to(out).as_posix()
        marks = BRAND.findall(html)
        if any(len(LOGO.findall(mark)) != 1 or '<svg' in mark for mark in marks):
            bad.append(name + ': logotipo distinto')
        if re.search(r'<img\b[^>]*src="[^"]*favicon\.svg"', html):
            bad.append(name + ': emblema suelto en la página')
        if LOGO.search(html):
            pages += 1
            if 'tokens.css' not in html:
                bad.append(name + ': falta tokens.css')
    if bad or not pages:
        raise SystemExit('\n'.join(bad[:40]) or 'Ninguna página lleva el logotipo')
    return pages


if __name__ == '__main__':
    print('Un solo logotipo en', check(Path(sys.argv[1])), 'páginas')

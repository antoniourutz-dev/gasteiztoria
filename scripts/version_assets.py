#!/usr/bin/env python3
"""Añade a cada CSS y JS enlazado desde las páginas una versión según su contenido.

    python3 scripts/version_assets.py site-output

`/tokens.css` pasa a `/tokens.css?v=1f3c9a02`. Así el navegador puede guardar el
archivo sin volver a preguntar por él (`vercel.json`) y, cuando se publica un
cambio, nunca mezcla una página nueva con estilos o código antiguos.
Es el último paso de la publicación: después no debe cambiar ningún CSS ni JS.
"""
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import posixpath
import re
import sys

LINK = re.compile(r'(<(?:script|link)\b[^>]*?\s(?:src|href)=")([^"?#]+\.(?:css|m?js))(?:\?[^"#]*)?(")')
BASE = re.compile(r'<base\b[^>]*\shref="([^"]*)"')


def version(out: Path) -> int:
    root = out.resolve()

    @lru_cache(maxsize=None)
    def fingerprint(path: str):
        target = (root / path.lstrip('/')).resolve()
        if not target.is_relative_to(root) or not target.is_file():
            return None
        return sha256(target.read_bytes()).hexdigest()[:8]

    changed = 0
    for page in sorted(root.rglob('*.html')):
        source = page.read_text(encoding='utf-8')
        folder = '/' + page.parent.relative_to(root).as_posix().strip('.')
        base = BASE.search(source)
        if base:
            folder = posixpath.join(folder, base[1])

        def tag(match):
            address = match[2]
            # Lo externo no se toca, y las carpetas de /3d-assets/ ya llevan la versión en el nombre.
            if '//' in address or address.startswith('/3d-assets/') and address.count('/') > 2:
                return match[0]
            mark = fingerprint(posixpath.normpath(posixpath.join(folder, address)))
            return f'{match[1]}{address}?v={mark}{match[3]}' if mark else match[0]

        result = LINK.sub(tag, source)
        if result != source:
            page.write_text(result, encoding='utf-8')
            changed += 1
    return changed


if __name__ == '__main__':
    print(f'CSS y JS con versión en {version(Path(sys.argv[1]))} páginas')

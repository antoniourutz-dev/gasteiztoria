"""Final public-output hygiene pass run after all SHA-locked build steps.

Strips internal editorial TODO notes from published JSON files and keeps
robots.txt synchronized with SITE_ORIGIN without modifying source files in dist/.
"""
import json
import sys
from pathlib import Path

from build_records import ORIGIN


def strip_todos(obj):
    if isinstance(obj, dict):
        return {k: strip_todos(v) for k, v in obj.items() if k != 'todo'}
    if isinstance(obj, list):
        return [strip_todos(item) for item in obj]
    return obj


def sanitize(out: Path) -> int:
    removed = 0
    cuadernos = out / 'cuadernos.json'
    if cuadernos.is_file():
        raw = cuadernos.read_text(encoding='utf-8')
        before = raw.count('"todo"')
        cleaned = strip_todos(json.loads(raw))
        out_text = json.dumps(cleaned, ensure_ascii=False, indent=2) + '\n'
        if 'TODO:' in out_text:
            raise ValueError('Residual TODO marker in published cuadernos.json')
        cuadernos.write_text(out_text, encoding='utf-8')
        removed = before

    robots = out / 'robots.txt'
    robots.write_text(
        f'User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n',
        encoding='utf-8',
    )
    print(f'Public output sanitized ({removed} internal TODO fields stripped)')
    return removed


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('site-output')
    sanitize(target)

"""Generate approved sections and source lists without changing unrelated stories."""
from html import escape
import json
from pathlib import Path
from build_calendar import fetch
from build_publication import pair, replace_once

VERSION = 'es-eu-03'
SOURCES = {
    'judimendi': 'https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/63/20/36320.pdf#page=11',
    'zaramaga': 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-4225',
    'trenico': 'https://blogs.vitoria-gasteiz.org/medios/2025/05/22/los-herran-se-convierte-en-punto-de-memoria-del-trenico-mas-de-50-anos-despues-de-su-ultimo-viaje/',
}


def apply_album(out, rows):
    values = {r['slug']:r['value'] for r in rows}
    if len(rows)!=len(SOURCES) or set(values)!=set(SOURCES):
        raise ValueError('Incomplete story corrections')
    original = {s['id']:s for s in json.loads(Path('editorial/stories.json').read_text())}
    for slug, src in SOURCES.items():
        change = values[slug]
        if src != change['url']:
            raise ValueError('Unreviewed source')
        for lang in ('es','eu'):
            path = out/'istorioak'/f'{slug}-{lang}.html'
            page = path.read_text()
            label = escape(pair(change['label'])[lang])
            link = f'<li><a href="{escape(src)}">{label} ↗</a></li>'
            if src in page:
                raise ValueError('Source already linked')
            page = replace_once(page, '</ul></details>', link+'</ul></details>')
            if slug=='trenico':
                dato = out/'istorioak'/f'dato-{lang}.html'
                dato.write_text(replace_once(dato.read_text(),link,''))
            else:
                field = 'second' if slug=='judimendi' else 'memory'
                old = escape(original[slug][field][lang],quote=False)
                new = escape(pair(change['text'])[lang],quote=False)
                page = replace_once(page,'<p>'+old+'</p>', '<p>'+new+'</p>')
            path.write_text(page)
    manifest = out/'origen-publicacion.json'
    data = json.loads(manifest.read_text())
    data['stories'] = dict(id=VERSION,pages=['dato',*sorted(values)])
    manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2))
    print('Oposik', VERSION, 'four illustrated stories checked in both languages')


if __name__ == '__main__':
    apply_album(Path('site-output'),fetch('gasteiz_publication_patch',VERSION))

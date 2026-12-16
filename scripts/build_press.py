"""Publish reviewed newspaper entries from Oposik without redistributing the scans."""
from html import escape
import json
from pathlib import Path
from editorial_quality import minimum
from build_calendar import fetch
from build_publication import pair, replace_once

VERSION = 'press-es-eu-01'
PAGES = {
    'garayo': ('1880-04-17', 1),
    'ajuria': ('1906-12-24', 1), 'aranza': ('1906-12-24', 4),
    'nieve': ('1917-12-27', 1),
    'tren': ('1919-09-09', 1), 'dato19': ('1919-09-09', 1),
    'arbulo': ('1920-01-02', 4),
    'fiesta': ('1920-08-05', 1), 'comer': ('1920-08-05', 1),
    'dato20': ('1920-08-05', 1), 'pelota': ('1920-08-05', 2),
    'teatro': ('1922-12-22', 1), 'dato22': ('1922-12-22', 1),
}
EVENTS = {'tren': '1919-09-08', 'pelota': '1920-08-04'}
READERS = {'dato', 'trenico', 'fronton', 'autobuses'}
FIXED = {'day', 'printed', 'page', 'topic', 'story', 'key', 'name', 'url'}


def apply_press(out, rows):
    changes = {r['slug']: r['value'] for r in rows}
    catalog = out / 'egunez-data.js'
    prefix, raw = catalog.read_text().split('=', 1)
    entries = json.loads(raw.strip().rstrip(';'))
    printed = [e['key'] for e in entries if e.get('printed')]
    if (changes.keys() != PAGES.keys() or set(printed) != set(PAGES)
            or len(rows) != len(PAGES) or len(printed) != len(PAGES)):
        raise ValueError('Missing or repeated clipping')
    pages = {}
    for index, old in enumerate(entries):
        key = old['key']
        if key not in changes:
            continue
        item = changes[key]
        if (set(item) != FIXED | {'title', 'body', 'release'} or item['release'] != VERSION
                or any(item[f] != old[f] for f in FIXED) or old.get('image')
                or (item['printed'], item['page']) != PAGES[key]
                or item['day'] != EVENTS.get(key, item['printed'])):
            raise ValueError('Unreviewed newspaper reference: ' + key)
        pair(item['title'])
        if any(len(t.split()) < minimum(65, lang) for lang,t in pair(item['body']).items()):
            raise ValueError('Review both languages: ' + key)
        entries[index] = item
        if item['story'] in READERS:
            for lang in ('es', 'eu'):
                path = out / 'istorioak' / (item['story'] + '-' + lang + '.html')
                page = pages.setdefault(path, path.read_text())
                for tag, field in [('h2', 'title'), ('p', 'body')]:
                    def fragment(row):
                        return f"<{tag}>{escape(row[field][lang], quote=False)}</{tag}>"
                    page = replace_once(page, fragment(old), fragment(item))
                pages[path] = page

    # A release identifies the edition. A print date determines the citation UI.
    script = out / 'egunez.js'
    js = script.read_text()
    if js.count('if(item.release){') != 2 or len(pages) != 2 * len(READERS):
        raise ValueError('Review newspaper layout')
    manifest = out / 'origen-publicacion.json'
    report = json.loads(manifest.read_text())
    report['calendar'] = [
        dict(id=e['key'], edition=e['release'],
             words={l: len(e['body'][l].split()) for l in ('es', 'eu')},
             **({f: e[f] for f in ('day', 'printed', 'page', 'name', 'url')} if e.get('printed') else {}))
        for e in entries
    ]
    script.write_text(js.replace('if(item.release){', 'if(item.release && !item.printed){'))
    catalog.write_text(prefix + '= ' + json.dumps(entries, ensure_ascii=False, indent=2) + ';\n')
    for path, page in pages.items():
        path.write_text(page)
    manifest.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print('Oposik', VERSION, len(changes), 'press entries,', len(pages), 'reader pages')


if __name__ == '__main__':
    apply_press(Path('site-output'), fetch('gasteiz_publication_patch', VERSION))

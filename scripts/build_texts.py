"""Materialize only the approved ES/EU narrative deltas. No private edition reader."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
from build_calendar import fetch

RELEASE = 'text-cc921d-01'
DIGEST = '69dd6145ea97e31d0afe1b983e9d82540256dc77a96a49c895f288b3686bf4d1'
BASE = {
    'city/history-layers.json': 'e8400ed0ec0b5071819b63ff60db85086f65c1be764f4ed34238f373e2e57fd2',
    'ehun-data.js': 'c1e78dff9c640e9ef86564ad07391738fbda3c9f6c9f18220feee463f1ec47cc',
    'kaleak-data.js': 'b5563e07725e103fbcc068ee91c8864330355b7d3a2c40636d468c54e0c85731',
}


OUTPUT = {
    'city/history-layers.json': '18e6f3bdeb416a0f92fd894982d1dfe64a7ec20eca8a1eb35ad0f8cedde344b3',
    'ehun-data.js': '6bd14c9069ee41c6db136727baaa0712ea5462375b734c15d48feed8b7af649f',
    'kaleak-data.js': '805630c4e97fc5cc263494fdc36b54ef93e09eb66379e4d23c9591ab7af80b9f',
}


def check(condition):
    if not condition:
        raise ValueError('Review bilingual release or base edition')


def validate(key, pair):
    check(set(pair) == {'es', 'eu'} and pair['es'] != pair['eu'])
    for value in pair.values():
        if key == 'history':
            check(isinstance(value, list) and len(value) >= 1)
        else:
            value = [value]
        for s in value:
            check(isinstance(s, str) and s.strip() and not any(x in s for x in ('<','>','https:', 'http:', '://','\x00')))


def publish(out, rows):
    edits = {r['slug']: r['value'] for r in rows}
    check(len(edits) == len(rows) == 417)
    payload = json.dumps(edits, sort_keys=True, ensure_ascii=False).encode()
    check(hashlib.sha256(payload).hexdigest() == DIGEST)
    if all(hashlib.sha256((out/name).read_bytes()).hexdigest() == sha for name, sha in OUTPUT.items()):
        check(json.loads((out/'origen-publicacion.json').read_text())['texts']['edition'] == RELEASE)
        return
    data, starts = [], []
    for name, sha in BASE.items():
        raw = (out / name).read_bytes()
        check(hashlib.sha256(raw).hexdigest() == sha)
        head, body = raw.decode().split('=', 1) if name.endswith('.js') else ('', raw.decode())
        starts.append(head)
        data.append(json.loads(body.strip().rstrip(';')))
    atlas, groups, streets = data
    places = [f for ph in atlas['phases'] for f in ph['features']]
    index = {'place/'+f['id']: f for f in places}
    check(len(places) == len(index))
    legends = set()
    inherited = []
    for family, prefix in [(groups,'story/'), (streets,'story/street/')]:
        for group in family:
            for item in group['items']:
                key = prefix + item['id']
                check(key not in index)
                index[key] = item
                if group['id'] == 'leyendas':
                    legends.add(key)
                if family is groups:
                    place = index['place/'+item['place']]
                    for field, parent in [('name','name'), ('look','look'), ('body','desc')]:
                        if item[field] == place[parent] and field not in edits.get(key, {}):
                            inherited.append((item, field, place, parent))

    counts = {'places': 0, 'stories': 0, 'streets': 0, 'new': 0}
    for key, patch in edits.items():
        if key.startswith('new/'):
            continue
        place = key.startswith('place/')
        allowed = {'name','desc','context','look','history','note'} if place else {'title','lead','body','end','look'}
        check(key in index and patch and set(patch) <= allowed)
        item = index[key]
        for field, pair in patch.items():
            validate(field, pair)
            check(field in item or field in ('history', 'note'))
            if key in legends and field in ('lead', 'body'):
                pair = {lang:item[field][lang].split(' · ',1)[0]+' · '+s for lang,s in pair.items()}
            check(item.get(field) != pair)
            item[field] = pair
        counts['places' if place else 'streets' if key.startswith('story/street/') else 'stories'] += 1
    for item, field, place, parent in inherited:
        item[field] = place[parent]

    for key, patch in sorted(edits.items()):
        if not key.startswith('new/'):
            continue
        slug = key[4:]
        check(slug == 'vg-'+patch['place'] and 'story/'+slug not in index)
        group, = [g for g in groups if g['id'] == patch['group']]
        f = index['place/'+patch['place']]
        # Use the same existing 2025 tile and caption as build_ehun.py.
        x,y = [v*5 for v in f['anchor']]
        tile = f'city/detail/2025/{int(x)}-{int(y)}.webp'
        check((out/tile).is_file())
        story = dict(id=slug, place=f['id'], name=f['name'], period=f['period'],
                     body=f['desc'], look=f['look'], links=patch['links'],
                     sortYear=int(patch['year']) if patch['year'] else None,
                     aerial=tile, xy=[round((v-int(v))*100,2) for v in (x,y)],
                     date=dict(es='Entorno en 2025',eu='Ingurua 2025ean'),
                     credit='geoEuskadi · Eusko Jaurlaritza / Gobierno Vasco',
                     alt=dict(es='Vista aérea del entorno actual',eu='Gaur egungo inguruaren aireko irudia'),
                     original='https://www.geo.euskadi.eus/')
        check(all(s.startswith(('https://www.vitoria-gasteiz.org/', 'https://blogs.vitoria-gasteiz.org/')) for s in story['links']))
        for field in ('title','lead','end'):
            validate(field, patch[field])
            story[field] = patch[field]
        group['items'].append(story)
        counts['new'] += 1
    check(counts == dict(places=301, stories=96, streets=17, new=3))
    for name, head, obj in zip(BASE, starts, data):
        text = json.dumps(obj, ensure_ascii=False, indent=2)
        (out/name).write_text(head+'= '+text+';\n' if head else text+'\n')
        check(hashlib.sha256((out/name).read_bytes()).hexdigest() == OUTPUT[name])
    path = out/'origen-publicacion.json'
    report = json.loads(path.read_text())
    # "places" is the legacy delta count, not the size of the public collection.
    patched = {key.removeprefix('place/') for key in edits if key.startswith('place/')}
    public = {f['id'] for ph in atlas['phases'] for f in ph['features']}
    check(patched <= public and len(patched) == counts['places'])
    report['texts'] = dict(edition=RELEASE, linkedStories=3, **counts,
        placesScope='historicalRecordsUpdatedInThisEdition',
        placesLabel={'es':'Fichas modificadas en este lote','eu':'Sorta honetan aldatutako fitxak'})
    report['historicalRecords'] = dict(
        totalPublished=len(public), updatedInTextEdition=len(patched),
        unchangedInTextEdition=len(public-patched), textEdition=RELEASE,
        label={'es':'Total de fichas históricas publicadas','eu':'Argitaratutako historia fitxak guztira'},
        byPhase={ph['id']:len(ph['features']) for ph in atlas['phases']})
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print('Oposik', RELEASE, counts)


if __name__ == '__main__':
    def batch(i):
        return fetch('gasteiz_publication_patch', RELEASE+'-'+str(i))
    with ThreadPoolExecutor(max_workers=4) as pool:
        publish(Path('site-output'), [row for part in pool.map(batch,range(7)) for row in part])

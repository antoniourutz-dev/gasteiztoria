"""Audit the generated bilingual edition, not the pre-migration copies.

Run python3 scripts/editorial_quality.py site-output [--strict] [--json].
Length is an editorial warning, not proof of completeness. --strict exits 1
for outstanding warnings. Missing translations and broken IDs always fail.
The illustrated album has its own visual rhythm: verify both pages, never pad
its 25 stories to meet a generic word count. Count street texts separately
even when the discovery index groups two versions of the same subject.
"""
import argparse
import json
from pathlib import Path


def minimum(es, lang):
    if lang not in ('es', 'eu'):
        raise ValueError(lang)
    return es if lang == 'es' else (74 * es + 99) // 100


def audit(out):
    def data(name):
        raw = (out/name).read_text()
        if name.endswith('.js'):
            return json.JSONDecoder().raw_decode(raw.split('=', 1)[1].lstrip())[0]
        return json.loads(raw)

    album = data('story-index.js')
    illustrated = {r['id'] for r in album}
    if len(illustrated) != len(album):
        raise ValueError('Duplicate illustrated story')
    for lang in ('es','eu'):
        pages = {p.name[:-8] for p in (out/'istorioak').glob('*-'+lang+'.html') if p.stat().st_size}
        if pages != illustrated:
            raise ValueError('Illustrated routes not in sync: '+lang)

    report = {'illustratedExcluded':len(album), 'groups':{}, 'warnings':[]}

    def measure(group, limit, entries):
        floors = {lang:minimum(limit,lang) for lang in ('es','eu')}
        seen = set()
        stats = {'minimum':floors, 'below':dict(es=0,eu=0)}
        for key,fields in entries:
            if not key or key in seen:
                raise ValueError('Invalid ID: '+group)
            seen.add(key)
            for lang,threshold in floors.items():
                words = 0
                for field in fields:
                    value = field[lang]
                    parts = value if isinstance(value,list) else [value]
                    if not parts or not all(isinstance(p,str) and p.strip() for p in parts):
                        raise ValueError(f'Missing {key} / {lang}')
                    words += sum(len(p.split()) for p in parts)
                if words < threshold:
                    stats['below'][lang] += 1
                    report['warnings'].append(dict(group=group,id=key,lang=lang,words=words,minimum=threshold))
        if not seen:
            raise ValueError('Empty group: '+group)
        stats['total'] = len(seen)
        report['groups'][group] = stats

    # Body only. Do not borrow image notes, sources or embedded events to pass.
    measure('places',150,((r['id'],[r['history']]) for p in data('city/history-layers.json')['phases']
                          for r in p['features']))
    for group in ('ehun','kaleak'):
        rows = [r for g in data(group+'-data.js') for r in g['items']]
        measure(group,150,((r['id'], [r['lead'],r['body'],r['look']] +
                            ([r['end']] if group=='ehun' else []) + r.get('sections',[]) +
                            ([r['reading']['text']] if 'reading' in r else [])) for r in rows))
    measure('calendar',65,((r['key'],[r['body']]) for r in data('egunez-data.js')))
    measure('memory',100,((r.get('place') or r['atlasId'],[r['text']]) for r in data('memory.js')))
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path,nargs='?',default=Path('site-output'))
    parser.add_argument('--strict',action='store_true')
    parser.add_argument('--json',action='store_true')
    args = parser.parse_args()
    result = audit(args.out)
    if args.json:
        print(json.dumps(result,ensure_ascii=False,indent=2))
    else:
        print('Illustrated stories excluded:', result['illustratedExcluded'])
        for group,stats in result['groups'].items():
            print(group,stats)
        print('Length warnings:',len(result['warnings']))
    if args.strict and result['warnings']:
        raise SystemExit(1)

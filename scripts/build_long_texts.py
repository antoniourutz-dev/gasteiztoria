"""Notebook and cathedral copy from the approved bilingual Oposik release."""
from hashlib import sha256
import json
from pathlib import Path

from build_calendar import fetch
from build_publication import pair, replace_once

VERSION = 'long-es-eu-07-v1'
DIGEST = 'af90c567ffb57005df4f90841e0e54bc4760d97994aa10245a86c8a5892c7032'
RECORDS = {
    'juderia': ('1992-05-12', 'juderia'),
    'verde': ('2010-10-21', 'capital-verde'),
}


def connect_records(out):
    # Two chronological entries refer directly to catalogue records, not to vg-* stories.
    data = json.loads((out/'city/history-layers.json').read_text())
    path = out/'egunez-data.js'
    prefix, raw = path.read_text().split('=', 1)
    entries = json.loads(raw.strip().rstrip(';'))
    for key, (day, slug) in RECORDS.items():
        event, = [x for x in entries if x['key'] == key and x['day'] == day and x.get('release')]
        record, = [r for phase in data['phases'] for r in phase['features'] if r['id'] == slug]
        event.update(story=None, record=slug, recordName=pair(record['name']))
    path.write_text(prefix+'= '+json.dumps(entries,ensure_ascii=False,indent=2)+';\n')
    js = out/'egunez.js'
    code = replace_once(js.read_text(), "link(s.name[lang]+' →',s.cover?",
        "item.record?link(item.recordName[lang]+' →','#bilduma/'+item.record):link(s.name[lang]+' →',s.cover?")
    for line in (
        "   if(item.key==='verde')actions.prepend(link('Green Capital 2012 →','#bilduma/capital-verde'));\n",
        "    if(item.key==='juderia')actions.prepend(link(tr('Nueva Dentro · Judería','Barnekale Berria')+' →','#bilduma/juderia'));\n",
        "    if(item.key==='verde')actions.prepend(link('Green Capital 2012 →','#bilduma/capital-verde'));\n",
    ):
        code = replace_once(code, '\n'+line, '\n')
    js.write_text(code)
    archive = out/'archive.js'
    archive.write_text(replace_once(archive.read_text(), 'both(storyById.get(e.story)?.name)',
                                   'both(e.recordName || storyById.get(e.story)?.name)'))


def publish(out, rows):
    edits = {r['slug']:r['value'] for r in rows}
    if len(rows) != 6 or sha256(json.dumps(edits,ensure_ascii=False,sort_keys=True).encode()).hexdigest() != DIGEST:
        raise ValueError('Incomplete or changed bilingual publication')
    books = out/'cuadernos.json'
    cat = out/'city/cathedral-stories.json'
    if (sha256(books.read_bytes()).hexdigest() != '28512258984c2b6501a8b8886c651547548812e35291bdbfe292563094f30a03' or
            sha256(cat.read_bytes()).hexdigest() != '30caa01fb2701e965cb70074af37e2f592fa3daa182e03522735e831ba8a32f9'):
        raise ValueError('Base texts changed')
    book = json.loads(books.read_text())
    for slug in ('florida','zabalgunea','geltokia'):
        stop, = [s for s in book['route']['stops'] if s['id']==slug]
        stop['story'] = pair(edits[slug]['story'])
        stop['deepDive']['bibliography'] = edits[slug]['bibliography']
    section = book['story1181']['deepDive']
    charter = edits['story1181']
    for field in ('primaryExcerpts','bibliography'):
        section[field] = charter[field]
    section['sources'].extend(charter['sources'])
    books.write_text(json.dumps(book,ensure_ascii=False,indent=2)+'\n')
    stories = json.loads(cat.read_text())
    for slug in ('catedral-nueva','santa-maria'):
        for lang in ('es','eu'):
            for key, value in edits[slug][lang].items():
                if key not in ('storyIntro','storyClue','storyGeo','storyArchive','oldCaption','newCaption'):
                    raise ValueError('Unexpected cathedral field')
                stories[slug][lang][key] = value
    cat.write_text(json.dumps(stories,ensure_ascii=False,indent=2)+'\n')
    connect_records(out)
    manifest = out/'origen-publicacion.json'
    report = json.loads(manifest.read_text())
    report['longTexts'] = dict(edition=VERSION, stops=3, cathedrals=2, charter=1, calendarRecords=list(RECORDS))
    manifest.write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print('Oposik',VERSION,'6 bilingual entries and 2 record links')


if __name__=='__main__':
    publish(Path('site-output'),fetch('gasteiz_publication_patch',VERSION))

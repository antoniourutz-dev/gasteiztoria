"""Apply reviewed bilingual fields to static output, with no draft or local fallback."""
from html import escape
import json
from pathlib import Path
from build_calendar import fetch

VERSION = 'es-eu-02'
CHAPTERS = ('02','05','06','07')


def pair(value):
    if set(value) != {'es','eu'} or any(not isinstance(t,str) or not t.strip() or '<' in t or '>' in t for t in value.values()):
        raise ValueError('Incomplete translation')
    return value


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Review build template or source edition')
    return text.replace(old, new)


def apply_patch(out, rows):
    edits = {row['slug']:row['value'] for row in rows}
    if len(rows) != len(edits) or set(edits) != {'campo','catedral-nueva','maistrak','map1888',*CHAPTERS}:
        raise ValueError('Incomplete edition')
    event = edits['campo']
    if set(event) != {'day','key','story','topic','name','title','body','url','second'}:
        raise ValueError('Unexpected event fields')
    if min(len(t.split()) for t in pair(event['body']).values()) < 65:
        raise ValueError('Review calendar copy')
    pair(event['title'])
    if event['url'] != 'https://www.athletic-club.eus/equipos/athletic-club/1923-24/partidos/' or event['second'] != 'https://www.laliga.com/es-DE/noticias/historia-mendizorroza-estadio-deportivo-alaves':
        raise ValueError('Unreviewed source')
    path = out / 'egunez-data.js'
    prefix, raw = path.read_text().split('=',1)
    events = json.loads(raw.strip().rstrip(';'))
    index, = [i for i,e in enumerate(events) if e['key']=='campo']
    if any(events[index][f]!=event[f] for f in ('key','day','topic','story')) or events[index].get('release'):
        raise ValueError('Unexpected event relationship')
    events[index] = dict(event,release=VERSION)
    path.write_text(prefix+'= '+json.dumps(events,ensure_ascii=False,indent=2)+';\n')
    path = out / 'egunez.js'
    # Keep the archive link in the figure, use the second source in the actions.
    code = replace_once(path.read_text(), "actions.lastElementChild.remove();", "if(!item.second)actions.lastElementChild.remove();")
    path.write_text(replace_once(code,":item.name)+' ↗',item.url)",":item.second?'LaLiga':item.name)+' ↗',item.second||item.url)"))

    books = out / 'cuadernos.json'
    data = json.loads(books.read_text())
    for slug in CHAPTERS:
        chapter, = [v for v in data['chapters'] if v['id']==slug]
        chapter['summary'] = pair(edits[slug])
    books.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    cathedral = out / 'city/cathedral-stories.json'
    stories = json.loads(cathedral.read_text())
    for lang, credit in pair(edits['catedral-nueva']).items():
        if not all(x in credit for x in ('Instituto Geográfico Nacional','CC BY 4.0','geoEuskadi')):
            raise ValueError('Review attribution')
        stories['catedral-nueva'][lang]['storyCredit'] = credit
    cathedral.write_text(json.dumps(stories,ensure_ascii=False,indent=2)+'\n')
    for lang in ('es','eu'):
        file = out / 'istorioak' / ('maistrak-'+lang+'.html')
        text = file.read_text()
        for field,tag in [('heading','h2'),('first','p')]:
            new = escape(pair(edits['maistrak'][field])[lang],quote=False)
            old = new.replace('Zapatari kale','Hedegile kale')
            text = replace_once(text, f'<{tag}>{old}</{tag}>', f'<{tag}>{new}</{tag}>')
        file.write_text(text)
    if edits['map1888'] != 'https://contenido.ign.es/web/catalogo-cartoteca/resources/html/016434.html':
        raise ValueError('Review IGN record')
    for path in [books,cathedral,out/'index.html',out/'mapa.html',out/'atlas-lab.html']:
        path.write_text(replace_once(path.read_text(),'https://centrodedescargas.cnig.es/CentroDescargas/detalleArchivo?sec=10899618',edits['map1888']))
    file = out/'origen-publicacion.json'
    report = json.loads(file.read_text())
    report['calendar'] = [dict(id=e['key'],edition=e['release'],words={l:len(e['body'][l].split()) for l in ('es','eu')}) for e in events if e.get('release')]
    report['edition'] = dict(id=VERSION,fields=sorted(edits))
    file.write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print('Oposik',VERSION,len(edits),'verified updates')


if __name__ == '__main__':
    apply_patch(Path('site-output'),fetch('gasteiz_publication_patch',VERSION))

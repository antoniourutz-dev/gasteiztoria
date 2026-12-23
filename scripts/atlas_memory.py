"""Additional public, reviewed records shared by the connected and offline editions."""
from datetime import date
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
import json
import re


def editorial(name):
    return json.loads((Path(__file__).resolve().parents[1]/'editorial'/(name+'.json')).read_text())


MAPS = editorial('geoaraba')
LINKED_MAPS = {y:layer['source'] for y,layer in MAPS.items()}
EDITION = 'atlas-20261223'
LANG = ('es','eu')


def maps(out,manifest):
    files=manifest['cartography']['files']
    known={f['path'] for f in files}
    for year,layer in MAPS.items():
        expected={f'city/{year}.webp'} | {f'city/detail/{year}/{x}-{y}.webp' for x in range(5) for y in range(5)}
        if expected != layer['sha256'].keys() or known & expected:
            raise ValueError('Review GeoAraba inventory '+year)
        for path,digest in layer['sha256'].items():
            data=(out/path).read_bytes()
            if sha256(data).hexdigest()!=digest or data[8:12]!=b'WEBP':
                raise ValueError('Unexpected map '+path)
            files.append(dict(path=path,year=year,layer=layer['layer'],sha256=digest,bytes=len(data),
                              source=layer['source'],edition=EDITION,license='CC BY 4.0',
                              credit='GeoAraba · Arabako Foru Aldundia / Diputación Foral de Álava'))


def annotate(places):
    for row in editorial('callejero'):
        places[row['place']]['street']=row
    for record in places.values():
        for year in MAPS:
            if year in record['look']['es']:
                record['compareYear']=year
    for event in editorial('efemerides'):
        r=places[event['record']]
        r['eventKey']=event['key']
        r.setdefault('compareYear',event['year'])
    civic=places['centro-civico-zabalgana-juan-gris']
    civic['period']=dict(es='28 de septiembre de 2017 · puertas abiertas',eu='2017ko irailaren 28a · ate irekiak')
    correction=dict(es='El 28 de septiembre de 2017 empezaron cuatro jornadas de puertas abiertas. El servicio ordinario comenzó el 2 de octubre.',
                    eu='2017ko irailaren 28an hasi ziren ate irekien lau jardunaldiak. Ohiko zerbitzua urriaren 2an hasi zen.')
    for lang in LANG:
        civic['history'][lang].append(correction[lang])


def extend(out,events,records,manifest):
    from editorial_quality import minimum
    maps(out,manifest)
    extra=editorial('efemerides')
    if len(extra)!=20 or len(events)!=31:
        raise ValueError('Check the base calendar')
    days={e['day'][5:] for e in events}
    keys={e['key'] for e in events}
    years=json.loads((out/'atlas-02.html').read_text().split('const dates=',1)[1].split(';',1)[0])
    for event in extra:
        key=event['key']
        day=date.fromisoformat(event['day']).isoformat()
        r=records[event['record']]
        if (key in keys or not re.fullmatch('[a-z0-9-]+',key) or day[5:] in days or event['year'] not in years
            or urlsplit(event['url']).scheme!='https' or event['topic'] not in ('tiendas','vida','fiestas','ciudad')):
            raise ValueError('Review event '+key)
        for lang in LANG:
            if not event['title'][lang] or len(event['body'][lang].split())<minimum(65,lang):
                raise ValueError('Short event '+key+' '+lang)
        keys.add(key)
        days.add(day[5:])
        event.update(story=None,recordName=r['name'],release=EDITION)
        events.append(event)
        manifest.setdefault('calendar',[]).append(dict(id=key,edition=EDITION,day=day,url=event['url'],
            record=event['record'],words={l:len(event['body'][l].split()) for l in LANG}))
    path=out/'egunez-data.js'
    prefix=path.read_text().split('=',1)[0]
    path.write_text(prefix+'= '+json.dumps(events,ensure_ascii=False,indent=2)+';\n')
    print('Calendar:',len(events),'events on',len(days),'calendar days · GeoAraba: 52 maps')

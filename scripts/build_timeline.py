"""Derive dates from the released catalogue, leaving broad periods intact."""
import json
import re
from collections import Counter
from pathlib import Path
from html import escape as h
from build_records import ROUTES

TYPES = {
    'record': ('Fichas','Fitxak'), 'story': ('Historias','Istorioak'),
    'photo': ('Fotografías','Argazkiak'), 'event': ('Efemérides','Efemerideak'),
    'atlas': ('Atlas','Atlasa')
}
BANDS = [(1025,1499),(1500,1799),(1800,1899),(1900,1949),(1950,1999),(2000,2026)]


def timeline(out,lang,stories,album,events,manifest):
    def t(es,eu): return eu if lang=='eu' else es
    def read(name): return json.loads((out/name).read_text())
    def year(text):
        # Only the first explicit year in a catalogue label is a sorting key.
        m=re.search(r'(?<!\d)(1\d{3}|20\d\d)(?!\d)',text)
        return int(m[1]) if m else None

    atlas=read('city/history-layers.json')
    photos=read('city/photos.json')['photos']
    approved={p['path'] for p in manifest['photos']}
    links=set()
    rows=[]
    def add(kind,when,period,title,path):
        if when is not None and not 1025<=when<=2026:return
        if path in links or not period or not title:raise ValueError(path)
        links.add(path)
        if not path.startswith('/?') and not (out/(path.split('#')[0].split('?')[0][1:]+'.html')).exists():
            raise ValueError('Timeline destination '+path)
        rows.append((when or 9999,kind,period,title,path))

    city=(out/f'toponimia-{lang}.html').read_text().split('id="gasteiz">')[1].split('</section>')[0]
    if '1025' not in city:raise ValueError('Check first attestation')
    add('record',1025,'1025',t('Gastehiz en la Reja de Álava','Gastehiz Arabako Goldean'),f'/toponimia-{lang}#gasteiz')
    for phase in atlas['phases']:
        for r in phase['features']:
            label=r['period']
            if 'd. C.' in label['es'] or 'a. C.' in label['es']:continue
            add('record',year(label['es']),label[lang],r['name'][lang],ROUTES['records'][lang]+'/'+r['id'])
    for s in stories:
        label=s.get('period') or s['date']
        if 'd. C.' in label['es'] or 'a. C.' in label['es']:continue
        add('story',year(label['es']),label[lang],s['title'][lang],ROUTES['stories'][lang]+'/'+s['id'])
    for s in album:
        add('story',year(s['period']),s['period'],s['title'][lang],'/istorioak/'+s['id']+'-'+lang)
    for p in photos:
        if 'city/photos/'+p['id']+'.webp' not in approved:raise ValueError(p['id'])
        add('photo',min(p['years']) if p['years'] else year(p['date']['es']),
            p['date'][lang],p['title'][lang],f'/?lang={lang}#argazkia/'+p['id'])
    from memory_pages import PHOTO_STOPS
    from atlas_memory import editorial
    archive=editorial('archivo')
    for key in PHOTO_STOPS:
        photo=archive[key]
        add('photo',year(photo['date']),photo['date'],photo['caption'][lang],ROUTES['memory'][lang]+'#'+key)
    for e in events:
        add('event',int(e['day'][:4]),e['day'],e['title'][lang],ROUTES['events'][lang]+'/'+e['key'])
    for m in manifest['cartography']['files']:
        if m['path']=='city/'+m['year']+'.webp':
            add('atlas',int(m['year']),m['year'],t('Plano topográfico 1:5.000 · GeoAraba','Plano topografikoa 1:5.000 · GeoAraba') if m['year']=='1970' else t('Ortofoto de la ciudad','Hiriaren ortoargazkia'),
                f'/atlas-02?lang={lang}&right='+m['year']+'&layer=off&pins=0')
    rows.sort(key=lambda r:(r[0],r[1],r[2]))
    if rows[0][0]!=1025 or max(r[0] for r in rows if r[0]<9999)!=2026:raise ValueError('Range')
    counts=Counter(r[1] for r in rows)
    print('Timeline',lang,len(rows),counts)
    title=t('Línea de tiempo','Denbora-lerroa')
    intro=t('Recorre diez siglos de Vitoria-Gasteiz a través de su archivo.','Ezagutu Gasteizko hamar mende artxiboaren bidez.')
    body=['<div class="chron"><p class="era">1025 — 2026</p><h1>'+title+'</h1><p>'+intro+'</p>',
          f'<a class="atlas-btn" href="/atlas-02?lang={lang}&amp;evolution=origenes">'+t('Ver la evolución urbana','Ikusi hiriaren bilakaera')+' →</a>',
          '<p class="note">'+t('Se ordena por el primer año de la referencia. Las fechas aproximadas conservan su intervalo. Al final encontrarás los periodos sin año concreto.',
          'Erreferentziako lehen urtearen arabera ordenatuta. Gutxi gorabeherako datek beren tartea gordetzen dute. Amaieran urte zehatzik gabeko aldiak aurkituko dituzu.')+'</p>']
    bands=BANDS+[(9999,9999)]
    band_names=[str(a)+'–'+str(b) if b!=9999 else t('Sin año preciso','Urte zehatzik gabe') for a,b in bands]
    body.append('<div id="chronoTools" hidden><label>'+t('Contenido','Edukia')+'<select id="kind"><option value="">'+t('Todos','Guztiak')+'</option>')
    for k,name in TYPES.items():
        body.append(f'<option value="{k}">'+t(*name)+f' · {counts[k]}</option>')
    body.append('</select></label><label>'+t('Periodo','Aldia')+'<select id="band"><option value="">1025–2026 · '+t('Todos','Guztiak')+'</option>')
    for (a,b),name in zip(bands,band_names):
        body.append(f'<option value="{a}">{name}</option>')
    body.append('</select></label><button id="resetTime">'+t('Restablecer','Berrezarri')+'</button><output id="matches"></output></div>')
    for (a,b),name in zip(bands,band_names):
        body.append(f'<section data-band="{a}"><h2>{name}</h2><ol>')
        for y,k,period,label,url in rows:
            if a<=y<=b:
                body.append(f'<li data-kind="{k}"><a href="{h(url)}"><small>'+t(*TYPES[k])+' · '+h(period)+'</small>'+h(label)+'</a></li>')
        body.append('</ol></section>')
    here=Path(__file__).parent
    (out/'chronology.js').write_text((here/'chronology.js').read_text())
    if lang=='es':
        with (out/'records.css').open('a') as css: css.write('\n'+(here/'chronology.css').read_text())
    return title,intro,''.join(body)+'</div>'

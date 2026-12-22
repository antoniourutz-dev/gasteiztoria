"""One catalogue for both languages. Districts describe the present-day anchor only."""
import json
import re
import unicodedata
from reading import LANG, editorial, write

TOPICS={
    'oficios': ('Oficios y comercio','Lanbideak eta merkataritza'),
    'barrios': ('Memoria de los barrios','Auzoetako memoria'),
    'leyendas': ('Leyendas y tradiciones','Kondairak eta ohiturak'),
    'sucesos': ('Sucesos y memoria social','Gertakariak eta gizarte memoria'),
    'arte': ('Arquitectura y patrimonio','Arkitektura eta ondarea'),
    'ocio': ('Cultura, ocio y deporte','Kultura, aisia eta kirola'),
    'escuela': ('Escuelas y cuidados','Eskolak eta zaintza'),
    'campo': ('Agua, campo y naturaleza','Ura, landa eta natura'),
    'viaje': ('Caminos y transportes','Bideak eta garraioa')
}
GROUPS={
'arte':'hallazgos atxa-poblado-yacimiento correria juderia san-miguel bendana otxanda convento-santa-cruz iglesia-purificacion-lopidana palacio-alava-esquivel-herreria plaza-nueva crucero-otazu-1636 catedral-nueva santa-isabel-arriaga',
'oficios':'correria molino-hidraulico-arkaia alberca-vieja-diputacion nevera-olave fournier-primer-taller-plaza-nueva casa-taller-bonilla-1916 plaza-fueros fabrica-aranzabal fabrica-michelin',
'campo':'molino-hidraulico-arkaia casa-dehesa-olarizu-1727 alberca-vieja-diputacion salburua florida puente-viejo-abetxuko bolera-arkaia',
'barrios':'juderia plaza-nueva dato iglesia-san-cristobal-1935 zaramaga plaza-fueros san-vicente-arriaga playa-y-piscinas-gamarra iparralde-antiguo-matadero salburua plaza-memoria-2022',
'ocio':'florida teatro-principal estadio-mendizorrotza plaza-toros-resbaladero fronton-vitoriano-san-prudencio playa-y-piscinas-gamarra iparralde-antiguo-matadero bolera-arkaia escuela-musica-luis-aramburu',
'viaje':'dato puente-viejo-abetxuko estacion-vasco-navarro-olarizu-d-vi-ar-05 puente-ferroviario-portal-castilla',
'escuela':'escuela-artes-campillo hospital-cabello olabide-antigua-estibaliz-1967',
'sucesos':'antigua-prision-provincial-paz-postas plaza-memoria-2022'
}
SUBJECTS={k:[tag for tag,group in GROUPS.items() if c['places'][0] in group.split()]
          for c in editorial('conexiones') for k in c['places']}
SPECIAL={
    'oficios':'agua-a-domicilio vg-tendedero vg-escogedoras vg-alberca vg-almacen vg-adoberias vg-batan modistas-1917 naiperas azoka zapatari ochoa alonso retana',
    'sucesos':'castilla-bajo-el-agua dos-mensajeros vg-guerra-civil espetxea vg-virgen-blanca judimendi zaramaga forjas-alavesas-zaramaga puente-ferroviario-portal-castilla',
    'barrios':'errekaleor-mundo-mejor adurtza vg-calle-zaramaga casino abastos autobuses trenico',
    'leyendas':'armentia san-prudentzio zeledon vg-celedones',
    'escuela':'maistrak eskola',
    'ocio':'napoli luces-principal casino'
}


def tokens(text):
    text=unicodedata.normalize('NFKD',text.casefold())
    return re.findall('[a-z0-9]+',''.join(c for c in text if not unicodedata.combining(c)))


def polygons(out):
    areas=json.loads((out/'city/barrios.json').read_text())
    return [(dict(es=es,eu=eu),[[(float(x),float(y)) for x,y in re.findall(r'([\d.]+),([\d.]+)',ring)]
                               for ring in path.split('M') if ring]) for eu,es,path,*_ in areas]


def area_at(areas,point):
    if not point:
        return None
    x,y=[v*1000 for v in point]
    for label,rings in areas:
        inside=False
        for ring in rings:
            for (x1,y1),(x2,y2) in zip(ring,ring[1:]+ring[:1]):
                if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1:
                    inside=not inside
        if inside:
            return label
    return None


def classify(out,atlas):
    areas=polygons(out)
    for phase in atlas['phases']:
        for row in phase['features']:
            key=row['id']
            area=area_at(areas,row['anchor'])
            # Municipal district outlines leave gaps at boundary streets and rural settlements.
            locations={'virgen-blanca':'Casco Medieval','ataria':'Salburua','torreon-diputacion-6':'Casco Medieval',
                       'convento-san-francisco-restos':'Casco Medieval','muralla-diputacion-18-san-roque':'Casco Medieval',
                       'centro-civico-arana-aragon':'Arana','antigua-prision-provincial-paz-postas':'Ensanche',
                       'puente-ferroviario-portal-castilla':'Portal de Castilla','gasolinera-echevarria-castilla':'Portal de Castilla'}
            if not area:
                label=locations.get(key)
                if label:
                    area=next((x for x,_ in areas if x['es']==label),dict(es=label,eu='Gaztelako atea'))
                else:
                    for part in ('Arkaia','Otazu','Gamarra','Lopidana','Betoño','Aretxabaleta','Gardelegi','Lasarte','Berroztegieta',
                                 'Askartza','Arangiz','Gamiz','Elorriaga','Ihurre','Gobeo','Andetxa','Abetxuko','Mendiola','Astegieta','Zuhatzu','Olarizu'):
                        if part.lower().replace('ñ','n') in key.split('-'):
                            area=dict.fromkeys(LANG,part)
                            break
            row['area']=area or dict(es='Otros entornos',eu='Beste inguru batzuk')
            row['topics']=list(dict.fromkeys(SUBJECTS[key]+[t for t,keys in SPECIAL.items() if key in keys.split()]))
            if not row['topics']:
                raise ValueError('Missing topic '+key)


def catalogue(out,records,album,stories,groups):
    areas=polygons(out)
    photos={p['id']:p for p in json.loads((out/'city/photos.json').read_text())['photos']}
    phases=json.loads((out/'city/history-layers.json').read_text())['phases']
    era={r['id']:g['id'] for g in phases for r in g['features']}
    sections={r['id']:g['id'] for rows in groups.values() for g in rows for r in g['items']}
    rows=[]
    for kind,items in [('story',stories),('album',album),('record',records.values())]:
        for item in items:
            key=item['id']
            place=key if kind=='record' else item.get('place') or next((p for p in item.get('places',[]) if p in records),'')
            ref=records.get(place,{})
            area=ref.get('area')
            if not ref and item.get('photo'):
                area=area_at(areas,photos[item['photo']]['anchor'])
            if key=='errekaleor-mundo-mejor':
                area=dict.fromkeys(LANG,'Errekaleor')
            area=area or dict(es='Otros entornos',eu='Beste inguru batzuk')
            tags=[t for t,keys in SPECIAL.items() if key in keys.split()]
            section=sections.get(key)
            if section=='leyendas':
                tags.append('leyendas')
            if section=='auzo':
                tags.append('barrios')
            if section=='dendak':
                tags.append('oficios')
            if not tags:
                tags=ref.get('topics',[]) or ['barrios']
            period=item.get('period') or item.get('date') or ''
            if isinstance(period,str):
                period=dict.fromkeys(LANG,period)
            if key=='espetxea':
                period=dict.fromkeys(LANG,'1879–1881')
            heading=item.get('title',item['name'])
            paths=[p['path'] for p in item.get('gallery',[]) if 'rights' in p]
            image=item.get('cover') or ('city/photos/'+item['photo']+'.webp' if item.get('photo') else next(iter(paths),''))
            names=[*item['name'].values(),*item.get('aliases',[]),*period.values(),*(area or {}).values(),
                   *ref.get('chapter',{}).values(),*(word for t in tags for word in TOPICS[t])]
            # Index the original body in either language, without polluting hits with the shared essay.
            words=[]
            for l in LANG:
                if kind=='record':
                    words.extend([item['desc'][l],*item['history'][l][:-1]])
                else:
                    words.extend(item[field][l] for field in ('lead','body','end') if field in item)
                    words.extend(p[l] for p in item.get('sections',[]))
            for p in item.get('gallery',[]):
                if 'rights' in p:
                    words.extend([p['reference'],p['credit'],*p['caption'].values(),*p['date'].values()])
            keywords=' '.join(sorted(set(w for w in tokens(' '.join(words)) if len(w)>3)))
            label=' '.join(dict.fromkeys(tokens(' '.join(names))))
            if kind=='story':
                item['searchLabels']=label
            period_id=era.get(place,'')
            year=item.get('sortYear') if 'sortYear' in item else item.get('start')
            if not year and 'sortYear' not in item and not re.search(r'[ad]\. C\.',period['es']):
                stamp=re.search(r'\b(1\d{3}|20\d{2})\b',period['es'])
                if stamp:year=int(stamp[1])
            if not year and 'sortYear' not in item:
                century=re.search(r'(?i)\bsiglos? (X(?:IX|IV|V?I{0,3})|XXI?)\b',period['es'])
                centuries='X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split()
                if century and century[1].upper() in centuries:
                    year=950+100*centuries.index(century[1].upper())
            if year:
                period_id=next((k for limit,k in [(1181,'origenes'),(1700,'medieval'),(1850,'neoclasica'),(1950,'ensanche'),(1990,'industrial')] if year<limit),'reciente')
            if section=='leyendas' and not year:
                period_id='tradition'
            rows.append(dict(id=key,kind=kind,title=heading,period=period,area=area,topics=tags,
                             image=image,era=period_id,labels=label,body=keywords))
    for family,values in groups.items():
        write(out/(family+'-data.js'),values,'const '+family+'Data = ')
    labels={g['id']:g['name'] for g in phases}
    for key,es,eu in [('origenes','Antes de 1181','1181 baino lehen'),('medieval','1181–1699','1181–1699'),
                      ('neoclasica','1700–1849','1700–1849'),('ensanche','1850–1949','1850–1949'),
                      ('industrial','1950–1989','1950–1989'),('reciente','Desde 1990','1990etik aurrera')]:
        labels[key]=dict(es=es,eu=eu)
    labels['tradition']=dict(es='Tradición sin fecha',eu='Datarik gabeko tradizioa')
    write(out/'discover.json',dict(eras=labels,topics={k:dict(zip(LANG,v)) for k,v in TOPICS.items()},rows=rows))
    print('Discovery:',len(rows),'· topics:',len(TOPICS),'· archive images:',sum(bool(r['image']) for r in rows))


def shell(kind,lang):
    return f'<div id="discover" data-kind="{kind}" hidden></div><script defer src="/explore-catalogue.js"></script>'

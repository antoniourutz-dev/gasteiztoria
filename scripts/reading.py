"""Bilingual connections, archival plates and geolocated comparisons for both readers."""
from hashlib import sha256
from html import escape as h
import json
from pathlib import Path
from atlas_memory import LINKED_MAPS, annotate
import re

ROOT = Path(__file__).resolve().parents[1] / 'editorial'
LANG = ('es','eu')
LICENSE = {'CC BY-NC-SA 4.0':'https://creativecommons.org/licenses/by-nc-sa/4.0/',
           'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/'}
GEO = 'https://www.geo.euskadi.eus/geograficos/servicio-de-visualizacion-de-ortofotografias-de-la-comunidad-autonoma-del-pais-vasco/webgeo00-catalog/es/'


def write(path, data, prefix=''):
    content = json.dumps(data, ensure_ascii=False, separators=(',',':'))
    path.write_text(prefix+content+(';' if prefix else '')+'\n')


def editorial(name):
    return json.loads((ROOT/(name+'.json')).read_text())


def photograph(asset, photo=None):
    if asset['license'] not in LICENSE:
        raise ValueError('Uncleared image '+asset['path'])
    plate = {key:asset[key] for key in ('path','source','credit','reference','license')}
    plate['rights'] = LICENSE[asset['license']]
    if photo:
        plate.update(id=photo['id'],caption=photo['caption'],date=photo['date'])
    else:
        plate.update(caption=asset['caption'],date=dict.fromkeys(LANG,asset['date']))
    return plate


def ortho(out,row,year):
    u,v = (5*n for n in row['anchor'])
    path = f'city/detail/{year}/{int(u)}-{int(v)}.webp'
    if year in ('1998','1970') or not (out/path).is_file():
        raise ValueError(path)
    owner = 'Arabako Foru Aldundia / Diputación Foral de Álava' if year in ('1932','1968') else 'Eusko Jaurlaritza / Gobierno Vasco'
    return dict(path=path,source=GEO,credit=owner,reference='geoEuskadi',date=dict.fromkeys(LANG,year),
                xy=[round((n-int(n))*100,2) for n in (u,v)],place=row['id'],
                caption=dict(es='Vista aérea · '+row['name']['es']+' · posición orientativa',
                             eu='Aireko ikuspegia · '+row['name']['eu']+' · gutxi gorabeherako kokapena'))


def plates(out,row,catalog,additional,links):
    ids = list(links.get(row['id'],[]))
    if row['id']=='ultramarinos-ochoa-correria-1955':
        ids.append('tienda-34816')
    if row['id']=='casa-corcuera':
        ids.append('correria-14')
    photos = [catalog[k] for k in dict.fromkeys(ids)]
    if row['id'] in additional:
        photos.append(photograph(additional[row['id']]))
    # Only flyovers named in the observation, never infer an archival facade from a map.
    clue = row['look']['es'].replace('–','-')
    years = list(dict.fromkeys(re.findall(r'\b(?:1932|1956-57|1958|1968|1977-78|1984-85|1989|1991|1995|2001|2002|2004|2005|2006|2007|2008|2025)\b',clue)))
    if 'aérea anterior a 2003' in clue:
        years = ['2002','2025']
    if 'aérea anterior a 1997' in clue:
        years = ['1995','2025']
    if 'posterior a 2002' in clue:
        years = ['1995','2025']
    air = []
    if not photos or len(years)>1:
        if len(years)<2 and '2025' not in years:
            years.append('2025')
        air = [ortho(out,row,y) for y in years[:2]]
    return photos+air


def visual_refs(row,sources):
    refs=[]
    for year,url in LINKED_MAPS.items():
        if year in row['look']['es']:
            refs.append(dict(url=url,title=dict(es='GeoAraba · '+year,eu='GeoAraba · '+year)))
    # These are original published scans or archive viewers, not locally licensed plates.
    original={'puente-iturzabaleta-ihurre':'source','pabellon-mendizorrotza-1969':'source2',
              'supermercados-vitoria-olaguibel-1959':'source','campo-futbol-arriaga-lakua-1999-2000':'source',
              'alhondiga-municipal-1904':'source2','central-lechera-celasa-deba':'source2'}
    key=original.get(row['id'])
    if key and row.get(key):
        url,label=sources[row[key]]
        refs.append(dict(url=url,title=label))
    return refs


def originals(row,lang):
    label='Ver en el archivo de origen' if lang=='es' else 'Ikusi jatorrizko artxiboan'
    return ''.join(f'<p class="note"><a href="{h(link["url"])}">{label} · {h(link["title"][lang])} ↗</a></p>'
                   for link in row.get('visualRefs',[]))


def connect(out, atlas, photos, assets, guides):
    places={r['id']:r for g in atlas['phases'] for r in g['features']}
    annotate(places)
    chapters = editorial('conexiones')
    added = editorial('archivo')
    catalog={}
    for pic in photos['photos']:
        path='city/photos/'+pic['id']+'.webp'
        meta=assets[path]
        if meta['source']!='https://photo.araba.eus/s/photoaraba/item/'+str(pic['archive']):
            raise ValueError(path)
        catalog[pic['id']]=photograph(meta,pic)
    for meta in [*assets.values(),*added.values()]:
        if sha256((out/meta['path']).read_bytes()).hexdigest()!=meta['sha256']:
            raise ValueError('Unexpected photo '+meta['path'])
    for slug,item in added.items():
        if not re.fullmatch(r'archivo/\d+.jpg',item['path']) or item['source']!='https://photo.araba.eus/s/photoaraba/item/'+Path(item['path']).stem:
            raise ValueError(slug)
    chapters_by_id = {key:g for g in chapters for key in g['places']}
    if set(chapters_by_id)!=set(places) or sum(len(c['places']) for c in chapters)!=len(places):
        raise ValueError('Assign each published place to one reading')
    for slug,row in places.items():
        group=chapters_by_id[slug]
        members=group['places']
        i=members.index(slug)
        row['also']=[dict(id=k,name=places[k]['name']) for k in (members[i+1:]+members[:i])]
        row['chapter']=group['title']
        row['gallery']=plates(out,row,catalog,added,photos['featurePhotos'])
        row['visualRefs']=visual_refs(row,atlas['sources'])
        # Include the existing full three monument narratives in the atlas as well.
        narrative=guides.get(slug,{}).get('narrative')
        row['history']={l:[*row['history'][l],*(narrative['story']['text'][l] if narrative else []),
                           group['text'][l]] for l in LANG}
    from discovery import classify
    classify(out,atlas)
    write(out/'city/history-layers.json',atlas)
    print('Reading groups:',len(chapters),'· Archival supplements:',len(added))


def story_notes(out, groups, records):
    # These alternative street entries are linked to a photographed location.
    places={'ochoa':'ultramarinos-ochoa-correria-1955','alonso':'coloniales-ulibarri-francia-1953',
            'retana':'coloniales-ulibarri-francia-1953','napoli':'san-prudencio-calle-ensanche',
            'merkatua':'antigua-prision-provincial-paz-postas','casino':'plaza-general-loma',
            'vg-tendedero':'lavadero-cercas-bajas-samaniego','vg-alberca':'alberca-vieja-diputacion',
            'vg-almacen':'alhondiga-municipal-1904','vg-escogedoras':'fabrica-fournier-san-cristobal-1948',
            'vg-batan':'molino-hidraulico-arkaia','vg-virgen-blanca':'plaza-nueva',
            'vg-bastiturri':'fabrica-ajuria','angel-santa-isabel':'santa-isabel-arriaga'}
    street=editorial('calle')
    archive=json.loads((out/'city/photos.json').read_text())
    by_id={p['id']:p for p in archive['photos']}
    manifest=json.loads((out/'origen-publicacion.json').read_text())
    approved={p['path']:p for p in manifest['photos']}
    for family,sections in groups.items():
        for group in sections:
            for s in group['items']:
                key=s['id']
                record=records.get(s['place'])
                related=records.get(places.get(key),record)
                if related:
                    s['further']={'id':related['id'],'name':related['name']}
                    s['aliases']=list(dict.fromkeys([*s.get('aliases',[]),*related['chapter'].values()]))
                if key in street:
                    s['reading']=street[key]
                elif related and family=='ehun' and key not in ('agua-a-domicilio','dos-mensajeros','castilla-bajo-el-agua','fantasma-villasuso'):
                    s['reading']={'title':related['chapter'],'text':{l:related['history'][l][-1] for l in LANG}}
                if record:
                    gallery=record['gallery']
                    s['visualRefs']=record['visualRefs']
                    for year,url in LINKED_MAPS.items():
                        if year in s['look']['es'] and not any(r['url']==url for r in s['visualRefs']):
                            s['visualRefs']=[*s['visualRefs'],dict(url=url,title=dict.fromkeys(LANG,'GeoAraba · '+year))]
                    s['gallery']=[p for p in gallery if p['path']!=s.get('aerial') and p.get('id','')!=s.get('photo')]
                    if s.get('aerial'):
                        s['view']=ortho(out,record,'2025')
                        if s['aerial']!=s['view']['path']:
                            s['view'].update(path=s['aerial'],xy=s['xy'])
                if key=='merkatua':
                    s['gallery']=[p for p in related['gallery'] if not p.get('xy') and p.get('id')!=s.get('photo')]
                if key=='casino':
                    pid='casino-artista-derribo-1968'
                    s['gallery']=[photograph(approved['city/photos/'+pid+'.webp'],by_id[pid])]


def figure(plate, lang, lazy=True):
    path='/'+plate['path']
    caption=h(plate['caption'][lang])
    target=path
    if plate.get('id'):
        target=f'/?lang={lang}#argazkia/{plate["id"]}'
    style=''
    if plate.get('xy'):
        target=f'/atlas-02?lang={lang}&amp;place={plate["place"]}&amp;left={plate["date"][lang]}&amp;right=2025'
        x,y=plate['xy']
        style=f' class="air-plate" style="--x:{x}%;--y:{y}%"'
    rights=f' · <a href="{plate["rights"]}">{plate["license"]}</a>' if 'rights' in plate else ''
    credit=plate['credit'].replace('autor no indicado','egilea zehaztu gabe') if lang=='eu' else plate['credit']
    label=('Photo Araba · ' if rights else '')+plate['reference']
    date=h(plate['date'][lang])
    loading=' loading="lazy"' if lazy else ''
    return (f'<figure class="reading-plate"><a href="{target}"{style}><img{loading} src="{path}" alt="{caption}"></a>'
            f'<figcaption><strong>{date}</strong> {caption} · {h(credit)} · '
            f'<a href="{h(plate["source"])}">{h(label)}</a>{rights}</figcaption></figure>')


def crosslinks(row, lang, base):
    if 'also' not in row:
        return ''
    links=''.join(f'<li><a href="{base}/{item["id"]}">{h(item["name"][lang])}</a></li>' for item in row['also'])
    label='Lugares y fuentes de este recorrido' if lang=='es' else 'Ibilbideko lekuak eta iturriak'
    return f'<section class="chapter"><h2>{h(row["chapter"][lang])}</h2><p>{h(row["history"][lang][-1])}</p><details><summary>{label} ({len(row["also"])})</summary><ul>{links}</ul></details></section>'

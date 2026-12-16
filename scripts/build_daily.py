"""Assemble the daily challenge from the verified public edition only."""
import hashlib
import json
import shutil
from pathlib import Path

from build_records import ROUTES

# Explicit photo/record pairs. Keep this order stable for the archive.
PAIRS = """
plaza-santa-maria santa-maria
playa-y-piscinas-gamarra gamarra-1964
otxanda otxanda-museo-1986-05313
escuela-artes-actual artes-oficios-primera-piedra-1919
florida florida-quiosco-1909
puente-historico-gobeo gobeo-puente-san-pedro-1940-60
plaza-nueva plaza-nueva
fabrica-fournier-san-cristobal-1948 fabrica-fournier-san-cristobal-286785
montehermoso centro-114973-0
crucero-otazu-1636 otazu-crucero-1940-60
dato dato-1911
capilla-prado-sagrada-familia prado-capilla-arboles-1940-60
estadio-mendizorrotza mendizorrotza-grada-1950-59
provincia provincia-1925
iglesia-purificacion-lopidana lopidana-iglesia-exterior-1940-60
fronton-vitoriano-san-prudencio fronton-vitoriano-cubierta-1961
portalon portalon-1955
fuente-parque-el-mineral el-mineral-fuente-1970
virgen-blanca virgen-blanca
corazonistas-fray-francisco-1912 corazonistas-fray-francisco-58519
casa-dehesa-olarizu-1727 olarizu-dehesa-nieve-58081
santa-barbara mercado-santa-barbara-1973
basilica-san-prudencio-san-andres-armentia armentia-basilica-portada-59892
plaza-general-loma general-loma-1974-99462
judimendi-parque-memoria judimendi-monolito-1959
centro-social-adurtza-1960 centro-social-adurtza-obras-99578
augustin-zulueta augustin-bellas-artes-1951-25385
abetxuko abetxuko-panorama
san-ignacio-adurtza-1961 san-ignacio-adurtza-99543
torre-anda centro-67193-0
palacio-casa-del-santo-armentia-1806 armentia-casa-santo-58085
estacion-autobuses-calle-francia verastegui-estacion-nieve-1960
iglesia-asuncion-lasarte lasarte-portada-tardia-49302
antigua-prision-provincial-paz-postas calle-mercado-carcel-1909
hospital-santiago-olaguibel capilla-hospital-santiago-99490
zapateria tienda-34815
""".strip().splitlines()


def publish(out):
    def read(path):
        return json.loads((out/path).read_text())

    def check_page(group, slug):
        for base in ROUTES[group].values():
            if not (out/base.strip('/')/(slug+'.html')).is_file():
                raise ValueError((base, slug))

    catalogue = read('city/photos.json')
    photos = {p['id']: p for p in catalogue['photos']}
    approved = {p['path']: p for p in read('origen-publicacion.json')['photos']}
    records = {r['id']: r for phase in read('city/history-layers.json')['phases']
               for r in phase['features']}
    deck = []
    for pair in PAIRS:
        place, photo = pair.split()
        record, picture = records[place], photos[photo]
        path = 'city/photos/'+photo+'.webp'
        proof = approved[path]
        if (photo not in catalogue['featurePhotos'][place]
                or proof['license'] != 'CC BY-NC-SA 4.0'
                or proof['source'] != 'https://photo.araba.eus/s/photoaraba/item/'+str(picture['archive'])
                or hashlib.sha256((out/path).read_bytes()).hexdigest() != proof['sha256']
                or not proof['credit'] or not proof['reference']):
            raise ValueError(pair)
        check_page('records', place)
        card = dict(id=place, **{k: proof[k] for k in ('path','credit','reference','license','source')})
        for lang in ('es','eu'):
            text = dict(place=record['name'][lang], history=record['history'][lang][0],
                        title=picture['title'][lang], date=picture['date'][lang])
            if not all(value.strip() for value in text.values()):
                raise ValueError((pair,lang))
            card[lang] = text
        deck.append(card)
    for values in ([c['path'] for c in deck], [c['id'] for c in deck],
                   [c['es']['place'] for c in deck], [c['eu']['place'] for c in deck]):
        if len(set(values)) != len(deck):
            raise ValueError('Duplicate challenge')
    events = json.JSONDecoder().raw_decode((out/'egunez-data.js').read_text().split('=',1)[1].lstrip())[0]
    for event in events:
        check_page('events',event['key'])

    index = out/'index.html'
    html = index.read_text()
    for marker, addition in (
        ('</head>', '<link rel="stylesheet" href="/daily.css"><script defer src="/daily.js"></script>'),
        ('<section class="wrap invitation"', '<section id="erronka" class="wrap" aria-labelledby="challengeTitle" tabindex="-1" hidden></section>\n    '),
    ):
        if html.count(marker) != 1:
            raise ValueError(marker)
        html = html.replace(marker,addition+marker)
    index.write_text(html)
    source = Path(__file__).parent
    shutil.copyfile(source/'daily.css',out/'daily.css')
    payload = dict(deck=deck, events=ROUTES['events'], records=ROUTES['records'])
    js = (source/'daily.js').read_text()
    (out/'daily.js').write_text(js.replace('/*PUBLIC_EDITION*/',json.dumps(payload,ensure_ascii=False)))
    print('Daily edition:',len(events),'events,',len(deck),'challenges')


if __name__ == '__main__':
    publish(Path('site-output'))

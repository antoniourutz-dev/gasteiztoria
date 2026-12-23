"""Two bilingual editorial itineraries. Static navigation also works without JavaScript."""
from html import escape as h
import json
from atlas_memory import editorial
from build_records import ROUTES, frame
from reading import figure, photograph


PHOTO_STOPS = {
    'fabrica-michelin': ('1970','2025','¿Por qué sigue en obras una fábrica que ya produce?',
        'Zergatik ari dira lanean hasitako fabrika batean eraikitzen?',
        'La planta fabricó su primera cubierta en enero de 1966. Schommer fotografió nuevos pabellones en septiembre de 1970. El plano de 1970 se dibujó a partir de un vuelo de 1968. Permite situar el complejo, pero no confirmar qué naves de la foto aparecen en el dibujo.',
        '1966ko urtarrilean egin zuten lehen pneumatikoa. 1970eko irailean pabiloi berriak fotografiatu zituen Schommerrek. 1970eko planoa 1968ko hegaldian oinarrituta marraztu zuten. Lantegia kokatzeko balio du, baina ezin dugu ziurtatu argazkiko zein pabiloi ageri diren planoan.'),
    'azucarera-alavesa': ('1970','2025','Las vías junto a la Azucarera','Azukre fabrikaren ondoko trenbideak',
        'Sigue las vías en la foto y busca las naves de Ali en el plano. El ferrocarril ayuda a entender dónde se instaló una fábrica que transformaba remolacha. De aquel conjunto se conservan una nave y la chimenea. El archivo propone marzo de 1969 como fecha dudosa.',
        'Jarraitu trenbideei argazkian eta bilatu Ehari inguruko pabiloiak planoan. Trenak laguntzen digu ulertzen zergatik kokatu zuten erremolatxa eraldatzeko fabrika hemen. Pabiloi bat eta tximinia geratzen dira. Artxiboaren arabera, baliteke argazkia 1969ko martxokoa izatea.'),
    'estacion-autobuses-calle-francia': ('1958','2025','La estación que dejó sitio a Artium','Artium museoari lekua utzi zion geltokia',
        'Mira la luz que entra por la cubierta. Bajo ella esperaban los viajeros de la calle Francia. La estación se trasladó a Los Herrán en 1993 y en el antiguo solar abrió Artium en 2002. La siguiente parada de los autobuses fue Euskaltzaindia, en 2015.',
        'Begiratu estalkitik sartzen den argiari. Haren azpian itxaroten zuten Frantzia kaleko bidaiariek. Geltokia Herrandarren kalera aldatu zuten 1993an. Orube zaharrean Artium ireki zuten 2002an. Autobusen hurrengo geltokia Euskaltzaindia plaza izan zen, 2015ean.'),
    'ultramarinos-ochoa-correria-1955': ('1956-57','2025','El chocolate sale a la calle','Txokolatea kalera atera zen',
        'Lee los envoltorios, los precios y el cartel del escaparate de Ochoa. La esquina de Correría con el cantón de la Soledad era también un lugar para anunciar una marca. La fecha es la de la fotografía.',
        'Erreparatu Ochoa dendako erakusleihoko bilgarriei, prezioei eta kartelari. Hedegile kalearen eta Bakardade kantoiaren arteko izkina marka bat iragartzeko lekua ere bazen. Data argazkiarena da.'),
    'zaramaga': ('1958','1977-78','La entrega de viviendas en Zaramaga','Etxebizitzen banaketa Zaramagan',
        'La fotografía conserva un gesto de la entrega de viviendas de 1961. Ahora busca en el plano las calles que rodean los bloques. Entre los vuelos de 1958 y 1977–78 se puede seguir el crecimiento de un barrio más allá de aquel acto.',
        '1961ean etxebizitzak banatzeko ekitaldiko une bat jaso zuen argazkilariak. Bilatu orain etxebizitza blokeen inguruko kaleak planoan. 1958ko eta 1977–78ko hegaldien artean auzoak izan zuen hazkundea ikus daiteke.')
}
MUSEOTIK='https://museotik.euskadi.eus/autoria-ajuria-s-a-/titulo-trilladora-ajuria/objeto-trilladora/museotik-ca-379473/webmus00-contenedor/es/'


def publish(out,records,put,social):
    from build_collections import a, page
    streets=editorial('callejero')
    archive=editorial('archivo')
    if len({s['place'] for s in streets})!=len(streets):
        raise ValueError('Repeated street')
    script=out/'atlas-search.js'
    data=[{k:v for k,v in s.items() if k not in ('source','text')} for s in streets]
    script.write_text('globalThis.historicalStreets='+json.dumps(data,ensure_ascii=False)+';\n'+script.read_text())
    for lang in ('es','eu'):
        n=int(lang=='eu')
        def t(es,eu):return (es,eu)[n]
        def atlas(key,year,right=None):
            url=f'/atlas-02?lang={lang}&place={key}&right={right or year}'
            if right:url+=f'&left={year}&compare=1'
            return a(url,t('Atlas','Atlasa')+' · '+year+(' / '+right if right else ''))
        def record(key):
            return a(page('records',lang,key),t('Ficha','Fitxa')+' →')
        def save(kind,title,intro,body):
            path=page(kind,lang)
            main=f'<article class="city-memory"><h1>{h(title)}</h1><p>{h(intro)}</p>{body}</article>'
            html=frame(lang,'',title,intro,main,family=kind)
            html=html.replace('</head>','<link rel="stylesheet" href="/city-memory.css"><script defer src="/city-memory.js"></script></head>')
            put(path,social(html,lang,path,title,intro,'CollectionPage'))
        search=t('Buscar por nombre antiguo o actual','Bilatu lehengo edo gaurko izenaren arabera')
        body=f'<div id="streetFilter" hidden><label>{search}<input type="search" id="streetTerm" placeholder="Los Arcos, Dato, Konstituzio…"></label><output id="streetCount" aria-live="polite"></output></div>'
        for s in streets:
            key=s['place']
            if records[key]['street']!=s:raise ValueError(key)
            text=' '.join([*s['label'].values(),*s.get('aliases',[]),*records[key]['name'].values(),*s['period'].values()])
            links=[atlas(key,s['year']),record(key),a(s['source'],t('Fuente','Iturria')+' ↗')]
            body+=f'<section id="{key}" data-street="{h(text)}"><span>{h(s["period"][lang])}</span><h2>{h(s["label"][lang])}</h2><p>{h(s["text"][lang])}</p><div>{"".join(links)}</div></section>'
        save('streets',t('Callejero histórico','Kale-izendegi historikoa'),
             t('Una dirección puede llevar a lugares distintos según la época. Compara los nombres, abre el mapa y consulta el documento. El año del mapa sirve de referencia para localizar el lugar.',
               'Helbide berak leku desberdinetara eraman gaitzake garaiaren arabera. Alderatu izenak, ireki mapa eta kontsultatu agiria. Maparen urtea lekua kokatzeko erreferentzia da.'),body)
        body=''
        topics=[t('Industria','Industria'),t('Industria','Industria'),t('Transporte','Garraioa'),t('Comercio','Merkataritza'),t('Barrios','Auzoak')]
        for topic,(key,(left,right,es,eu,desc,azal)) in zip(topics,PHOTO_STOPS.items()):
            photo=photograph(archive[key])
            links=[atlas(key,left,right),record(key)]
            event=records[key].get('eventKey') or ('artium-2002' if key.startswith('estacion-') else None)
            if event:links.append(a(page('events',lang,event),t('Efeméride','Efemeridea')))
            body+=f'<section id="{key}"><span>{topic} · {photo["date"][lang]}</span><h2>{t(es,eu)}</h2>{figure(photo,lang,lazy=bool(body))}<p>{t(desc,azal)}</p><div>{"".join(links)}</div></section>'
        links=[a(page('events',lang,'ajuria'),t('Anuncio de Ajuria','Ajuriaren iragarkia')),a(page('events',lang,'aranza'),t('Anuncio de Aranzábal','Aranzábalen iragarkia')),a(MUSEOTIK,'Museotik · 0737 ↗')]
        for key in ('fabrica-ajuria','fabrica-aranzabal'):
            links.append(a(f'/atlas-02?lang={lang}&place={key}&right=1970',records[key]['name'][lang]+' · 1970'))
        body+='<section id="arados"><span>24.12.1906</span><h2>'+t('Dos arados en un periódico','Bi golde egunkari batean')+'</h2><p>'+t(
            'Ajuria Hermanos anunciaba sus arados desde Araia. En el mismo periódico se anunciaba Segundo de Aranzábal. Compara sus anuncios con otra máquina agrícola, la trilladora de Ajuria de 1920. El inventario identifica la pieza. El plano sitúa las fábricas de Vitoria sin atribuirles la fabricación de esa máquina.',
            'Ajuria Hermanosek Araiatik iragartzen zituen goldeak. Egunkari berean Segundo de Aranzábalen iragarkia ere bazegoen. Alderatu iragarkiak beste nekazaritza makina batekin, Ajuriaren 1920ko gari-jotzeko makinarekin. Inbentarioak pieza identifikatzen du. Planoak Gasteizko fabrikak kokatzen ditu, makina hori non egin zuten baieztatu gabe.')+'</p><div>'+''.join(links)+'</div></section>'
        save('memory',t('Memoria fotográfica','Argazki-memoria'),t('Cinco fotografías de Alberto Schommer Koch para recorrer la ciudad entre 1950 y 1970. Abre cada imagen para verla en detalle.','Alberto Schommer Kochen bost argazki, 1950etik 1970era bitarteko hiria ezagutzeko. Ireki irudiak xehetasunak ikusteko.'),body)
    return [ROUTES['streets'],ROUTES['memory']]

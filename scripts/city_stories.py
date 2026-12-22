"""Short bilingual pieces linked to public records and published illustrations."""
import json


def pair(es, eu):
    return {'es': es, 'eu': eu}


PIECES = [
    dict(group='leyendas', id='angel-santa-isabel', place='santa-isabel-arriaga',
         sortYear=None, period=pair('Tradición sin fecha', 'Datarik gabeko tradizioa'),
         aliases=['leyenda', 'kondaira', 'panteón', 'Zulueta'],
         title=pair('El ángel de Santa Isabel y sus siete días', 'Santa Isabelgo aingerua eta zazpi egunak'),
         citation='Vitoria-Gasteiz · Ciudad de misterio · Santa Isabel',
         lead=pair('Tradición · Al pasar junto al panteón de Julián Zulueta, ¿mirarías hacia arriba? Según se cuenta en Vitoria, el ángel de piedra puede alzar el brazo. A quien señale le queda una semana de vida.',
                   'Kondaira · Julián Zuluetaren panteoiaren ondotik pasatzean, gora begiratuko zenuke? Gasteizen kontatzen dutenez, harrizko aingeruak besoa jaso dezake. Seinalatzen duenari astebete geratzen zaio bizitzeko.'),
         body=pair('Hecho documentado · El cementerio se construyó a comienzos del siglo XIX. La guía municipal recoge la historia del ángel como leyenda. En otros monumentos somos nosotros quienes miramos la escultura. Aquí, mientras caminamos entre las tumbas, la historia nos hace imaginar que es la figura la que nos escoge a nosotros.',
                   'Dokumentatutako datua · XIX. mendearen hasieran eraiki zuten hilerria. Udalaren gidak kondaira gisa jaso du aingeruaren istorioa. Beste monumentuetan geuk begiratzen diogu eskulturari. Hemen, hilobi artean goazela, irudiak gu aukeratu gaituela irudikatzen dugu.'),
         end=pair('Queda abierta una pregunta para el archivo oral de la ciudad. ¿Quién te la contó por primera vez y cuántos días daba tu versión?',
                  'Hiriko ahozko memoriarako galdera bat geratzen da. Nork kontatu zizun lehen aldiz eta zenbat egun aipatzen zituen zure bertsioak?'),
         look=pair('La marca del mapa sitúa el acceso al cementerio por el Portal de Arriaga. La ubicación exacta del panteón queda fuera de esta vista.',
                   'Mapako markak Arriagako Atea kaleko sarrera adierazten du. Panteoiaren kokapen zehatza ez da ikuspegi honetan ageri.'),
         links=['https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u4c098b63_17550282d08__7f68']),
    dict(group='lana', id='modistas-1917', place='foto/dato-1911', photo='dato-1911',
         name=pair('Trabajo y vida cotidiana', 'Lana eta eguneroko bizitza'), sortYear=1917, period=pair('1917', '1917'),
         aliases=['huelga', 'modistas', 'costureras', 'greba', 'jostunak'],
         title=pair('La huelga de las modistas de 1917', 'Jostunen greba 1917an'),
         lead=pair('De siete a doce y media. De dos a ocho. Para muchas modistas de Vitoria, coser un vestido significaba pasar once horas y media al día en el taller. En 1917 decidieron parar.',
                   'Zazpietatik hamabi eta erdietara. Ordu bietatik zortzietara. Gasteizko jostun askok egunean hamaika ordu eta erdi ematen zituzten lantegian, soinekoak josten. 1917an lana uztea erabaki zuten.'),
         body=pair('En los figurines llegaban las novedades de París y Londres. En las mesas de costura se discutía algo más cercano. ¿A qué hora se podía volver a casa? Las trabajadoras pedían descanso en los festivos y que cada hora extra valiera por dos. El desacuerdo con las patronas llegó a concentrarse en media hora de jornada.',
                   'Modako marrazkien bidez iristen ziren Paris eta Londresko berrikuntzak. Josteko mahaietan bestelako kezka zuten. Zer ordutan itzul zitezkeen etxera? Jaiegunetan atseden hartzea eta aparteko orduak bikoitz ordaintzea eskatu zuten. Jostunen eta ugazabandreen arteko eztabaida ordu erdiko aldean zetzan azkenean.'),
         end=pair('La Junta Local de Reformas Sociales fijó nueve horas en invierno y nueve y media en verano. Las horas extra se pagarían al doble, con un máximo de dos al día durante setenta días al año. La resolución también prohibía las represalias contra las huelguistas.',
                  'Gizarte Erreformen Tokiko Batzordeak bederatzi orduko lanaldia ezarri zuen neguan eta bederatzi ordu eta erdikoa udan. Aparteko orduak bikoitz ordainduko ziren, egunean bi gehienez, urteko hirurogeita hamar egunetan. Grebalarien aurkako errepresaliak ere debekatu zituen.'),
         look=pair('La fotografía muestra la calle Dato en 1911, seis años antes de la huelga. La revista municipal da dos fechas de inicio, el 14 de junio en la entradilla y el 14 de julio en el cuerpo del artículo. Por eso la cronología recoge solo el año.',
                   'Argazkian Dato kalea ageri da 1911n, greba baino sei urte lehenago. Udal aldizkariak bi hasiera data ematen ditu, ekainaren 14a sarreran eta uztailaren 14a testuan. Horregatik urtea bakarrik ageri da kronologian.'),
         links=['https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/67/4067.pdf#page=38']),
    dict(group='archivo', id='luces-principal', place='teatro-principal', sortYear=2018,
         period=pair('24 de marzo de 2018','2018ko martxoaren 24a'),
         aliases=['centenario','bombillas','incendio','mendeurrena','sutea'],
         title=pair('Cien bombillas para el Principal', 'Ehun bonbilla Principal antzokirako'),
         lead=pair('El 24 de marzo de 2018 se encendieron cien bombillas en la fachada del Principal. Cada una representaba un año de vida del teatro. Quien hubiera contado desde el primer Principal habría necesitado unas cuantas más.',
                   '2018ko martxoaren 24an ehun bonbilla piztu zituzten Principal antzokiaren fatxadan. Argi bakoitzak antzokiaren urte bat adierazten zuen. Lehenengo Principal antzokitik hasita zenbatuz gero, gehiago beharko zituzten.'),
         body=pair('El antiguo teatro había abierto en 1822, en otro solar. Se perdió en un incendio en 1914. Para levantar el que conocemos hoy, cientos de vecinos compraron acciones de cien pesetas. La noche del 18 de diciembre de 1918, la compañía Granieri-Marchetti estrenó el edificio con La corte de Napoleón.',
                   'Antzinako antzokia 1822an ireki zuten, beste orube batean. Sute batek suntsitu zuen 1914an. Gaur ezagutzen duguna eraikitzeko, ehunka herritarrek ehun pezetako akzioak erosi zituzten. 1918ko abenduaren 18ko gauean, Granieri-Marchetti konpainiak La corte de Napoleón lana antzeztu zuen inaugurazioan.'),
         end=pair('En el cartel de aquella primera noche había que buscar el Teatro Nuevo. El nombre del edificio desaparecido volvió en diciembre de 1951. Las cien luces de la fachada contaban la edad de la sala. El nombre guardaba la memoria de las dos.',
                  'Lehen gau hartako kartelean Teatro Nuevo izena bilatu behar zen. Desagertutako eraikinaren izena 1951ko abenduan itzuli zen. Fatxadako ehun argiek aretoaren adina erakusten zuten. Izenak, berriz, bien oroimena gorde zuen.'),
         look=pair('En la hemeroteca puedes abrir el ejemplar de La Libertad del día del estreno. Busca el nombre del teatro que se anunciaba al público de 1918.',
                   'Hemerotekan estreinaldi eguneko La Libertad egunkaria ireki dezakezu. Bilatu 1918ko ikusleei iragarri zieten antzokiaren izena.'),
         links=['https://blogs.vitoria-gasteiz.org/medios/2018/03/24/el-teatro-principal-se-ilumina-con-una-bombilla-por-cada-ano-cumplido/',
                'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=b864f49_1468923428a__7f96'])
]


def extend(out, groups, records, approved):
    pictures = {p['id']: p for p in json.loads((out/'city/photos.json').read_text())['photos']}
    topics = {g['id']: g['items'] for g in groups}
    additions = []
    for source in PIECES:
        story = source.copy()
        dest = topics[story.pop('group')]
        if 'photo' in story:
            photo = pictures[story['photo']]
            proof = approved['city/photos/'+photo['id']+'.webp']
            if proof['license'] != 'CC BY-NC-SA 4.0':
                raise ValueError(photo['id'])
            story.update(credit=photo['author'], original=proof['source'], alt=photo['caption'], date=photo['date'])
        else:
            record = records[story['place']]
            x, y = [v*5 for v in record['anchor']]
            tile = f'city/detail/2025/{int(x)}-{int(y)}.webp'
            if not (out/tile).is_file():
                raise ValueError(tile)
            story.update(name=record['name'], aerial=tile, xy=[round((v-int(v))*100,2) for v in (x,y)],
                         date=pair('Entorno en 2025','Ingurua 2025ean'), credit='geoEuskadi · Eusko Jaurlaritza / Gobierno Vasco',
                         alt=pair('Vista aérea del entorno actual','Gaur egungo inguruaren aireko irudia'),
                         original='https://www.geo.euskadi.eus/')
        if any(s['id']==story['id'] for s in dest):
            raise ValueError('Repeated story '+story['id'])
        dest.insert(0, story)
        additions.append(story)
    (out/'ehun-data.js').write_text('const ehunData = '+json.dumps(groups, ensure_ascii=False,separators=(',',':'))+';\n')
    return additions

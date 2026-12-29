// Coordenadas locales del modelo, en metros. X crece hacia el este, Z hacia el sur.
// Los trazos sintetizan direcciones y frentes. No son un inventario de batallones.
import {LUGARES,TERRENO} from './nombres.mjs'

export function geografia(mapa,eu=false){
  const lugares={}
  for(const [es,ek,x,z] of [...LUGARES,...TERRENO])lugares[es]={x,z,n:eu?ek:es}
  for(const [nombre,x,z] of mapa.puentes){
    const pueblo=lugares[nombre]
    lugares['p'+nombre]={x,z,n:pueblo?.n??nombre}
  }
  const punto=(id,x,z,es,ek)=>{lugares[id]={x,z,n:eu?ek:es}}
  punto('puebla',-10200,6250,'La Puebla','Argantzun')
  punto('cerro',-9170,565,'Iruña','Iruña')
  punto('jundiz',-7050,1600,'Júndiz','Jundiz')
  punto('salida',1340,-410,'Camino de Salvatierra','Agurainerako bidea')
  punto('subijana',-8529,4351,'Subijana','Subilla')
  punto('gamarra',1229.8,-3243.4,'Gamarra','Gamarra')
  punto('francia',3320,-6370,'Hacia Bayona','Baionarantz')
  punto('este',5990,-1510,'Hacia Salvatierra','Agurainerantz')
  punto('frente',-8420,2820,'Primera línea','Lehen lerroa')
  punto('baterias',-4880,1270,'Las baterías','Bateriak')
  const rio=mapa.rio, caminos=mapa.caminos
  // Referencia del nombre junto al cauce entre Trespuentes y Gobeo.
  const [x,z]=rio.reduce((a,b)=>Math.abs(b[0]+6150)<Math.abs(a[0]+6150)?b:a)
  punto('rio',x,z,'Zadorra','Zadorra')
  const coord=id=>[lugares[id].x,lugares[id].z]
  const rutas={
    zadorra:rio,francia:caminos['real-francia'],este:caminos.salvatierra,
    // Sectores de Gazan, D'Erlon y Reille. Se conservan huecos entre las líneas.
    primera:[[-8450,4650],[-8500,3900],[-8600,3250],[-8250,2650],[-7750,1500]],
    segunda:[[-5200,2700],[-5250,1050]],norte:[[-1950,-4350],[-750,-3300],[1300,-2750]],
    graham:[[-2950,-8320],[-2500,-6900],[-900,-5600],[300,-4900],[1230,-3500]],
    hill:[[-13300,9500],[-12650,8000],[-12000,6650],[-10900,6120],[-9750,6200]],
    wellington:[[-15850,3100],[-13300,3150],[-10900,2750],[-10350,2850]],
    dalhousie:[[-12000,-7000],[-10600,-4400],[-9500,-2900],[-9050,-1900],[-8330,-150]],
    alturas:[[-6250,2500],[-6500,4200],[-7300,5250]],
    cima:[[-8900,5950],[-8650,5900],[-7750,5450]],
    sur:[[-11150,4950],[-9500,4600],[-8560,4420]],
    kempt:[[-9850,1750],[-10080,1100],[-10250,450],[-9900,80],[-9560,60],coord('pTrespuentes'),coord('cerro')],
    flanco:[coord('pTrespuentes'),coord('cerro'),[-8800,950],[-8060,1450]],
    cuarta:[[-11800,3050],[-10350,2850],coord('pNanclares'),[-8880,2780]],
    tercera:[[-9050,-1900],[-8330,-150],coord('pMendoza'),[-7850,750],[-7050,1550]],
    longa:[[-1400,-5700],[0,-5700],[1500,-5400],[2150,-4950],[2550,-4900]],
    defensaN:[[-750,-2550],[450,-2650],[1240,-3060],[1730,-3040]],
    durana:[[2230,-3900],[2800,-4350],[3260,-4330]],
    repliegue:[[-7750,2200],[-6500,2300],[-5700,2150],[-4600,1850]],
    avance:[[-8750,2400],[-7100,2010],[-6140,1850],[-5420,1400]],
    aliada:[[-5250,200],[-5300,780],[-5320,1300],[-5370,2560]],
    imperial:[[-4290,-250],[-4340,200],[-4380,600],[-4430,1050],[-4480,1520],[-4550,2050]],
    brecha:[[-4800,2230],[-3600,1700],[-2800,1100],[-1550,550]],
    retirada:[[-3950,980],[-2700,500],[-1700,250],[-500,-500],...caminos.salvatierra],
    cobertura:[[1240,-3060],[2000,-1900],[3900,-1500]],
    persecucion:[[-4300,-300],[-1600,-900],[500,-900],[2600,-520]]
  }
  return {lugares,rutas,caminos,puentes:mapa.puentes}
}

// El guion elige la maniobra, el lugar y las referencias que ayudan a leer cada plano.
// Las etiquetas de los pasos se anclan en el puente, no en el centro del pueblo.
const escenas={
  'convoy-1':['origen','Vitoria'], 'convoy-2':['origen','salida'], 'convoy-3':['origen','pTrespuentes'],
  'mapa-zadorra':['origen','Vitoria'], 'llanada-1':['rio','rio'], 'llanada-2':['linea','frente'],
  'llanada-3':['calzada','gamarra'], 'llanada-4':['plan','frente'], 'mapa-columnas':['plan','frente'],
  'puebla-1':['sur','La Puebla de Arganzón'], 'puebla-2':['sur','puebla'], 'puebla-3':['sur','puebla'],
  'puebla-4':['refuerzos','subijana'], 'campesino-1':['paso','pTrespuentes'], 'campesino-2':['paso','pTrespuentes'],
  'campesino-3':['paso','cerro'], 'gamarra-1':['norte','gamarra'], 'gamarra-2':['norte','Gamarra Mayor'],
  'gamarra-3':['puente','gamarra'], 'gamarra-4':['corte','Durana'], 'centro-1':['centro','Mendoza'],
  'centro-2':['centro','pNanclares'], 'mapa-flanco':['flanco','frente'], 'centro-3':['retroceso','Aríñez'],
  'centro-4':['retroceso','Margarita'], 'canones-1':['baterias','baterias'], 'canones-2':['baterias','baterias'],
  'canones-3':['ruptura','Zuazo'], 'desbandada-1':['salida','Vitoria'], 'desbandada-2':['salida','salida'],
  'desbandada-3':['persecucion','salida'], 'desbandada-4':['retaguardia','gamarra'], 'ciudad-1':['ciudad','Vitoria'],
  'ciudad-2':['ciudad','salida'], 'ciudad-3':['ciudad','salida'], 'despues-1':['final','gamarra'],
  'despues-2':['final','Vitoria'], 'despues-3':['final','pTrespuentes']
}
// La última frase de cada mapa mantiene el dibujo completo. Al buscar un instante
// se reconstruye el estado desde el reloj de la película, sin temporizadores.
const focos={
  'mapa-zadorra':['Vitoria','Vitoria','rio','rio','pTrespuentes','pTrespuentes'],
  'llanada-2':['puebla','puebla','rio','frente'], 'llanada-3':['Vitoria','gamarra','Durana','francia'],
  'llanada-4':['frente','frente','Durana'], 'mapa-columnas':['gamarra','Durana','puebla','pNanclares','frente','frente','puebla','pTrespuentes'],
  'campesino-2':['pTrespuentes','pTrespuentes','cerro'], 'gamarra-1':['gamarra','gamarra','francia','francia'],
  'centro-2':['pNanclares','pTrespuentes','frente','frente'], 'mapa-flanco':['frente','Nanclares','pNanclares','pNanclares','pTrespuentes','cerro','frente'],
  'centro-4':['Margarita','Lermanda','Zuazo'], 'desbandada-1':['Vitoria','Durana','este']
}
const agua=['zadorra']
const base={
  origen:[[],[],[],[],['pTrespuentes','rio']],
  rio:[[],[],[],[],['pTrespuentes','pNanclares','gamarra']],
  linea:[[],['primera','segunda','norte'],[],['francia'],['puebla','pNanclares','gamarra','jundiz']],
  calzada:[[],['norte'],[],['francia'],['gamarra','Durana','francia']],
  plan:[['graham','hill','wellington','dalhousie'],['primera','segunda','norte'],[],['francia'],['puebla','Durana','pNanclares','Mendoza']],
  sur:[['hill'],['cima'],[],[],['puebla','subijana']],
  refuerzos:[['hill','sur'],['cima','primera'],['alturas'],[],['subijana','puebla','jundiz']],
  paso:[['kempt'],['primera'],[],[],['pTrespuentes','cerro','jundiz']],
  norte:[['graham','longa'],['defensaN','durana'],[],['francia'],['gamarra','Durana']],
  puente:[['graham'],['defensaN'],[],['francia'],['gamarra','Durana']],
  corte:[['longa'],['durana','defensaN'],[],['francia'],['Durana','gamarra']],
  centro:[['tercera','cuarta','flanco'],['primera'],[],[],['pNanclares','pTrespuentes','Mendoza','Aríñez']],
  flanco:[['cuarta','flanco'],['primera'],[],[],['pTrespuentes','pNanclares','jundiz']],
  retroceso:[['avance'],[],['repliegue'],[],['Aríñez','Margarita','Lermanda','Zuazo']],
  baterias:[[],['imperial'],[],[],['jundiz','Zuazo']],
  ruptura:[['avance'],[],['brecha'],[],['Zuazo','jundiz']],
  salida:[[],[],['retirada'],['francia','este'],['Durana','este','gamarra']],
  persecucion:[['persecucion'],[],['retirada'],['este'],['este']],
  retaguardia:[['graham'],['defensaN'],['cobertura'],['este'],['gamarra','este']],
  ciudad:[[],[],['retirada'],['este'],['salida','este']],
  final:[[],[],[],[],['pTrespuentes','gamarra','puebla']]
}
const sinRecuadro=['convoy-1','convoy-2','puebla-3','campesino-3','gamarra-2','centro-3','canones-2','desbandada-3','ciudad-2','ciudad-3','despues-1','despues-2','despues-3']
const sobreSuelo={
  'llanada-1':agua,'llanada-2':['zadorra','primera'],'llanada-3':['zadorra','francia'],
  'llanada-4':['zadorra','primera'],'puebla-2':['cima'],'puebla-4':['alturas'],
  'gamarra-1':['zadorra','defensaN','francia'],'gamarra-4':['francia'],
  'centro-2':agua,'canones-1':['aliada','imperial'],'desbandada-2':['este'],'desbandada-4':agua
}
export function situacion(p,s,completa=false){
  const [fase,sitio]=escenas[p.id]
  const indice=Math.max(0,p.textos.findLastIndex(t=>t.a<=s+.12))
  const f=completa?99:indice
  const foco=focos[p.id]?.[indice]??sitio
  let [avance,defensa,marcha,vias,otros]=base[fase]
  if(p.carta==='rio')otros=f<2?[]:f<4?['rio']:['rio','pTrespuentes']
  if(p.carta==='columnas'){
    avance=avance.slice(0,f<2?1:f<3?2:4)
    defensa=f<4?[]:defensa
    otros=f<2?['Durana','francia']:f<3?['Durana','puebla']:['Durana','puebla','pNanclares','Mendoza']
  }
  if(p.carta==='flanco')avance=f<2?[]:f<4?['cuarta']:avance
  const suelo=sobreSuelo[p.id]||[]
  return {fase,sitio,foco,indice,avance,defensa,marcha,vias,otros,suelo,
    recuadro:!p.carta&&!sinRecuadro.includes(p.id),
    cortada:['corte','salida'].includes(fase),
    artilleria:fase==='baterias',carta:p.carta}
}

// Se puede detener el relato y leer la razón de cada movimiento.
const lectura={
  origen:['El río y la ciudad','El Zadorra rodea Vitoria por el norte y el oeste. Para llegar desde el oeste hay que encontrar un paso.','Ibaia eta hiria','Zadorrak Gasteiz iparraldetik eta mendebaldetik inguratzen du. Mendebaldetik hirira iristeko, ibaia non zeharkatu aurkitu behar da.'],
  rio:['Los pasos del Zadorra','En los meandros al oeste de Vitoria, un puente permite pasar juntos a hombres, caballos y cañones.','Zadorrako pasabideak','Gasteiztik mendebaldera, ibaiaren bihurguneetan, zubiek gizonei, zaldiei eta kanoiei elkarrekin igarotzeko aukera ematen diete.'],
  linea:['La primera línea','Entre las alturas de La Puebla y el río, Gazan cubre el camino que lleva a Vitoria. Detrás espera el ejército del Centro, al mando de Drouet d’Erlon. Al norte, Reille protege la salida hacia Francia.','Lehen lerroa','Argantzungo mendien eta ibaiaren artean, Gazanek Gasteizerako bidea zaintzen du. Atzean Erdialdeko Armada dago, Drouet d’Erlonen agindupean. Iparraldean, Reillek Frantziarako irteera babesten du.'],
  calzada:['La salida al norte','Desde Vitoria, la calzada real lleva hacia Bayona. Es la mejor vía para los carros. Perder Durana dejaría al convoy sin esa salida.','Iparraldeko irteera','Errege bidea Gasteiztik Baionarantz doa. Gurdientzako biderik egokiena da. Durana galduz gero, gurdi ilarak ezingo du handik ihes egin.'],
  plan:['Cuatro columnas','Al norte, Graham intenta cortar la calzada que protege Reille. Al sur, Hill ataca las alturas de La Puebla. Entre ambos, Wellington y Dalhousie buscan los puentes. Si José envía refuerzos al sur, ¿quién defenderá el río?','Lau zutabe','Iparraldean, Graham Reillek zaintzen duen bidea mozten saiatzen ari da. Hegoaldean, Hillek Argantzungo mendiei eraso die. Tartean, Wellington eta Dalhousie zubien bila dabiltza. Josek errefortzuak hegoaldera bidaliz gero, nork defendatuko du ibaia?'],
  sur:['El combate en las alturas','Morillo sube desde La Puebla. Si los aliados dominan la cresta, pueden atacar desde arriba el extremo sur de la línea imperial.','Mendietako borroka','Morillo Argantzundik gora doa. Gailurra hartuz gero, aliatuek goitik eraso diezaiokete lerro inperialaren hegoaldeko muturrari.'],
  refuerzos:['Refuerzos hacia el sur','Mientras Hill presiona en los montes y en Subijana, las reservas de José se desplazan al sur. Quedan menos hombres para proteger el centro.','Errefortzuak hegoaldera','Hill mendietan eta Subillan erasotzen ari da. Joseren erreserbak hegoaldera abiatu dira. Gizon gutxiago geratu dira erdialdea babesteko.'],
  paso:['El paso de Trespuentes','El recodo esconde la aproximación de Kempt. Tras cruzar, los aliados alcanzan el cerro de Iruña, en la misma orilla que las baterías de Júndiz.','Trespondeko pasabidea','Bihurguneak Kempten hurbilketa ezkutatzen du. Zubia igarota, aliatuak Iruñako muinora iritsi dira, Jundizko baterien ibaiertz berera.'],
  norte:['El ataque de Graham','Al norte de Vitoria, Robinson se dirige a Gamarra y Longa a Durana. El objetivo es impedir que José pueda retirarse por la calzada.','Grahamen erasoa','Gasteiztik iparraldera, Robinson Gamarrarantz doa eta Longa Duranarantz. Josek errege bidetik ihes egitea eragotzi nahi dute.'],
  puente:['Dos orillas enfrentadas','Robinson domina el pueblo, al norte del río. Los hombres de Reille defienden el paso desde la orilla de Vitoria. Tomar el pueblo no basta para cruzar.','Bi ertzak aurrez aurre','Robinsonek herria hartu du, ibaiaren iparraldean. Reilleren gizonek Gasteizko aldetik defendatzen dute zubia. Herria hartzea ez da nahikoa ibaia igarotzeko.'],
  corte:['La calzada cortada','En Durana, Longa cierra la salida hacia Francia. Al otro lado combaten los españoles que sirven a José.','Errege bidea itxita','Duranan, Longak Frantziarako irteera itxi du. Beste aldean Joseren aldeko espainiarrak ari dira borrokan.'],
  centro:['El ataque al centro','Picton llega por Mendoza. La Cuarta División cruza por Nanclares y Kempt ya está al otro lado, junto a Trespuentes. Los ataques convergen sobre la primera línea.','Erdiguneko erasoa','Picton Mendozatik dator. Laugarren Dibisioa Langraiztik igaro da. Kempt beste aldean dago jada, Tresponde ondoan. Erasoak lehen lerroan elkartzen dira.'],
  flanco:['El flanco descubierto','Mira desde la línea azul hacia Nanclares. A tu derecha queda Trespuentes. Mientras la Cuarta División cruza de frente, Kempt amenaza el costado de la defensa imperial.','Babesik gabeko hegala','Begiratu lerro urdinetik Langraitz aldera. Eskuinean Tresponde dago. Laugarren Dibisioa aurrez aurre datorren bitartean, Kemptek hegala mehatxatzen du.'],
  retroceso:['El repliegue hacia Zuazo','Al ceder la línea de Aríñez, los imperiales acortan el frente y se acercan a Vitoria. Los aliados avanzan entre los pueblos.','Atzera, Zuhatzurantz','Ariñizko lerroak amore emanda, inperialek frontea laburtu eta Gasteizera hurbildu dira. Aliatuak herrien artean aurrera doaz.'],
  baterias:['Las baterías frente a frente','Los cañones aliados, al oeste, y los imperiales, junto a Zuazo, baten el espacio por el que tiene que avanzar la infantería.','Bateriak aurrez aurre','Aliatuen kanoiak mendebaldean daude eta inperialenak Zuhatzu ondoan. Bien arteko eremutik igaro behar du infanteriak.'],
  ruptura:['Una brecha hacia Vitoria','La izquierda imperial retrocede. Al separarse los defensores, los aliados encuentran paso hacia la ciudad.','Bidea zabalik Gasteizerantz','Inperialen ezkerreko hegalak atzera egin du. Defendatzaileak bereiztean, aliatuek hirirako bidea aurkitu dute.'],
  salida:['Una salida al este','Longa ha cerrado el camino del norte en Durana. Las tropas de José y los carros se amontonan en el camino de Salvatierra, hacia Pamplona.','Irteera ekialdean','Longak iparraldeko bidea itxi du Duranan. Joseren tropak eta gurdiak Aguraingo bidean pilatu dira, Iruñerantz.'],
  persecucion:['El convoy alcanzado','Los húsares rodean la ciudad por el norte y alcanzan a los carros en la salida oriental. José escapa a caballo.','Gurdi ilara harrapatuta','Husarrek hiria iparraldetik inguratu eta ekialdeko irteeran harrapatu dituzte gurdiak. Josek zaldiz egin du ihes.'],
  retaguardia:['Ganar tiempo en Gamarra','La resistencia junto al puente retrasa a las tropas de Graham. Otros soldados de José aprovechan esos minutos para retirarse hacia el este.','Denbora irabazten Gamarran','Zubiko defentsak Grahamen tropak atzeratzen ditu. Joseren beste soldadu batzuek minutu horiek baliatzen dituzte ekialderantz ihes egiteko.'],
  ciudad:['Dentro y fuera de Vitoria','Álava protege las puertas de la ciudad. En el camino de salida, el saqueo de los carros frena la persecución.','Gasteiz barruan eta kanpoan','Alavak hiriko ateak babesten ditu. Irteerako bidean, gurdiak arpilatzeak moteldu egin du jazarpena.'],
  final:['La huella de la batalla','Del puente de Trespuentes al de Gamarra, el mismo río une los escenarios de la batalla. Vitoria queda al sur de Gamarra y al este de Trespuentes.','Guduaren arrastoa','Trespondeko zubitik Gamarrakora, ibai berak lotzen ditu guduaren agertokiak. Gasteiz Gamarratik hegoaldera eta Trespondetik ekialdera dago.']
}
export function relato(fase,eu){
  return lectura[fase].slice(eu?2:0,eu?4:2)
}

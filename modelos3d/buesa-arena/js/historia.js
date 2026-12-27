'use strict';
// Cada entrada indica un estado del edificio, su vuelo de referencia y las fuentes de la visita.
const t = (es, eu) => document.documentElement.lang === 'eu' ? eu : es;
const sources = [
  [t('Historia oficial del recinto','Pabilioiaren historia ofiziala'),'https://buesa-arena.com/historia/'],
  [t('Archivo de Álava · Baskonia','Arabako Artxiboa · Baskonia'),'https://photo.araba.eus/s/baskonia/page/hasiera'],
  ['Baskonistas · 1996','https://www.baskonistas.com/el-baskonia-celebrara-el-20-aniversario-de-la-recopa-de-europa-el-proximo-6-de-marzo/'],
  ['ACB · 18/07/2011','https://acb.com/es/liga/noticias/trasladada-con-exito-la-cupula-del-buesa-arena-63083'],
  ['Osalan · 2012 (PDF)','https://www.osalan.euskadi.eus/contenidos/informacion/ponencias_140912_construccion/es_def/adjuntos/buesa_arena.pdf'],
  ['Revista Ingeniería de Construcción (PDF)','https://pensamientoeducativo.uc.cl/index.php/ric/article/download/16379/13385/34255#page=9'],
  ['EuroLeague · 19/05/2019','https://www.euroleaguebasketball.com/en/games/2018-19/anadolu-efes-istanbul-cska-moscow/e2018/260'],
  [t('ACB · El parqué','ACB · Parketa'),'https://acb.com/es/liga/noticias/el-buesa-arena-estrena-parque-131944'],
  ['LG · 11/11/2025','https://www.lg.com/es/acerca-de-lg/comunicados-de-prensa/lg-transforma-la-experiencia-del-aficionado-del-baskonia-con-un-/'],
  [t('Plano de abonos 2026/27','2026/27ko abonuen planoa'),'https://www.baskonistas.com/saski-baskonia-presenta-su-campana-de-abonados-26-27-con-el-lema-se-parte-de-la-historia/'],
  ['FIBA · 2024 (PDF)','https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-v10a.pdf'],
  [t('Gasteiz Hoy · Los títulos, en el techo (2024)','Gasteiz Hoy · Tituluak sabaian (2024)'),'https://www.gasteizhoy.com/baskonia-palmares-buesa-arena/'],
  [t('Gasteiz Hoy · La bandera de la Copa de 2026','Gasteiz Hoy · 2026ko Kopako bandera'),'https://www.gasteizhoy.com/baskonia-bandera-copa-2026/'],
  [t('geoEuskadi · Malla 3D de Vitoria-Gasteiz (2026)','geoEuskadi · Gasteizko 3D sarea (2026)'),'https://www.geo.euskadi.eus/'],
  ['ACB · FIBA 2010','https://acb.com/es/liga/noticias/fiba-aprueba-cambios-importantes-de-reglas-el-triple-se-alejara-en-2010-41002']
];
const epochs = [
  [1989,0,1989,[0,1],t('La feria de Betoño','Betoñoko azoka'),
    t('Antes de las canastas hubo una feria de ganado. En 1987 se pavimentó el suelo del recinto de Zurbano. Bajo la cúpula quedó una gran superficie libre, sin columnas que cortaran la vista. Era justo lo que iba a necesitar el Baskonia.',
      'Saskiak jarri aurretik abere-azoka zegoen hemen. 1987an Zurbanoko esparruko zorua zolatu zuten. Kupularen azpian eremu zabal bat geratu zen, ikusmena oztopatzen zuen zutaberik gabe. Horixe behar zuen Baskoniak.')],
  [1990,5012,1991,[0,1],t('El primer salto en el Araba','Lehen jauzia Araban'),
    t('Mendizorrotza se había quedado pequeño y la ACB exigía 5.000 localidades. En cuatro meses la feria se convirtió en una cancha provisional. El 15 de septiembre, el Taugres recibió al Atlético de Madrid Villalba. Mira lo cerca que queda la cubierta de las últimas filas.',
      'Mendizorrotza txiki geratu zen eta ACBk 5.000 eserleku eskatzen zituen. Lau hilabetean azoka behin-behineko kantxa bihurtu zuten. Irailaren 15ean Taugres eta Atlético de Madrid Villalba aritu ziren bertan. Begira zein hurbil dagoen teilatua azken ilaretatik.')],
  [1996,5012,1995,[2,1],t('La Recopa se queda en casa','Errekopa etxean geratu zen'),
    t('12 de marzo. El equipo de Vitoria había perdido las dos finales anteriores. Esta vez jugaba en su pista. El Taugres derrotó al PAOK de Salónica por 88 a 81 y ganó su primer título europeo. La línea de tres estaba entonces medio metro más cerca del aro.',
      'Martxoaren 12a. Gasteizko taldeak aurreko bi finalak galdu zituen. Oraingoan etxean jokatu zuen. Taugresek 88 eta 81 hartu zuen mendean Salonikako PAOK taldea eta Europako lehen titulua irabazi zuen. Hiruko lerroa uztaitik metro erdi hurbilago zegoen orduan.')],
  [1998,9018,2001,[0,4],t('La cúpula sube 11,35 metros','Kupula 11,35 metro gorago'),
    t('Para meter otra grada se levantó la cubierta que arrancaba a 7,63 metros y se amplió su diámetro de 76 a 96 metros. El 22 de diciembre el TAU Cerámica se enfrentó al Barcelona en el pabellón ampliado. En la vista exterior se distinguen los nuevos apoyos dobles.',
      'Beste harmaila bat sartzeko, 7,63 metroko altueran bermatuta zegoen estalkia altxatu zuten, eta diametroa 76 metrotik 96ra handitu. Abenduaren 22an TAU Cerámicak Bartzelonaren aurka jokatu zuen pabilioi handituan. Kanpotik euskarri bikoitz berriak ikusten dira.')],
  [2000,9018,2001,[0,1],t('Un nombre para el pabellón','Izen berria pabilioiarentzat'),
    t('El 22 de febrero ETA asesinó en Vitoria a Fernando Buesa y al ertzaina Jorge Díez Elorza. Ese mes el Pabellón Araba tomó el nombre de Fernando Buesa, uno de los impulsores de la transformación del recinto ferial en cancha de baloncesto.',
      'Otsailaren 22an ETAk Fernando Buesa eta Jorge Díez Elorza ertzaina hil zituen Gasteizen. Hilabete hartan Araba pabilioiari Fernando Buesa izena jarri zioten. Azoka-esparrua saskibaloi-kantxa bihurtzeko proiektuaren bultzatzaileetako bat izan zen.')],
  [2007,9700,2007,[0,14],t('Hasta 9.700 espectadores','9.700 ikuslerentzako lekua'),
    t('Las obras de verano ganaron más sitios en las gradas sin cambiar la silueta de la cúpula. Desde un fondo se ve la antigua zona trapezoidal. En 2010 la FIBA adoptaría la zona rectangular y alejaría el triple de 6,25 a 6,75 metros.',
      'Udako lanek leku gehiago egin zuten harmailetan, kupularen itxura aldatu gabe. Saskiaren atzetik trapezio itxurako eremu zaharra ikusten da. 2010ean FIBAk eremu angeluzuzena ezarri eta hiruko lerroa 6,25 metrotik 6,75era urrunduko zuen.')],
  [2011,0,2011,[3,4,5],t('Una cubierta en el aire','Estalkia airean'),
    t('El 18 de julio una grúa suspendió de 24 cables la estructura central de 80 metros de diámetro. Tras más de cuatro horas la dejó sobre 36 pilares en el aparcamiento. En la vista de obra puedes moverla tú. La ortofoto muestra el anillo que esperaba al otro lado.',
      'Uztailaren 18an garabi batek 24 kabletatik zintzilik altxatu zuen 80 metroko diametroko erdiko egitura. Lau ordu baino gehiago igarota, aparkalekuko 36 zutaberen gainean utzi zuen. Obraren ikuspegian zuk zeuk mugi dezakezu. Ortoargazkian beste aldeko eraztuna ageri da.')],
  [2012,15504,2012,[0,4,5],t('Un punto y cuatro alturas','Puntu bat eta lau maila'),
    t('Doce torres sostienen la nueva cubierta de 120 metros de diámetro. Debajo cabe una cuarta altura de asientos. El 9 de abril se estrenó el aforo completo de 15.504 localidades. El Caja Laboral ganó al Real Madrid por la mínima, 67 a 66.',
      'Hamabi dorrek eusten diote 120 metroko diametroko estalki berriari. Azpian laugarren harmaila sartzen da. Apirilaren 9an 15.504 eserlekuak bete ziren lehenengoz. Caja Laboralek puntu bakarragatik irabazi zion Real Madrili, 67 eta 66.')],
  [2019,15504,2019,[6],t('Europa mira a Vitoria','Europa Gasteizera begira'),
    t('El Buesa se vistió para la Final Four de la Euroliga. El 19 de mayo el CSKA de Moscú se impuso al Anadolu Efes por 91 a 83. En el archivo puedes comparar la pista con una panorámica tomada durante el torneo y ver cómo cambiaron los carteles de la fachada.',
      'Euroligako Lauko Finalerako apaindu zuten Buesa. Maiatzaren 19an Moskuko CSKAk 91 eta 83 irabazi zion Anadolu Efesi. Artxiboan kantxa txapelketako irudi panoramikoarekin alderatu eta fatxadako kartelak nola aldatu ziren ikus dezakezu.')],
  [2020,15504,2019,[7,10],t('La pista gris y azul','Kantxa grisa eta urdina'),
    t('El nuevo parqué se fabricó a la medida del pabellón, adaptado incluso a su humedad. Mide 32,70 por 19,25 metros en total. Dentro de esa superficie, las líneas azules delimitan los 28 por 15 metros de juego. Prueba la vista cenital para distinguirlos.',
      'Parket berria pabilioiaren neurrira egin zuten, bertako hezetasunera ere egokituta. Guztira 32,70 bider 19,25 metro neurtzen du. Barruan, marra urdinek joko-eremua mugatzen dute, 28 bider 15 metro. Probatu goitiko ikuspegia bi eremuak bereizteko.')],
  [2026,15504,2026,[8,9,11,12,10,5],t('Bajo el videomarcador','Bideomarkagailuaren azpian'),
    t('Levanta la vista desde el círculo central. En 2025 se instaló un videomarcador octogonal con 144 metros cuadrados de pantalla LED. Desde el cuarto nivel se aprecia la distancia que separa el parqué del entramado de la cubierta. La cúpula de los primeros partidos sigue ahí fuera.',
      'Begiratu gora erdiko zirkulutik. 2025ean zortzi aldeko bideomarkagailua jarri zuten, 144 metro koadroko LED pantailarekin. Laugarren mailatik ondo ikusten da parketaren eta estalkiko egituraren arteko tartea. Lehen partidetako kupulak hantxe dirau, kanpoan.')]
].map(([year,capacity,air,refs,title,story])=>({year,capacity,air,refs,title,story}));
const photos = [
  ['araba','< 2011',t('La fachada antes de la ampliación','Fatxada handitu aurretik'),'Ardo Beltz','Buesa_Arena.jpg','3.0'],
  ['cupula','2017',t('La antigua cúpula desde Salburua','Kupula zaharra Salburutik'),'Basotxerri','Vitoria_-_Buesa_Arena_-_Antigua_cúpula_01.jpg','4.0'],
  ['fachada','2019',t('Fachada durante la Final Four','Fatxada Lauko Finalean'),'Vanbasten 23','Exterior_del_Fernando_Buesa_Arena.jpg','4.0'],
  ['final','2019',t('La cancha de la Final Four','Lauko Finaleko kantxa'),'Vanbasten 23','Panorámica_del_Fernando_Buesa_Arena.jpg','4.0']
];

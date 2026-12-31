// Quién es quién: nombre, papel, qué hizo aquel día y qué fue de él. Lo usan los rótulos del documental y el panel.
// Cada idioma: [nombre completo, papel, qué hizo, después]. «plano»: dónde se le ve mejor.
export const GENTE={
  jose:{lado:'imperial',corto:['José Bonaparte','Jose Bonaparte'],anos:'1768-1844',plano:'convoy-2',
    es:['José Bonaparte','Rey de España y hermano de Napoleón','Su hermano lo puso en el trono en 1808. En Vitoria manda el ejército imperial y viaja con su corte y su convoy. Con la calzada de Francia cortada, ordena la retirada y escapa a caballo.','No volvió a reinar en España. Murió en Florencia.'],
    eu:['Jose Bonaparte','Espainiako erregea eta Napoleonen anaia','Anaiak jarri zuen tronuan, 1808an. Gasteizen armada inperiala agintzen du, eta gortearekin eta gurdi ilararekin bidaiatzen du. Frantziako galtzada moztuta dagoenez, atzera egiteko agindu eta zaldiz egiten du ihes.','Ez zen berriro Espainiako errege izan. Florentzian hil zen.']},
  zarate:{lado:'vecino',corto:['José Ortiz de Zárate','Jose Ortiz de Zarate'],anos:'',plano:'campesino-1',
    es:['José Ortiz de Zárate','Vecino de Trespuentes','Avisa a Wellington de que el puente de su pueblo está intacto y sin defensa. Guía a la brigada de Kempt hasta la otra orilla. Poco después, un disparo lo mata.','No hemos encontrado ningún retrato suyo. Su cara y su ropa son una recreación.'],
    eu:['Jose Ortiz de Zarate','Trespondeko herritarra','Wellingtoni jakinarazten dio bere herriko zubia osorik eta zaindu gabe dagoela. Kempten brigada gidatzen du ibaiaren beste aldera. Handik gutxira, tiro batek hiltzen du.','Ez dugu haren erretraturik aurkitu. Aurpegia eta jantziak birsorkuntza dira.']},
  wellington:{lado:'aliado',corto:['Wellington','Wellington'],anos:'1769-1852',plano:'llanada-4',
    es:['Arthur Wellesley, marqués de Wellington','Jefe del ejército aliado','Dirige a británicos, portugueses y españoles. Ataca con cuatro columnas a la vez, para que los franceses no puedan defender todos los pasos del río.','Dos años después mandó a los aliados en Waterloo.'],
    eu:['Arthur Wellesley, Wellingtongo markesa','Armada aliatuaren burua','Britainiarrak, portugaldarrak eta espainiarrak zuzentzen ditu. Lau zutaberekin erasotzen du aldi berean, frantsesek ibaiko pasabide guztiak defendatu ezin izateko.','Bi urte geroago, aliatuen buru izan zen Waterloon.']},
  alava:{lado:'aliado',corto:['Miguel Ricardo de Álava','Miguel Ricardo de Alava'],anos:'1770-1843',plano:'ciudad-1',
    es:['Miguel Ricardo de Álava','General vitoriano, junto a Wellington','Nació en Vitoria y acompaña a Wellington en su cuartel general. Al final de la tarde se adelanta, entra en su ciudad y manda cerrar los portales para evitar el saqueo.','Estuvo en Trafalgar, como marino, y en Waterloo, junto a Wellington.'],
    eu:['Miguel Ricardo de Alava','Jeneral gasteiztarra, Wellingtonen ondoan','Gasteizen jaio zen, eta Wellingtonekin dago kuartel nagusian. Arratsaldearen amaieran aurreratu, bere hirian sartu eta hiriko ateak ixteko agintzen du, arpilatzea saihesteko.','Trafalgarren izan zen, itsasgizon gisa, eta Waterloon, Wellingtonen ondoan.']},
  picton:{lado:'aliado',corto:['Thomas Picton','Thomas Picton'],anos:'1758-1815',plano:'centro-1',
    es:['Thomas Picton','General británico, Tercera División','Adelanta a su división hacia el río por Mendoza y ayuda a romper el centro francés. Combate con sombrero de paisano.','Había gobernado Trinidad, donde autorizó la tortura de una joven. Lo juzgaron por ello en Londres. Murió en Waterloo.'],
    eu:['Thomas Picton','Jeneral britainiarra, Hirugarren Dibisioa','Dibisioa ibairantz aurreratzen du Mendozatik, eta frantsesen erdialdea hausten laguntzen du. Zibilen kapela bat jantzita borrokatzen da.','Trinidadeko gobernadorea izan zen, eta han neska gazte bat torturatzeko baimena eman zuen. Horregatik epaitu zuten Londresen. Waterloon hil zen.']},
  morillo:{lado:'aliado',corto:['Pablo Morillo','Pablo Morillo'],anos:'1775-1837',plano:'puebla-1',
    es:['Pablo Morillo','General español, al mando de su división','Empieza el ataque por el sur. Sube con sus hombres a los montes de La Puebla, lo hieren y sigue al mando.','En 1815 dirigió la expedición de Fernando VII a Venezuela y Nueva Granada.'],
    eu:['Pablo Morillo','Jeneral espainiarra, bere dibisioaren buru','Hegoaldetik hasten du erasoa. Gizonekin Argantzungo mendietara igotzen da; zauritu egiten dute, eta agintean jarraitzen du.','1815ean, Fernando VII.aren espedizioa zuzendu zuen Venezuelara eta Granada Berrira.']},
  cadogan:{lado:'aliado',corto:['Henry Cadogan','Henry Cadogan'],anos:'1780-1813',plano:'puebla-3',
    es:['Henry Cadogan','Jefe del regimiento 71.º, escoceses','Sube con los suyos en ayuda de Morillo. En las alturas recibe una herida mortal.','Tenía 33 años.'],
    eu:['Henry Cadogan','71. erregimentuko eskoziarren burua','Bere gizonekin igotzen da Morillori laguntzera. Mendi gainean heriozko zauria jasotzen du.','33 urte zituen.']},
  jourdan:{lado:'imperial',corto:['Jean-Baptiste Jourdan','Jean-Baptiste Jourdan'],anos:'1762-1833',plano:'desbandada-1',
    es:['Jean-Baptiste Jourdan','Mariscal, jefe del Estado Mayor de José','Prepara con el rey la defensa de la Llanada. En la huida pierde su bastón de mariscal, que acaba en manos británicas.','Murió en París.'],
    eu:['Jean-Baptiste Jourdan','Mariskala, Joseren Estatu Nagusiaren burua','Erregearekin prestatzen du Lautadaren defentsa. Ihesean aginte makila galtzen du, eta britainiarren eskuetan amaitzen du.','Parisen hil zen.']},
  // Tropas que la voz nombra por su jefe, sin ponerle cara.
  graham:{lado:'aliado',corto:['Columna de Graham','Grahamen zutabea'],es:['','Más de 20.000 hombres, desde el norte'],eu:['','20.000 gizon baino gehiago, iparraldetik']},
  robinson:{lado:'aliado',corto:['Brigada de Robinson','Robinsonen brigada'],es:['','Infantería británica'],eu:['','Infanteria britainiarra']},
  longa:{lado:'aliado',corto:['División de Longa','Longaren dibisioa'],es:['','Españoles aliados, muchos antiguos guerrilleros'],eu:['','Espainiar aliatuak, asko gerrillari ohiak']}
}
export const GRUPOS=[
  [['Los dos José','Bi Joseak'],['jose','zarate']],
  [['Con Wellington','Wellingtonekin'],['wellington','alava','picton','morillo','cadogan']],
  [['Con José I','Jose I.arekin'],['jourdan']]
]
// Lo que se juega en cada capítulo: [cuándo y dónde, en una línea, explicado].
export const JUEGO={
  convoy:{es:['Al amanecer, en Vitoria','Huir antes de que llegue Wellington','José tiene que sacar de la ciudad a su gente y sus carros antes de que llegue Wellington.'],
    eu:['Egunsentian, Gasteizen','Ihes egin, Wellington iritsi baino lehen','Josek bere jendea eta gurdiak atera behar ditu hiritik, Wellington iritsi baino lehen.']},
  llanada:{es:['De 6 a 8 de la mañana, en la Llanada','Wellington necesita cruzar el río','Los franceses defienden la orilla del Zadorra. Wellington tiene que pasar al otro lado.'],
    eu:['Goizeko 6etatik 8etara, Lautadan','Wellingtonek ibaia zeharkatu behar du','Frantsesek Zadorraren ertza defendatzen dute. Wellingtonek beste aldera igaro behar du.']},
  puebla:{es:['De 8 a 12, al sur','Ganar las alturas y dividir a los franceses','Quien domina los montes amenaza el costado francés y le obliga a repartir sus tropas.'],
    eu:['8etatik 12etara, hegoaldean','Mendi gainak hartu eta frantsesak zatitu','Mendiak menderatzen dituenak frantsesen alboa mehatxatzen du, eta tropak banatzera behartzen ditu.']},
  campesino:{es:['Hacia mediodía, en Trespuentes','Un puente que nadie vigila','Un solo paso sin defensa puede abrir la línea francesa por el centro.'],
    eu:['Eguerdi aldera, Tresponden','Inork zaintzen ez duen zubia','Defentsarik gabeko pasabide bakar batek frantsesen lerroa erditik ireki dezake.']},
  gamarra:{es:['De 12 a 15, al norte','Cortar la salida hacia Francia','Por aquí pasa la calzada de Francia. Si los aliados la cortan, José pierde su mejor salida.'],
    eu:['12etatik 15etara, iparraldean','Frantziarako irteera moztu','Hemendik igarotzen da Frantziako galtzada. Aliatuek mozten badute, Josek irteerarik onena galduko du.']},
  centro:{es:['De 14 a 16, en el centro','Romper la primera línea francesa','Los aliados ya están en la orilla francesa. El ejército de José tiene que retroceder sin deshacerse.'],
    eu:['14etatik 16etara, erdialdean','Frantsesen lehen lerroa hautsi','Aliatuak frantsesen ibaiertzean daude. Joseren armadak desegin gabe egin behar du atzera.']},
  canones:{es:['Hacia las 17, entre Júndiz y Zuazo','La última línea antes de Vitoria','Si esta línea cede, el camino a la ciudad queda abierto.'],
    eu:['17ak aldera, Jundiz eta Zuhatzu artean','Gasteiz aurreko azken lerroa','Lerro honek amore ematen badu, hirirako bidea irekita geratuko da.']},
  desbandada:{es:['De 17.30 a 19, al este','Un solo camino para escapar','Solo queda el camino de Salvatierra, y está lleno de carros.'],
    eu:['17:30etik 19etara, ekialdean','Ihes egiteko bide bakarra','Aguraingo bidea baino ez da geratzen, eta gurdiz beteta dago.']},
  ciudad:{es:['Hacia las 19, en Vitoria','Evitar que saqueen la ciudad','El ejército vencedor está a las puertas. Álava quiere proteger a sus vecinos.'],
    eu:['19ak aldera, Gasteizen','Hiria arpilatzea saihestu','Armada garailea ateetan dago. Alavak bere herritarrak babestu nahi ditu.']},
  despues:{es:['Al anochecer','Lo que costó y lo que cambió','Las bajas de los dos ejércitos y el final del reinado de José.'],
    eu:['Ilunabarrean','Zer kostatu zuen eta zer aldatu zuen','Bi armaden bajak eta Joseren erregealdiaren amaiera.']}
}

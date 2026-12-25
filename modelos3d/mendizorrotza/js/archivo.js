// Dates belong to the photographic records. Scene years are a separate index.
// Only images whose licence allows reuse are published here: Photo Araba
// (CC BY-NC-SA 4.0), geoEuskadi and Wikimedia Commons (CC0). The other
// references consulted for the model are linked from `refs`, not copied.
const archivo=(()=>{
  const cc=['CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/'];
  const sch='Alberto Schommer Koch', busto='Fondo Gonzalo Busto';
  function foto(file,date,name,tip,author,url,view,ref='',rights=null,kind='Fotografía'){
    return {src:'fotos/'+file,date,name,tip,author,url,view,ref,rights,kind}
  }
  function pa(file,date,name,tip,author,sign,view,kind){
    return foto(file+'.jpg',date,name,tip,author+' · Photo Araba','https://photo.araba.eus/s/photoaraba/item/'+file.split('-')[0],view,'Archivo del Territorio Histórico de Álava · ATHA-'+sign,cc,kind)
  }
  function air(layer,date,name,tip){
    const map='https://www.geo.euskadi.eus/WMS_ORTOARGAZKIAK?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTO_'+layer+'&STYLES=&CRS=EPSG:25830&BBOX=525290,4742627,525690,4742927&WIDTH=1400&HEIGHT=1050&FORMAT=image/jpeg';
    return foto(layer+'.jpg',date,name,tip,'Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi',map,'top','ORTO_'+layer+' · ETRS89 / UTM 30N · Norte arriba · 400 × 300 m',['Geoportal','https://www.geo.euskadi.eus/'],'Ortofoto')
  }
  return {
    1922:[
      pa('26276-01','1920–1930','Entorno del parque del Prado','Esta vereda del Prado documenta el entorno. No se ha localizado una foto del trigal de 1922. Su extensión en la maqueta es una estimación.',busto,'GON-CD-0750',null,'Entorno · Fecha atribuida')
    ],
    1924:[
      pa('26277-01','1920–1930','El público junto a la portería','La gente se apiña junto a la valla. Por encima del muro blanco se distinguen los árboles. El archivo atribuye un intervalo amplio al negativo.',busto,'GON-CD-0524','goal','Fecha atribuida'),
      pa('26278-01','1920–1930','A pie de campo','Fíjate en lo poco que separa al público de la línea de fondo. La datación del archivo no permite identificar el partido inaugural.',busto,'GON-CD-0525','goal','Fecha atribuida')
    ],
    1955:[
      pa('160192-01','1962','La torre de Radio Vitoria','Busca las ventanas en curva, el vuelo del tejadillo y el hueco del pedestal. La foto se tomó siete años después del momento recreado.',sch,'SCH-PC-25661','tower'),
      pa('100900-02','1950–1959','El anuncio de Alfa','Tras la portería se distinguen dos niveles de público. El rótulo de Alfa recorre el frente de la tribuna, por debajo de las localidades cubiertas.','Vicente López','VIC-A01-H58-F04-N4','alfa'),
      air('1958_ARABA','1958','La planta de los años cincuenta','Localiza el círculo de la cabina en el lado sur, abajo. La foto es tres años posterior a la maqueta y ya muestra cambios en las cubiertas.'),
      pa('160189-02','15 may 1959','Los huecos entre las gradas','Entre las dos tribunas aún se ve el arbolado. La cubierta del fondo ya parece más larga que la representada en 1955.',sch,'SCH-PC-25646','diagonal')
    ],
    1974:[
      air('INTERMINISTERIAL_1977_78','1977–1978','Una Preferente más larga','La franja clara de arriba recorre toda la banda norte. El vuelo es posterior a 1974 y no permite fechar por sí solo las obras de cada fondo.'),
      pa('160190-01','Junio de 1959','Antes de la nueva Preferente','Compara la longitud de la tribuna del otro lado del campo con la nueva cubierta de 1974. La vista permite reconocer la antigua tribuna.',sch,'SCH-PC-25647','north','Vista anterior')
    ],
    1984:[
      air('1984_85','1984–1985','Las cuatro esquinas abiertas','Compara los huecos en las esquinas con el anillo de 2001. El pequeño círculo al sur sigue siendo la torre de Radio Vitoria.')
    ],
    1993:[
      air('1995','1995','La General sin la torre','En el centro del lateral sur ya no se distingue el círculo de la cabina. Vuelve a la ortofoto de 1984–85 para localizarlo.'),
      pa('283907-07','15 sep 1996','Alavés contra Badajoz','El vallado y las filas azules tras el jugador dan una escala humana a la grada. El encuentro se disputó tres años después de la demolición de la torre.','L&P Fotógrafos','LYP-DI-00007','north')
    ],
    1998:[
      pa('220017-15','3 may 1998','Antes del derribo','En el Alavés–Rayo aún se ve la General baja, al otro lado del campo. Compara su cubierta con la grada en obras de septiembre.','L&P Fotógrafos','LYP-NP35P-06369-01-15','preferente','Panorámica anterior')
    ],
    2001:[
      air('2001','2001','Un anillo continuo','Recorre las cuatro esquinas. La cubierta azul de los fondos se une a la franja clara de la nueva Principal, junto a las piscinas.')
    ],
    2026:[
      air('VERDADERA_URBANA_2026','2026','Mendi desde el aire','El paseo de Cervantes queda a la izquierda. En la parte inferior, las cerchas metálicas marcan la cubierta de la Principal, junto a las piscinas.'),
      foto('actual.jpg','11 dic 2019','El fondo de Cervantes','Compara las columnas, el acceso y la cercha que sobresale a la derecha. La foto documenta la fachada de 2019. La rotulación de la maqueta es orientativa.','Zarateman · Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Vitoria_-_Estadio_de_Mendizorroza_1.jpg','facade','Vitoria - Estadio de Mendizorroza 1.jpg',['CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'])
    ]
  }
})();


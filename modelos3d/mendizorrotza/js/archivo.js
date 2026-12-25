// Dates belong to the photographic records. Scene years are a separate index.
const archivo=(()=>{
  const cc=['CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/'];
  const sch='Alberto Schommer Koch', busto='Fondo Gonzalo Busto';
  const gal=refs.vista[1];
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
  function galeria(file,date,name,tip,view,kind){
    return foto(file+'.jpg',date,name,tip,'Estadios de España',gal,view,'Galería de Mendizorrotza · Autoría individual sin confirmar',null,kind)
  }
  function muni(n,date,name,tip,view){
    return foto('muni-00'+n+'.png',date,name,tip,'L&P · Ayuntamiento de Vitoria-Gasteiz',refs.revista[1],view,'Vivir Vitoria-Gasteiz, n.º 3, marzo de 2001, pp. 16–17 · Reproducción de prensa de baja resolución')
  }
  return {
    1922:[
      pa('26276-01','1920–1930','Entorno del parque del Prado','Esta vereda del Prado documenta el entorno. No se ha localizado una foto del trigal de 1922. Su extensión en la maqueta es una estimación.',busto,'GON-CD-0750',null,'Entorno · Fecha atribuida'),
      galeria('foto30','1930','Detrás del velódromo','El óvalo del primer plano es el velódromo. Al fondo se distingue el campo ya construido, ocho años después de la escena. El encuadre sitúa la parcela desde el sur.','south','Vista posterior')
    ],
    1924:[
      foto('yanguas.jpg','1925','La tribuna de madera','Sigue la valla blanca hasta la escalera. Los tirantes en forma de Y que sujetan el alero se ven en esta toma del año siguiente a la inauguración.','C. Yanguas · Archivo Municipal de Vitoria-Gasteiz','https://www.gasteizhoy.com/graffiti-mendizorroza-90-anos/','wood','Imagen publicada por Gasteiz Hoy · Fecha indicada en el pie de foto'),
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
      galeria('foto84','1984','La cubierta de la General','Mira la diferencia de altura entre los tres grandes tejados y el de la General, en primer plano. La cabina circular asoma en el centro.','aerial84','Vista aérea'),
      air('1984_85','1984–1985','Las cuatro esquinas abiertas','Compara los huecos en las esquinas con el anillo de 2001. El pequeño círculo al sur sigue siendo la torre de Radio Vitoria.'),
      galeria('alaves121117a','Sin fecha','El marcador de tablillas','Fíjate en la escalera lateral, las cuatro filas y las dos casetas del marcador. La imagen sirve de referencia para su forma, sin fechar su aspecto en 1984.','board','Detalle de referencia')
    ],
    1993:[
      air('1995','1995','La General sin la torre','En el centro del lateral sur ya no se distingue el círculo de la cabina. Vuelve a la ortofoto de 1984–85 para localizarlo.'),
      pa('283907-07','15 sep 1996','Alavés contra Badajoz','El vallado y las filas azules tras el jugador dan una escala humana a la grada. El encuentro se disputó tres años después de la demolición de la torre.','L&P Fotógrafos','LYP-DI-00007','north')
    ],
    1998:[
      galeria('alaves010614d','Reforma de 1998','La nueva Principal, al aire libre','A la derecha se ve la grada sin techo. La maqueta representa septiembre. La galería no precisa el día de la toma.','work','Fecha aproximada'),
      pa('220017-15','3 may 1998','Antes del derribo','En el Alavés–Rayo aún se ve la General baja, al otro lado del campo. Compara su cubierta con la grada en obras de septiembre.','L&P Fotógrafos','LYP-NP35P-06369-01-15','preferente','Panorámica anterior'),
      galeria('alaves010614b','Reforma de 1998','Adiós a la General','La excavadora trabaja en un extremo. Se ven las columnas finas y los focos del viejo techo. Para ver la tribuna en pie, vuelve a 1993.','demolition','Fecha aproximada')
    ],
    2001:[
      air('2001','2001','Un anillo continuo','Recorre las cuatro esquinas. La cubierta azul de los fondos se une a la franja clara de la nueva Principal, junto a las piscinas.'),
      muni(2,'11 mar 2001','Alavés 4–2 Rayo','La imagen del partido muestra el graderío desde una esquina. Cuatro días antes el Ayuntamiento había recibido las obras.','corner'),
      muni(4,'Marzo de 2001','La esquina de Cervantes','Sobre el encuentro de las fachadas se ve la estructura triangular que sostiene la cubierta. La fecha corresponde a la publicación.','facade')
    ],
    2026:[
      air('VERDADERA_URBANA_2026','2026','Mendi desde el aire','El paseo de Cervantes queda a la izquierda. En la parte inferior, las cerchas metálicas marcan la cubierta de la Principal, junto a las piscinas.'),
      foto('actual.jpg','11 dic 2019','El fondo de Cervantes','Compara las columnas, el acceso y la cercha que sobresale a la derecha. La foto documenta la fachada de 2019. La rotulación de la maqueta es orientativa.','Zarateman · Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Vitoria_-_Estadio_de_Mendizorroza_1.jpg','facade','Vitoria - Estadio de Mendizorroza 1.jpg',['CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/']),
      galeria('alaves240812c','Sin fecha','Las cerchas de la Principal','Desde el norte se distingue la serie de triángulos sobre el tejado sur, al fondo. La fecha de esta toma aérea no se ha confirmado.','aerial26','Vista aérea'),
      galeria('alaves060818d','Sin fecha','Desde la tribuna Principal','Busca el túnel en el centro y las dos líneas de letras blancas de Preferente. Esta fotografía documenta un estado anterior del campo. Los anuncios y la luz cambian con el tiempo.','press'),
      galeria('alaves060818c','Sin fecha','La esquina de Polideportivo','En la parte baja del fondo, las butacas blancas dibujan 1921. Sobre la primera fila de Preferente se distinguen los pilares.','turn'),
      foto('banquillos-2016.jpg','Septiembre de 2016','Los nuevos banquillos','Compara la cubierta plana, los montantes y el respaldo de cada asiento. La imagen se publicó al finalizar la reforma de 2016.','Vitoria en Construcción',refs.adecuacion[1],'bench','Publicación del 19 de septiembre de 2016'),
      foto('polideportivo-2016.jpg','Septiembre de 2016','Del fondo a la Principal','Desde el lateral se aprecia cómo la cubierta del fondo se eleva en el centro para alojar el videomarcador.','Vitoria en Construcción',refs.adecuacion[1],'endview','Publicación del 19 de septiembre de 2016'),
      galeria('alaves300924a','Sin fecha','Los dos fondos','Con el paseo de Cervantes en primer término, se aprecia la distinta forma de las dos cubiertas laterales.','overhead','Vista aérea')
    ]
  }
})();


// Coordinates are in the same pitch-oriented frame as barrio.js.
// id | title | focal point | visual field width | ground viewpoint | historical reading
function places(y){
  const stops=[];
  const point=(id,name,x,z,w,walk,text,h=3)=>stops.push({id,name,x,z,w,walk,text,h});
  point('campo',y===1922?'El trigal':'Mendizorrotza',0,0,234,y>=2001?[114,4,1.39]:y===1930?[81,6,1.235]:[111,0,1.58],y===1922?'En esta parcela de trigo, junto a Cervantes, nacerá el campo. Se desconoce dónde terminaba el cultivo.':'Desde el lado de Cervantes, mira cómo cambia el fondo oeste. Los árboles del paseo quedan a tu espalda.',y<1955?5:18);
  point('cervantes','Paseo de Cervantes',158,-28,118,[153,-26,-.556],y<1974?'El camino arbolado ya aparece entre las fincas del vuelo de 1945–46. Su anchura en esta etapa es aproximada.':'Al avanzar hacia Armentia, el campo queda a la izquierda y la Fundación Estadio a la derecha.',11);
  if(y===1930)point('villas','Las villas',171,116,94,[166,85,-2.96],'Las fachadas y la ubicación de las dos casas son aproximadas.',9);
  if(y>=1930&&y<1984)point('velo',y===1930?'Velódromo':'Antiguo velódromo',17,-91,192,[44,-112,1.095],y===1930?'Tres vueltas por la línea interior sumaban un kilómetro. Las dos rectas son paralelas a las bandas del campo.':y===1974?'El vuelo de 1977–78 muestra un terreno de juego dentro del antiguo óvalo. Aquí se interpreta ese uso para 1974.':'El óvalo se distingue al sur en el vuelo de 1956–57. Se conserva su huella sin presuponer que hubiera carreras en 1955.');
  if(y>=1974){
    point('estadio','Fundación Estadio',193,32,115,[156,26,-1.95],'La piscina descubierta abrió en 1959 al otro lado del paseo. La piscina municipal de Mendi llegó en 1976.',6);
    point('pabellon','Polideportivo',-234,117,131,[-210,71,2.65],'El pabellón abrió en 1969. En la foto de 1978 lo reconocerás por los pliegues de su cubierta, más allá del aparcamiento.',13)
  }
  if(y>=1984){
    point('frontones','Beti Jai',-161,16,148,[-105,64,.78],'Las pistas de pelota ocupan la gran nave de cubierta dentada junto al fondo este. La fotografía municipal de 1978 permite ver la obra.',17);
    point('piscinas','Piscinas de Mendi',-134,-105,123,[-129,-138,2.99],'Las piscinas municipales abrieron en 1976. El vaso descubierto y la nave de las cubiertas cambiaron de forma en las reformas posteriores.',4);
    point('atletismo','Atletismo',164,-222,213,[125,-247,-2.71],y===1984?'El vuelo de 1984–85 ya recoge el óvalo. Se representa en fase de obra porque el inventario deportivo fecha la pista en 1985.':'La pista tiene ocho calles y 400 metros de cuerda. Su eje sigue la diagonal de Cervantes.');
    point('tenis','Pistas de tenis',-89,-252,125,[-41,-232,1.17],y<2001?'Al sur de las piscinas, seis pistas rectangulares se agrupan entre el camino de Lasarte y El Pico.':'La agrupación de pistas y sus cubiertas se interpreta a partir de la ortofoto. Los usos interiores no se han reconstruido.',y<2001?2:11)
  }
  if(y===2026)point('aqua','Aqua Mendi',101,-108,135,[72,-103,-1.95],'El conjunto lúdico abrió en 2002. Sus orillas curvas, los toboganes y el solárium ocupan parte del espacio que antes se dedicaba al fútbol.',6);
  if(y===1984||y===1993||y===1998)point('anexo','Campo anexo',96,-103,155,[60,-142,-2.46],'El antiguo óvalo ha dado paso a las pistas y al campo de tierra. Años después llegará la zona de baño de Aqua Mendi.');
  if(y===2001)point('anexo','El solar de Aqua Mendi',96,-103,151,[60,-142,-2.46],'En el vuelo de 2001 aún hay tierra removida junto a la Principal. El complejo lúdico abrirá al año siguiente.');
  point('pico','El Pico',21,-293,126,[21,-294,3.126],'Desde aquí se podían seguir las carreras sin entrar en el velódromo. Se ha estimado la altura de la loma. La vista a pie se abre con zoom.',10);
  return stops
}
const locality={
  1922:'Parcelas y caminos agrícolas junto al paseo arbolado.',
  1924:'La tribuna queda entre las fincas. El velódromo abrirá al año siguiente.',
  1930:'El Stadium y la pista ciclista comparten el terreno al pie de El Pico.',
  1955:'El óvalo sigue visible. Aún no han abierto las piscinas del Estadio.',
  1974:'El pabellón de 1969 se levanta más allá del aparcamiento.',
  1984:'Frontones, piscinas y pistas ocupan las antiguas parcelas de cultivo.',
  1993:'La pista de atletismo y los árboles del aparcamiento ya marcan el paisaje.',
  1998:'Al sur de la obra de la Principal aún se juega en el campo anexo.',
  2001:'La zona junto a las piscinas se prepara para una nueva transformación.',
  2026:'Desde el paseo se distinguen los dos recintos de piscinas y las pistas.'
};
Object.assign(refs,{
  ciclo:['SER Vitoria · Ignacio María Smith y el velódromo','https://cadenaser.com/emisora/2019/05/02/ser_vitoria/1556788245_320224.html'],
  pruebas:['Noticias de Álava · Inauguración del 3 de agosto de 1925','https://www.noticiasdealava.eus/alaves/2021/08/03/inauguracion-bendicion-oficial-velodromo-deportivo-1089554.html'],
  parque:['Ayuntamiento · 25 años de instalaciones municipales','https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/47/4047.pdf#page=40'],
  polidep:['Ayuntamiento · El polideportivo y los frontones en 1978','https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/88/51/98851.pdf#page=2'],
  clubnat:['Club Natación Judizmendi · Historia de sus piscinas','https://cnjudizmendi.com/cnj22/about/historia-cnj/'],
  pista:['Euskadi · Pista de atletismo de Mendizorrotza','https://www.euskadi.eus/equipamiento/complejo-deportivo-mendizorrotza/complejo-deportivo-mendizorrotza-pista-atletismo-1/131505401/web01-a2kijoko/eu/'],
  aqua:['Ayuntamiento · Aqua Mendi, verano de 2002','https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/40/60/4060.pdf#page=14'],
  piscinas:['Gasteiz Hoy · Historia de las piscinas de la ciudad','https://www.gasteizhoy.com/piscinas-viejas-vitoria-judimendi/'],
  geo:['geoEuskadi · Fotografía aérea histórica','https://www.geo.euskadi.eus/noticia/2025/nuevas-ortofotos-historicas-en-geoeuskadi/webgeo00-content/es/']
});
stages.splice(2,0,{
  year:1930,title:'El fútbol y la bicicleta',short:'El Alavés llega a Primera junto a un velódromo de 333,33 metros.',
  first:'El 3 de agosto de 1925 el Deportivo Alavés inauguró su velódromo. El arquitecto Ignacio María Smith dispuso las dos rectas en paralelo al campo de fútbol. Desde el monte de El Pico se podían seguir las carreras.',
  second:'En la temporada 1930–31 el equipo se estrenó en Primera. En la vista de ese año, el óvalo ciclista llena el primer plano. Para encontrar el fútbol hay que mirar por encima de la pista, hacia los árboles.',
  note:'La cuerda de 333,33 m, los 7 m de ancho y la pendiente máxima del 40 % están documentados. El radio de las curvas y las tribunas se han estimado. La tribuna se inspira en la foto de C. Yanguas de 1925. La conexión de las escaleras con el pasillo y las puertas de la valla son interpretaciones para la visita. La escena reúne ambos deportes para mostrar el conjunto, sin atribuirlos a una misma jornada.',
  sources:['ciclo','pruebas','revista','yanguas','vista'],
  pins:[[17,3,-90,'El velódromo','El borde interior de la pista medía 333,33 metros. Para ver los peraltes de cerca, pulsa Entorno y elige Velódromo.'],[0,8,43,'La vieja tribuna','La cubierta de madera todavía resguarda una pequeña parte del público.']]
});
for(const s of stages){
  const y=s.year;
  s.places=places(y);
  s.sources.push(...(y<=1955?['geo','ciclo']:y<1984?['geo','clubnat','polidep','parque','ciclo']:['geo','clubnat','polidep','parque','pista','aqua','piscinas']));
  s.sources=[...new Set(s.sources)];
  if(y===1922)s.pins[1].splice(0,3,121,7,28);
  if(y===1974)s.pins[1].splice(0,3,64,29,-45);
  if(y===1998)s.pins[1][1]=12
}
const atlasFotos=(()=>{
  function wide(layer,date,name,tip){
    let url='https://www.geo.euskadi.eus/WMS_ORTOARGAZKIAK?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTO_'+layer+'&STYLES=&CRS=EPSG:25830&BBOX=525170,4742390,525810,4742930&WIDTH=1920&HEIGHT=1620&FORMAT=image/jpeg';
    return {src:'fotos/wide'+layer+'.jpg',date,name,tip,author:'Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi',url,view:'wide',ref:'ORTO_'+layer+' · ETRS89 / UTM 30N · 640 × 540 m · Norte arriba',rights:['Geoportal','https://www.geo.euskadi.eus/'],kind:'Ortofoto del entorno'}
  }
  function pa(file,sign,date,name,tip,view,who='Alberto Schommer Koch'){
    return {src:'fotos/'+file+'.jpg',date,name,tip,author:who+' · Photo Araba',url:'https://photo.araba.eus/s/photoaraba/item/'+file.split('-')[0],view,ref:'Archivo del Territorio Histórico de Álava · ATHA-'+sign,rights:['CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/'],kind:'Fotografía del entorno'}
  }
  const prado=archivo[1922][0],velo={...archivo[1922][1],tip:'La vista tomada desde el sur deja el velódromo en primer plano. Levanta la mirada por encima de la pista y verás la tribuna del campo.',view:'ride',kind:'Vista del conjunto'};
  const before=wide('1945_46_AMERICANO','1945–1946','Un paisaje de fincas','Es un vuelo posterior. La diagonal arbolada y el óvalo se distinguen entre los campos. La distribución agrícola se ha usado como referencia aproximada para las escenas más antiguas.');
  const mid=wide('1956_57_AMERICANO','1956–1957','El óvalo y los campos','El velódromo aún se reconoce justo al sur del campo. La línea diagonal de árboles marca el paseo de Cervantes.');
  const north=wide('1958_ARABA','1958','Al norte de Preferente','Al lado del paseo se ven las parcelas donde después crecerá la Fundación Estadio. Busca también las barracas al norte del campo.');
  const second=wide('INTERMINISTERIAL_1977_78','1977–1978','Los dos lados de Cervantes','El vuelo es posterior a 1974. Junto al campo ya aparecen las piscinas municipales. Enfrente están las de la Fundación Estadio.');
  const track=wide('1984_85','1984–1985','La nueva pista','La pista de atletismo cruza el sur en diagonal. Distingue las pistas de tenis y las piscinas junto al camino de Lasarte.');
  const early=wide('1991','1991','El parque deportivo','Dos años antes de desaparecer la torre, el campo anexo y las pistas ocupaban el terreno del antiguo óvalo.');
  const end=wide('1995','1995','Entre frondosas y pistas','Busca el campo de tierra, las seis pistas de tenis y el arbolado que crece entre la grada y el aparcamiento. La foto corresponde a 1995.');
  const start=wide('2001','2001','Antes de Aqua Mendi','La zona de tierra clara junto al estadio anuncia la transformación del recinto. Las piscinas lúdicas aún no han abierto.');
  const now=wide('VERDADERA_URBANA_2026','2026','El complejo desde el aire','Sigue la diagonal de Cervantes. Al oeste están las piscinas de la Fundación Estadio. Al sur del campo se ven los vasos curvos de Aqua Mendi y el óvalo de atletismo.');
  const foat={src:'fotos/foat1978.jpg',date:'1978',name:'Los frontones en obras',tip:'El pabellón está a la izquierda del aparcamiento y Beti Jai se levanta a su derecha. En esta toma ya hay piscinas municipales. La maqueta de 1974 es anterior a su apertura.',author:'FOAT · Ayuntamiento de Vitoria-Gasteiz',url:refs.polidep[1],view:'vuelta',ref:'José Emilio Gómez Busto · Polideportivo de Mendizorrotza, más de medio siglo de historia en una pieza de parqué, p. 2',kind:'Vista aérea'};
  const snow=pa('99596-01','SCH-PC-24323','1954','Cervantes bajo la nieve','La doble alineación de árboles permite seguir el paseo incluso con nieve. En la maqueta se representa con hojas para comparar las épocas en condiciones similares.','walkway');
  const walk=pa('99703-01','SCH-PC-24523','1959','El paseo desde el Prado','La fotografía se tomó desde la capilla del Prado. Sirve de referencia para el arbolado y la sección del paseo. El encuadre se sitúa más cerca del campo.','walkway');
  const fair=pa('32642-02','SCH-PC-07334','1958','Las barracas en Cervantes','Las fiestas también ocupaban el entorno del campo. La imagen documenta una instalación temporal de 1958, ausente de la escena de 1955.',null);
  const swimming=pa('874880-01','ARB-PP-01197','1959 · aprox.','El Estadio, al otro lado','Los dos vasos pertenecen a la Sociedad Deportiva Estadio. La foto muestra la instalación recién inaugurada. El complejo municipal abrirá en 1976.','fundacion','Fondo Arbosa');
  const plan=pa('34558-01','SCH-PC-19184','Agosto de 1958','El proyecto del Estadio','Reproducción del plano de J. Guinea y E. Apraiz para la Caja Provincial de Ahorros. El documento es posterior a la maqueta de 1955. No representa las piscinas municipales.',null);
  archivo[1930]=[velo,archivo[1924][1],before,archivo[1924][0],archivo[1924][2]];
  return {1922:[prado,before,snow],1924:[archivo[1924][0],before,walk],1930:[velo,before,walk],1955:[mid,snow,north,fair,plan],1974:[foat,second,swimming,walk],1984:[track,foat,swimming],1993:[early,end,walk],1998:[end,archivo[1998][1],start],2001:[start,archivo[2001][2],swimming],2026:[now,walk,swimming,foat,archivo[2026][1]]}
})();


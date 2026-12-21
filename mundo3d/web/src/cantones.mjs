// Planimetría del callejero de la ciudad a pie (OSM). Los umbrales son
// fases de la maqueta, nunca una fecha documental de apertura.
export const sources = [
  [
    "Toponimia de Vitoria · Euskaltzaindia",
    "https://www.euskaltzaindia.eus/dok/iker_jagon_tegiak/72671-01.pdf",
  ],
  [
    "Vitoria medieval · Ayuntamiento, p. 9",
    "https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/04/52/80452.pdf#page=9",
  ],
  [
    "Los caños · Ayuntamiento, p. 4",
    "https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/07/57/80757.pdf#page=5",
  ],
  [
    "Caños del casco medieval · Ayuntamiento",
    "https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u3095ecd0_1574af2d488__7ded",
  ],
];
const rows = [
  [
    "soledad",
    "de la Soledad",
    "Bakardade kantoia",
    "Herrería · Zapatería · Correría",
    "Sube desde Herrería y cruza las calles de los oficios. Por aquí se acortaba el camino a la villa alta. El antiguo arco, con una imagen de la Soledad, se derribó en 1865.",
    "Errementari kaletik gora, lanbideen kaleak zeharkatu. Goiko hiribildura iristeko lasterbidea zen. 1865ean eraitsi zuten Bakardadeko Ama Birjinaren irudia zuen arkua.",
    "Desde aquí llego a la parte alta sin rodear la colina. Cuando el suelo está mojado hay que acortar el paso.",
  ],
  [
    "roque",
    "de San Roque",
    "San Roke kantoia",
    "Herrería · Zapatería · Correría",
    "Fíjate en lo poco que se abre el cielo entre los aleros. San Roque conserva la estrechez de los pasos antiguos. En el siglo XIX otros cantones se ensancharon para que entraran luz y aire.",
    "Begiratu teilatu hegalen arteko zeru zatiari. San Rokek antzinako estutasunari eutsi dio. XIX. mendean beste kantoi batzuk zabaldu zituzten argia eta airea sar zitezen.",
    "Si viene alguien con un bulto, dejo que pase. Aquí cuesta cruzarse de dos en dos.",
  ],
  [
    "carne",
    "de las Carnicerías",
    "Harategien kantoia",
    "Herrería · Zapatería · Correría",
    "El nombre recuerda el matadero y el mercado de carne de Correría. En 1527 aparece la denominación Carnicería Vieja. El cantón permitía repartir entre calles sin bajar al extremo de la manzana.",
    "Izenak hiltegia eta Hedegile kaleko haragi azoka gogorarazten ditu. 1527an Carnicería Vieja izena ageri da. Kantoiak banaketa errazten zuen etxadiari bira eman gabe.",
    "Con la cesta llena hago el camino de vuelta despacio. Arriba, las puertas dan a otra calle.",
  ],
  [
    "anorbin",
    "de Anorbín",
    "Anorbin kantoia",
    "Portal Oscuro · Herrería · Correría",
    "Al pie del cantón estaba el Portal Oscuro. Desde la Correría se bajaba a Herrería y después al exterior. En 1853 se construyeron escaleras para salvar el último desnivel.",
    "Behealdean Atari Iluna zegoen. Hedegile kaletik Errementari kalera eta handik kanpora jaisten zen. 1853an eskailerak egin zituzten azken malda gainditzeko.",
    "Busca la salida en el lado bajo de Herrería. Desde aquí se entiende por qué una misma cuesta tenía varios nombres.",
  ],
  [
    "seminario",
    "del Seminario Viejo",
    "Apaizgaitegi Zaharreko kantoia",
    "Herrería · Santa María",
    "Este paso une el entorno de la Fuente de los Patos con la plazuela de Santa María. El nombre del Seminario, oficializado en 1887, recuerda el edificio de enseñanza que tuvo al lado.",
    "Ahateen Iturriaren ingurua eta Santa Maria plazatxoa lotzen ditu. 1887an ofizialdu zen izenak alboko apaizgaitegia gogorarazten du.",
    "Bajo a la fuente con el cántaro vacío. Lo difícil es volver arriba sin derramar el agua.",
  ],
  [
    "marcos",
    "de San Marcos",
    "San Markos kantoia",
    "Cuchillería · Escuelas",
    "Desde Cuchillería se llegaba a la parte alta junto a Santa María. El tramo pertenecía a la tercera vecindad de Cuchillería. Los cantones ayudaban a delimitar estas comunidades de vecinos.",
    "Aiztogile kaletik Santa Maria ondoko goialdera iristen zen. Tartea Aiztogile kaleko hirugarren auzotegikoa zen. Kantoiek auzotegien mugak markatzen laguntzen zuten.",
    "Reconozco a los vecinos por el tramo en el que viven. Si sigues subiendo, ya verás las casas de lo alto.",
  ],
  [
    "ana",
    "de Santa Ana",
    "Santa Ana kantoia",
    "Pintorería · Cuchillería · Escuelas",
    "Cruza la ladera oriental entre San Vicente de Paúl y las Escuelas. En las manzanas entre Pintorería y Cuchillería discurrían los caños, paralelos a las calles y detrás de las casas.",
    "Ekialdeko malda zeharkatzen du Done Bikendi Paulokoaren eta Eskola kaleen artean. Pintore eta Aiztogile kaleen arteko etxadietan etxe atzeko isurbideak zeuden, kaleen paralelo.",
    "Al torcer la esquina verás las entradas a las casas. El agua usada salía por detrás, al interior de la manzana.",
  ],
  [
    "javier",
    "de San Francisco Javier",
    "San Frantzisko Xabierkoaren kantoia",
    "Nueva Dentro · Pintorería · Cuchillería",
    "Enlaza las calles de la ladera oriental con la parte alta. Al recibir su nombre en 1887, el recorrido descrito iba desde la Academia de Dibujo hasta Nueva Dentro.",
    "Ekialdeko maldako kaleak goialdearekin lotzen ditu. 1887an izena eman ziotenean, Marrazki Akademiatik Barnekale Berriraino zihoan.",
    "Mira hacia abajo antes de doblar la esquina. La pendiente permite ver cuánta altura hemos ganado.",
  ],
  [
    "maria",
    "de Santa María",
    "Santa Maria kantoia",
    "San Vicente de Paúl · Catedral",
    "El paso rodea la cabecera de Santa María. Se ha propuesto que allí estuvo una puerta de la muralla. Antes de recibir título propio, parte del recorrido pertenecía a la calle Chiquita.",
    "Bideak Santa Mariaren burualdea inguratzen du. Harresiaren ate bat han egon zitekeela uste da. Berezko izena hartu aurretik zati bat Txikita kalekoa zen.",
    "Sigue el muro y después vuelve la vista hacia la cuesta. Desde abajo cuesta hacerse una idea de la altura de la colina.",
  ],
];
const segments = [
  [
    [-137.59, 87.87],
    [-105.41, 83.83],
    [-98.15, 82.73],
    [-67.59, 76.54],
    [-60.52, 75.3],
    [-31.92, 70.27],
    [-6.88, 65.68],
    [1.41, 65.37],
  ],
  [
    [-120.58, 202.25],
    [-85.89, 189.78],
    [-83.12, 188.12],
    [-81.45, 187.87],
    [-73.2, 185.7],
  ],
  [
    [-127.98, -122.23],
    [-101.14, -114.8],
    [-69.05, -104.02],
    [-53, -96.05],
  ],
  [
    [-208, -10.99],
    [-187.49, -6.6],
    [-182.87, -4.69],
    [-178.38, -2.92],
    [-154.47, -1.1],
    [-143.57, -1.1],
    [-108.58, -4.34],
    [-73.58, -3.83],
  ],
  [
    [-90.58, -227.15],
    [-59.8, -216.64],
    [-27.44, -206.61],
  ],
  [
    [95.33, -138.72],
    [47.26, -125.2],
  ],
  [
    [208.61, -92.15],
    [158.82, -81.66],
    [116.7, -71.5],
    [61.32, -56.26],
  ],
  [
    [272.54, 6.78],
    [241.93, 12.4],
    [194.72, 21.61],
    [189.44, 21.61],
    [156.46, 27.85],
    [147.02, 31.19],
    [120.53, 40.76],
    [115.82, 42.21],
    [88.5, 49.57],
    [82.45, 51.05],
  ],
  [
    [137.84, -269.37],
    [100.33, -243.05],
    [64.84, -215.79],
    [62.2, -219.7],
    [-13.39, -189.42],
  ],
];
export const lanes = rows.map(([key, title, eu, cross, story, storyEu, voice], index) => {
  const points = segments[index],
    legs = [];
  let length = 0;
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1],
      [u, v] = points[j];
    const d = Math.hypot(u - x, v - z);
    legs.push({ x, z, dx: (u - x) / d, dz: (v - z) / d, start: length, end: length + d });
    length += d;
  }
  return {
    key,
    index,
    title: "Cantón " + title,
    eu,
    cross,
    story,
    storyEu,
    voice,
    points,
    length,
    legs,
    first: index < 5 ? 3 : 4,
  };
});
export function along(l, d, offset = 0) {
  d = Math.max(0, Math.min(l.length, d));
  const a = l.legs.find((k) => d <= k.end) ?? l.legs.at(-1),
    v = d - a.start;
  return [a.x + a.dx * v - a.dz * offset, a.z + a.dz * v + a.dx * offset, Math.atan2(a.dx, -a.dz)];
}
export function closestLane(x, z, year, limit = 4.2) {
  let hit = null;
  for (const lane of lanes) {
    if (year < lane.first) continue;
    for (const a of lane.legs) {
      let u = x - a.x,
        v = z - a.z,
        k = u * a.dx + v * a.dz;
      if (k < -0.75 || k > a.end - a.start + 0.75) continue;
      const distance = Math.abs(v * a.dx - u * a.dz);
      if (distance < limit) {
        hit = { lane, d: Math.max(0, Math.min(lane.length, a.start + k)), distance };
        limit = distance;
      }
    }
  }
  return hit;
}
export function periodNote(l, n, eu = false) {
  const tr = (a, b) => (eu ? b : a);
  if (n < l.first)
    return tr(
      "Trazado de referencia. Elige la primera época disponible para recorrerlo.",
      "Erreferentziazko ibilbidea. Hautatu lehen garaia bertatik ibiltzeko.",
    );
  if (l.key === "soledad" && n >= 7 && n <= 8)
    return tr(
      "El arco aún se alza sobre el paso. La forma y el lugar son aproximados.",
      "Arkua zutik dago oraindik. Forma eta kokapena gutxi gorabeherakoak dira.",
    );
  if (l.key === "soledad" && n >= 14)
    return tr(
      "En 2007 se incorporaron las rampas mecánicas. Prueba la subida junto a la cubierta.",
      "2007an arrapala mekanikoak jarri zituzten. Probatu estalki ondoko igoera.",
    );
  if (l.key === "anorbin" && n >= 9)
    return tr(
      "Al oeste, un tramo de escalones salva la pendiente.",
      "Mendebaldean, eskailera tarte batek malda gainditzen du.",
    );
  if (l.key === "carne" && n === 6)
    return tr(
      "La compra y el reparto dan vida a la cuesta.",
      "Erosketek eta banaketak bizia ematen diote aldapari.",
    );
  if (n < 9)
    return tr(
      "Nombre actual para orientarte. La anchura y el trazado antiguos son interpretativos.",
      "Gaurko izena, orientatzeko. Lehengo zabalera eta ibilbidea interpretatu egin dira.",
    );
  return tr(
    "Observa el desnivel entre las calles y la luz que llega al suelo.",
    "Begiratu kaleen arteko desnibelari eta zorura iristen den argiari.",
  );
}

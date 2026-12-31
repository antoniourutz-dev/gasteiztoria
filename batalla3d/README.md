# La batalla de Vitoria en 3D

Documental de la batalla del 21 de junio de 1813 sobre el terreno real, en castellano y euskera, y exploración libre del campo a cualquier hora.

- `guion.json`: capítulos y planos. Cada plano lleva su texto en los dos idiomas, la hora de la batalla (`hora`), la cámara y los rótulos.
- `pagina.html`, `fuentes.html`, `estilo.css`: la página. `{{castellano|euskera}}` guarda los dos idiomas juntos.
- `web/`: el motor. `ordenes.mjs` es el orden de batalla: dónde está cada unidad, en qué formación y si combate.
- `datos/`: relieve, suelo, árboles y ciudad ya preparados. En `datos/figuras`, soldados, caballos, cañones, cielos y materiales; en `datos/sonido`, los sonidos.
- `datos/personajes`: malla, ropa y rostro de los ocho personajes con nombre; se descargan cuando el relato los necesita. `datos/retratos`: sus retratos para «Quién es quién».
- `web/montaje.mjs`: qué se ve con cada frase (tomas, cámaras, quién sale y su rótulo). `web/quien.mjs`: nombres, papeles, biografías y lo que se juega en cada capítulo, en los dos idiomas.
- `figuras/`: cómo se hicieron las figuras, los árboles, los cielos y los sonidos (Python y Blender). No hace falta para publicar.
- `scripts/build_batalla.py` publica las dos páginas; `scripts/test_batalla.py` las comprueba.

## Locución del documental

La voz en castellano se reproduce únicamente en el modo documental. Está en el bucket privado `gasteiztoria-audio`, bajo `documentales/batalla-vitoria-1813/es/`. No se añade al catálogo de episodios ni se empaquetan los MP3 en la web. El reproductor usa el módulo común de firma y una lista propia de archivos permitidos. La política de Storage limita la firma a los nombres y versiones de este montaje.

`locucion-es.json` contiene una entrada por plano. `plano` es su duración sin la apertura de capítulo, `entrada` indica cuándo empieza la voz tras esa apertura y `segundos` es la duración del MP3. Cada par en `frases` marca el segundo de inicio dentro de la pista y el número de palabras del guion que deben leerse a partir de ahí. Al sustituir una toma, subir un archivo con nombre nuevo, autorizar su versión para la firma, revisar el texto y sus marcas, y ejecutar las pruebas antes de publicar. Mantener el montaje anterior hasta verificar la publicación.

La versión en euskera conserva su texto y comparte los tiempos sin reproducir el castellano. Si una pista falla, se muestran los subtítulos y la siguiente se intenta de forma independiente.

## Orientación durante el documental

En Capítulos se puede saltar a los tres mapas con voz en castellano (`#mapa-zadorra`, `#mapa-columnas` y `#mapa-flanco`). En cualquier plano, el botón Mapa, el localizador y la tecla M ponen en pausa el documental. Al cerrar el mapa se recuperan el instante y el estado de reproducción. En Ajustes se puede desactivar la guía sobre el terreno. Los tres mapas siguen formando parte del relato.

`web/campana.mjs` asocia cada plano con su fase de la batalla y los lugares que se señalan al comenzar cada frase. Las posiciones y maniobras son indicativas. `web/carta.mjs` dibuja el relieve con el norte arriba y la misma escala en ambos ejes. `web/orientacion.mjs` proyecta la guía en la vista 3D tras actualizar la cámara. El mapa en planta también funciona en la versión ilustrada.

Al modificar el montaje, conservar la correspondencia entre las marcas de voz y los focos de la guía. Cada plano de mapa lleva `carta`, un fotograma de reserva en `fondo` y el número de palabras de cada subtítulo en `palabrasEu`. Las flechas muestran el sentido del movimiento y los trazos con barras señalan las líneas de combate.

## Cámaras

`camara` tiene dos posiciones, la del principio y la del final del plano:

- `[x, z, alto, x, z, alto]`: cámara y punto al que mira, en metros. `x` hacia el este y `z` hacia el sur desde EPSG:25830 (526750, 4743800); `alto` sobre el suelo.
- `{"u": "robinson", "b": 1, "c": [34, -14, 2.2], "m": [-20, 4, 1.7]}`: respecto a una unidad (y uno de sus batallones), en metros hacia delante, a la derecha y de alto.
- `{"via": "salvatierra", "s": 700, …}`: respecto a un camino.

Tres marcas opcionales por plano: `sigue` hace que la cámara avance con la unidad; `filas` permite acercarse a menos de un metro de la gente; `"puente": 1` en cada posición apoya la cámara en el tablero de un puente.

Cerca de la tropa conviene que pasen pocos segundos de batalla; desde el aire pueden pasar muchos minutos.

## En primera persona

`PUESTOS`, en `web/dentro.mjs`, son los siete lugares: unidad, batallón, fila, sitio a lo ancho, hora de entrada y hacia dónde se mira. La cámara va en los ojos de un soldado de esa fila; al andar se separa de ella. Cada lugar tiene su enlace: `#dentro/puente`.

`web/sucesos.mjs` calcula cuándo dispara cada sección y cada pieza con la misma cuenta que la tarjeta gráfica, y `web/sonido.mjs` lo hace sonar con la distancia: el estampido llega más tarde y más apagado cuanto más lejos.

## Qué es seguro y qué no

Documentados: orden de batalla, efectivos, lugares, secuencia y bajas. Las horas son solares y aproximadas, porque las fuentes difieren hasta en una hora; se sigue sobre todo a E. Larreina, «El fin de la aventura». Los caminos entre dos posiciones conocidas, los cultivos, las alturas de las casas y el tiempo hora a hora son estimaciones.

## Rehacer los datos

Hacen falta el vuelo de 1956-57 y el relieve de geoEuskadi, Terrain Tiles, el Catastro de Álava y Overture. En una carpeta de trabajo, por este orden: `ciudad.mjs`, `relieve.py`, `suelo.py`, `empaquetar.py`. Cada archivo explica qué lee. No hace falta para publicar.

## Fotografía y montaje

Las aperturas ilustradas de cada capítulo están en `datos/actos/<id del capítulo>.webp`. Los insertos se indican con `inserto` en el guion. Son recreaciones artísticas generadas con IA y se identifican en pantalla y en el apartado de fuentes. La cámara 3D admite `foco` con dos distancias en metros y `encuadreVertical` con dos desplazamientos horizontales relativos a la distancia de la mirada.

Si el dispositivo no admite WebGL 2 o se interrumpe el contexto gráfico, la versión ilustrada conserva la línea de tiempo, los capítulos y los subtítulos. Al añadir o cambiar un plano hay que revisar su fotograma en `datos/planos/<id del plano>.webp`. Se captura el lienzo 3D sin rótulos ni interfaz a 1280 × 720, con la cámara ya en movimiento y el terreno cargado. La exploración libre necesita WebGL 2.

Tras instalar las dependencias de `laboratorio3d` con `npm ci`, ejecutar desde la raíz `python3 scripts/test_batalla.py`. Todo el material ajeno de figuras y sonido es CC0 (MakeHuman, Quaternius, Poly Haven y OpenGameArt). Se verifican también las imágenes publicadas y que los subtítulos reproduzcan todo el texto de cada idioma en el orden previsto.

## Personajes

`figuras/personajes.py <id> <carpeta>` modela y viste, `personajes_texturas.py` pinta, `personajes_exportar.py` escribe `datos/personajes` y `retratos.py` hace el retrato. Los rasgos están en `rostros.py` y la ropa, en la tabla `ROPA` de `personajes.py`. Las capas de ropa están a milímetros: a varios kilómetros del origen, la posición en 32 bits las cruza, y por eso se dibujan respecto a la cámara.

El texto en euskera va frase a frase con la voz en castellano: `palabrasEu` dice cuántas palabras corresponden a cada una. Si cambia una frase, hay que cambiar también esa cuenta.

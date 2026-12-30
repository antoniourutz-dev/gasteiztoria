# Gasteiztoria · Ciudad 3D

Un solo motor WebGL 2 sirve dos páginas:

- `/3d`, el atlas de 15 épocas, con edificios medidos, terreno con montes, sol, noche y comparación. La página está en `dist/3d.html` y su escena en `web/ciudad.mjs`. La antigua `/ciudad-3d` redirige aquí.
- «El Casco Viejo, siglo a siglo» (`modelos3d/casco/`), con el año como variable continua. Su escena está en `web/casco.mjs`.

| Archivo de `web/` | Función |
| --- | --- |
| `nucleo.mjs` | Renderizador, materiales, sombras y árboles comunes |
| `marco.mjs` | Paso entre el encuadre del atlas y el métrico. Trazado de la muralla |
| `epocas.mjs` | Generador de las 15 épocas, en un Web Worker (`obrador.mjs`) |
| `obra.mjs` | Piezas de construcción con fecha: muros con huecos, bóvedas, pilares, cubiertas |
| `santamaria.mjs` | La catedral por fases. Se usa en las dos páginas |
| `casas.mjs` | Aldea, casas sucesivas de cada parcela, murallas, conventos y calles |
| `suelo.mjs`, `relieve.mjs` | Malla del terreno y lectura de `relieve.bin` |
| `piel.mjs` | Materiales: teja, muros, entramado, paja, campo, agua, aire y revelado de la imagen |
| `arbolado.mjs` | Árboles de una sola lámina, que cambia según desde dónde se mira |
| `traza.mjs` | Pinta desde arriba calles, solares, huertas y río para que el suelo los mezcle |
| `entorno.mjs` | Edificios del catastro fuera del centro y edificios desaparecidos |
| `realismo.mjs` | «Más realismo»: suma de tomas con la vista quieta |

Cada vértice con fecha lleva `vida` (inicio, fin y desaparición de la obra, en décimas de año) y `cota` (altura inicial y final, en decímetros). La GPU recibe solo el año y decide qué se ve y hasta dónde ha crecido. Mover la línea de tiempo no rehace geometría.

`relieve.py` regenera `relieve.bin` con Terrain Tiles (EU-DEM, Copernicus). Las pruebas físicas en móvil y Safari siguen abiertas.

## Integración web

El paso final de `scripts/publish_site.sh` instala las versiones bloqueadas de Node y ejecuta `scripts/build_city.py` después de `build_world.py`. El empaquetado valida la geometría, los 33 pares de fichas y la posición de las 17 paradas. Copia solo los recursos de ejecución bajo un prefijo derivado del contenido. Las versiones históricas reutilizan el modelo actual. El archivo, los capítulos y la cámara de calle se abren a petición. Para las rutas de escucha se usa el catálogo filtrado del paseo. El cliente no recibe los guiones ni incorpora ficheros de audio al paquete.

Para probar localmente desde la raíz en un directorio de salida nuevo, antes del cambio de nombre de la portada vasca y sin el almacenamiento editorial de producción, ejecutar en orden

```sh
npm ci --prefix laboratorio3d --include=dev --ignore-scripts --no-fund --no-audit
python3 scripts/build_local.py site-output
python3 scripts/build_world.py site-output
python3 scripts/build_city.py site-output
```

Usar un servidor con rutas limpias. Revisar `/3d` y la página del Casco Viejo en ambas lenguas, los enlaces antiguos `/3d?desde=ciudad&view=ensanche&year=1932`, el sol, la noche y las fichas.

Para revertir la incorporación, restaurar la versión de producción anterior en Vercel o revertir la integración completa.

[Pruebas de los dos barrios](PANORAMA.md) · [Auditoría y atribuciones](AUDITORIA.md) · [Muestras y mediciones del piloto inicial](CONTROL.md)

## Probar con Node 22 o 24 y Python 3.12

Desde la raíz del repositorio, sin credenciales ni consultas al catastro durante la construcción web.

```sh
npm ci --prefix laboratorio3d --ignore-scripts --no-audit --no-fund
sh laboratorio3d/build.sh laboratorio3d/salida/visor
node laboratorio3d/verificar.mjs laboratorio3d/salida/visor/tiles
(cd laboratorio3d/salida/visor/tiles && sha256sum -c ../../../salida.sha256)
```

## Volver a calcular las fuentes

Ejecutar dentro de `laboratorio3d`. Usar un directorio de trabajo limpio y conservar la primera carpeta raw intacta. Las APIs y los ficheros de actualidad cambian. Para repetir la edición exacta, comparar las firmas y usar la misma instantánea, incluidas las páginas WFS, los rangos de Overture, los vuelos de referencia y el inventario de árboles. Si un servicio actualiza su contenido, conservar por separado la nueva descarga y volver a auditar. El derivado versionado permite regenerar las mallas aunque se retire la fuente original.

```sh
cd laboratorio3d
python3.12 -m venv /tmp/gasteiz-piloto
. /tmp/gasteiz-piloto/bin/activate
pip install -r requirements.txt
python fuentes.py
python partes.py
python vuelos.py
python preparar.py
sha256sum -c fuentes.sha256
python comprobar.py
cmp muestra.json salida/muestra.json
cmp reserva.json salida/reserva.json
python contraste.py
python ensanche.py
cmp ciudad.deflate64 salida/ciudad.deflate64
node teselas.mjs salida/control salida/ciudad.deflate64
node verificar.mjs salida/control
(cd salida/control && sha256sum -c ../../salida.sha256)
```

La serie de comprobación del Ensanche pide imágenes de los diez portales a la web foral. Los originales quedan fuera del repositorio. La disponibilidad futura de estas imágenes y la de los servicios del contraste OSM y Overture son independientes de la compilación web. Las fichas PERI se leen desde los paquetes del paseo. Las ubicaciones de las muestras y las imágenes de vuelo están en EPSG:25830. Para el píxel de cada centro se usan las expresiones `2*(x-526250)` y `2*(4744600-y)`. Las dos últimas columnas numéricas previas a los indicadores LiDAR de las muestras contienen X e Y.

## Materiales, campo y árboles

```sh
python3 piel.py            # teja, piedra, cal, madera, paja, tierra… en `piel/color` y `piel/relieve`
python3 arboleda.py        # ocho especies, desde cuatro alturas y cuatro lados
python3 paisaje.py         # el campo antes de 1965 y `campo.bin`, con caminos y árboles
python3 campo.py CARPETA_2025 CARPETA_1991     # el campo de 1977 en adelante
```

Las casas anteriores a 1888 no llevan dibujada cada ventana como geometría: cada pared guarda su posición, sus plantas y su tipo (mampostería, entramado, cal con balcones, choza o sillería), y el sombreado pinta lo demás. Son tipos de cada época, no el aspecto de una casa concreta. La forma de las parcelas del campo es la del vuelo de 1956-57; el monte y el pasto de cada siglo son una hipótesis.

## Edificios desaparecidos, árboles y color de los vuelos

```sh
python3 reconocer.py       # explica sus cinco pasos: bajar, preparar, aprender (dos fases) y aplicar
python3 perdidos.py CARPETA                    # perdidos.bin y arbolado.bin
python3 tinte.py CARPETA                       # piel/tinte-AÑO.webp
```

El catastro solo recoge lo que sigue en pie. `reconocer.py` entrena una red pequeña con la propia Vitoria y busca en los vuelos de 1932, 1945, 1956, 1958, 1968, 1977 y 1991 tejados que el catastro no tiene. `perdidos.py` los encuadra en rectángulos y anota en qué épocas se ven. Es un reconocimiento automático y sin revisar uno a uno: puede inventar algún edificio, saltarse otros o juntar varios. La altura se calcula por parecido con los que siguen en pie. La ficha de cada uno lo dice.

## Más realismo

De entrada la ciudad va en modo ligero. Con «Más realismo», al parar la cámara `realismo.mjs` suma 56 tomas (18 en el móvil) de la misma vista. En cada una el sol ocupa otro punto de su disco y el cielo alumbra desde otro lado: salen penumbras y rincones en sombra. Al moverse se apaga, así que la agilidad es la misma.

## El resto de la ciudad

`entorno.py` prepara los edificios que quedan fuera del Casco y el Ensanche. Son todos los del municipio, 21.968. Necesita un directorio con `BU_25830_GML.zip` de GeoAraba, las hojas `mds_112_*` (2012) y `mdt_112_*` (2017) de geoEuskadi, de 1 m, y `mds2026.i16`, que sale de la malla de 2026. Requiere lo que indica `requirements.txt`.

```sh
node mds2026.mjs teselas-L4 fotogrametria.json directorio-de-datos/mds2026.i16
python3 entorno.py directorio-de-datos   # escribe entorno.bin
node probar.mjs
```

- La altura es la de la malla de 2026 sobre el terreno de 2017. Si falta, la del LiDAR de 2012. En los pueblos que quedan fuera de la malla se calcula con 3,1 m por planta. La ficha de cada edificio dice cuál se ha usado.
- Una planta se parte por los saltos de altura de más de 1,8 m. Los bajos, las torres y los patios salen como cuerpos distintos. Los cortes son paralelos al edificio, con una precisión de 1 m.
- Contraste: en 9.103 edificios de un solo cuerpo, la diferencia entre la malla de 2026 y el LiDAR de 2012 es de 0,2 m en la mediana y de 0,7 m en el percentil 90.
- Cada zona de 700 m es una malla con los edificios ordenados por año. Cambiar de época solo cambia cuántos triángulos se dibujan. Las ventanas las dibuja el sombreado y son de ambiente.
- La Catedral Nueva se dibuja aparte (`web/catedralnueva.mjs`), por fases de obra.

## Agilidad

Desde 1932 la página se abre con la foto real. La ciudad dibujada, más ligera, queda a un toque y se recuerda. El globo empieza siempre con la foto.

- `web/entorno.mjs` guarda cuatro niveles de detalle por zona en un solo índice, sin repetir vértices. `web/ciudad.mjs` elige el nivel por los metros que caben en un píxel: lo que se quita no llega a verse.
- `web/suelo.mjs` da dos detalles del terreno sobre los mismos nodos, y `aclarar` reduce los árboles de lejos.
- `dist/3d.html` lleva la cámara en un solo bucle (`paso`): inercia, zoom, teclas y viajes. `ritmo` ajusta los puntos que se dibujan al moverse a lo que aguante cada equipo, y la imagen nítida espera a soltar.

- `partir.mjs` añade a las teselas L6 de la foto un segundo índice, con menos de la mitad de los triángulos, para cuando un píxel abarca más de seis metros.
- Con la cámara en marcha no se rehacen ni las sombras ni los recuadros del suelo mientras valgan los que hay. Era lo que más costaba.

Foto de 2025 en 390 × 700, al desplazarse: de unos 1.600.000 triángulos por imagen, con sus sombras, a 404.000. Ciudad dibujada de 2025 en 390 × 700, sin tarjeta gráfica: de 894.000 a 427.000 triángulos y de 186 a 94 órdenes de dibujo. El objetivo de 300.000 triángulos aún no se cumple.

## La malla fotográfica de 2026

geoEuskadi publica Vitoria-Gasteiz como 3D Tiles en `3d_tiles_VITORIA_2026`. `web/foto3d.mjs` elige las teselas que hacen falta para cada mirada, con un tope de memoria. Las que más se usan van con la web, en `malla/`, comprimidas: el nivel más lejano (L6) de toda la ciudad, L4 donde hay edificios y L3 en el Casco y el Ensanche. Solo lo más cercano y las afueras se piden al servicio, así que la ciudad se ve aunque no responda.

```sh
python3 fotogrametria.py directorio-de-datos     # índice de L6 a L2 y descarga de las teselas propias
npm install --no-save ktx2-encoder@0.6.0
node fotogrametria.mjs directorio-de-datos       # malla/<número en el índice>.bin; admite repartir el trabajo
```

- La geometría va en enteros con meshopt y la imagen en KTX2 (ETC1S). Una tesela L4 pasa de unos 700 KB a unos 220, y en la tarjeta gráfica ocupa entre cuatro y ocho veces menos, porque no hace falta descomprimirla. El navegador la adapta a cada tarjeta en un Web Worker con el transcodificador de Basis Universal que trae three.js.
- El servicio oficial contesta por HTTP/1.1, con la geometría sin comprimir. Por eso conviene pedirle lo menos posible.
- En 2025 la malla tapa todo el suelo, y la fotografía aérea de `web/tapiz.mjs` solo se pide si la malla tarda más de veinte segundos.

`partir.mjs` copia las teselas al compilar. La malla solo se usa en 2025. En las épocas anteriores, recortarla por edificios dejaba trozos deformados, así que se dibujan los volúmenes del catastro y los desaparecidos. La malla se tomó desde el aire: a pie de calle se deforma.

## Las calles y el suelo

`plano.py` escribe `plano.bin`, con calles, calzadas, parques, pistas y agua, y `rotulos.json`, con los nombres de 858 calles y 86 barrios. La calle es el espacio que el catastro deja entre parcelas. Los ejes y los nombres son de OpenStreetMap, a través de Overture Maps. La época de una calle es una estimación: la de los edificios que dan a ella. Un barrio aparece cuando existía una cuarta parte de los edificios de su alrededor; las aldeas, desde 1256.

`web/tapiz.mjs` compone el suelo en tres recuadros centrados en la vista: la ortofoto de cada época, pedida a geoEuskadi con el detalle que cabe en pantalla, y las calles dibujadas encima. `web/color.mjs` da color a los vuelos en blanco y negro con lo que calcula `tinte.py` al compararlos con la ortofoto en color de 2012. Es una estimación, no el color real.

## Datos y geometría

- La preparación espacial está automatizada en Python con GEOS, PROJ y GDAL. La evaluación por barrio se realiza sobre geometrías en ETRS89 zona 30N. Cada parte se intersecta con la superficie restante de su edificio. Se conservan huecos y se simplifican bordes a 12 cm. Las piezas menores de 2 m² y residuos de tolerancia geométrica pueden fundirse en la envolvente o desaparecer. No se pierde ninguna referencia de edificio.
- El punto de cota de cada parte toma el MDT de 1 m. La altura es P95 de puntos de edificio sobre el MDT local o la regla de plantas. Se cuestionan mezclas de medianeras al detectar una cola alta incompatible con el número de plantas. La malla general muestrea el MDT cada 12,5 m. No equivale a una malla urbana de aceras. No hay cotas históricas.
- `ciudad.deflate64` contiene JSON comprimido con zlib y codificado en base64. El generador, el visor, los atributos originales y los modelos están separados. Cada fila contiene referencia, tesela, año, indicador del Ensanche, uso y partes. Cada parte conserva anillos XZ, cota, altura, subida a cumbrera, dirección, origen de altura, clase, plantas, rótulo, dispersión, número de retornos y enlace PERI opcional. Se trabaja en decímetros respecto a 526750 E, 4743800 N y 510 m de altitud, con Z hacia el sur. La orientación se expresa en diezmilésimas de radián.
- Las cubiertas se triangulan con agujeros y se parten por el eje de cumbrera, determinado por el rectángulo mínimo. Las clases complejas se reducen a un tejado simplificado por parte. No se deduce el material real de cada tejado a partir del color. La paleta de prueba está declarada en teselas.mjs. Ventanas, pendiente y dimensión de copa son interpretaciones.
- Las piezas permanecen completas en teselas de 350 m. GLB 2.0, una primitiva por tesela, posiciones cuantizadas a 1/32 m, RGBA lineal y EXT_meshopt_compression. Los identificadores y sus rangos de triángulos están en mesh.extras.partes. El visor separa el color del búfer intercalado para la selección. Los árboles usan instancias compartidas en dos grupos. El procesado sigue la misma convención espacial en todas las épocas.
- El manifiesto de salida `tiles/index.json` incluye entradas, emitidos, exclusiones por año, partes, triángulos, cajas, bytes y SHA-256 por sector. Una combinación vacía tiene registro y carece de GLB de edificios. Los originales de vuelo se consultan aparte. 
- El atlas histórico requiere revisión documental por parcela antes de darle validez de reconstrucción. Las fechas del catastro por sí solas no prueban continuidad ni la ausencia de edificios antiguos. Los edificios desaparecidos y los árboles de 1932 a 1991 salen de los vuelos, con las reservas de arriba. La lectura temporal es una hipótesis explícita.

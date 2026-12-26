# Gasteiztoria · La almendra

La entrada en `/3d?lang=es` o `/3d?lang=eu` conserva el atlas como vista inicial. La experiencia a pie está en castellano. El motor peatonal se importa al pulsar «A pie». El atlas y el paseo comparten documento, audio de la visita y controles de la ruta.

## Desarrollo

Desde la raíz, para preparar una copia local del visor sin regenerar las otras secciones del portal, usa un directorio temporal.

```sh
out=$(mktemp -d)
cp -R dist/city dist/3d.html dist/3d-view.css dist/favicon.svg dist/3d-data-v1.js dist/3d-assets dist/fonts dist/tokens.css dist/global-search.js dist/evidence.js dist/sw.js "$out/"
python3 scripts/build_world.py "$out"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$out"
```

Abre `http://127.0.0.1:8080/3d.html?lang=es`. Para probar la navegación general, genera el sitio completo con `sh scripts/publish_site.sh` y sirve `site-output`. Los cambios se hacen en los archivos fuente. El proceso de publicación combina los módulos en el orden de `engine/order.json`, comprueba las huellas SHA-256 de los ZIP de recursos de `packs/` y les asigna una ruta versionada. `dist/3d.html` contiene la interfaz de comunicación con el atlas. La sección peatonal de `web/paseo.html` se inserta en la compilación.

## Editar la visita

- `web/data/almendra.json` conserva la presentación, los guiones y los diez destinos del recorrido. Las coordenadas y los encuadres son los del atlas. En `web/app.mjs`, cada pista avanza cuando se recibe el evento de fin de audio. El reproductor usa la duración real del archivo. Los desplazamientos de cámara se calculan aparte.
- `engine/start.js` define las posiciones transitables y la orientación de la cámara. El modelo de calle tiene una geometría distinta. La línea del tiempo peatonal incluye 1911 entre 1888 y 1932.
- `engine/ensanche.js` contiene dos escenas interpretativas acotadas para la calle de la Estación y la Catedral Nueva. Se accede a ellas por la ruta. La visita respeta el modo elegido. En el atlas la cámara se eleva, cambia de época y se aproxima al destino. En la calle se encadenan las dos escenas mediante un fundido. La cámara de seguimiento recorre unos metros solo si hay paso libre y se detiene al recibir entrada manual. El modo de movimiento reducido desactiva estas animaciones. El traslado entre áreas aisladas no simula un paseo continuo.
- `web/src/voice.mjs` resuelve nombres de pista contra copias de escucha autorizadas en Supabase Storage. Utiliza una clave publicable y solicita enlaces de duración limitada. Las pistas de distribución se pueden escuchar públicamente. Los originales permanecen en rutas privadas. Para incorporar otra pista hay que subir y verificar su copia, permitir su nombre exacto en la política de lectura y registrar el nombre aquí. No se incluyen originales, claves de servicio ni enlaces firmados en Git.

## Fichas y épocas

Hay 817 fichas PERI de 2006. En 805 se cuenta con foto y alzado. La localización está propuesta para 778 portales sobre 566 contornos, con 12 correspondencias dudosas y 39 fichas adicionales sin ubicar. La galería permite observar todos los modelos por separado. Los contornos, las alturas, las fases de ocupación y el mapa de 1848 orientan la reconstrucción. Las fotos recientes no prueban el aspecto de la casa medieval.

Se conservan 50 composiciones individualizadas de la primera versión. Otras cien lecturas están en `tools/alzados.tsv`. Las 667 fichas restantes se desglosan en `tools/lecturas.tsv` por dirección, altura, tipos de hueco y acabado. En este último grupo hay 591 lecturas de ambas fuentes, 34 interpretaciones ambiguas, 30 lecturas parciales, 10 fotos sin dibujo y 2 dibujos sin foto. Un guion indica información ausente. Si no se distingue el frente, el visor muestra una aproximación por analogía. La forma de la casa en el visor y su ajuste al contorno de calle pueden diferir. Para actualizar `web/data/survey.json`, ejecutar `python3 mundo3d/tools/survey.py` con Pillow y NumPy instalados. Las estimaciones de color, zócalo, líneas horizontales y posibles vanos se guardan por separado de las lecturas manuales. Un dato detectado puede descartarse por geometría incompatible. Los materiales, relieves, carpinterías, comercio, ropa y personajes son interpretaciones.

En `web/app.mjs`, `archiveStops` relaciona las paradas con imágenes del catálogo de la ciudad. Cada foto conserva la fecha de la toma y la signatura, aunque la escena corresponda a otro siglo. Santa María, el frente principal de la Plaza Nueva y los miradores de la calle de la Estación se inspiran en las vistas ES.01059.ATHA.GUE.CD.15981, ES.01059.AHPA.POS.02756 y ES.01059.AHPA.POS.02768.

### Desde el archivo hasta la calle

En cada ficha situada se pueden comparar dos de siete documentos con el mismo encuadre. El perfil actual y el punto de referencia se dibujan encima de los originales. Su posición es orientativa. Los planos y vuelos ayudan a interpretar la calle y la manzana. La sucesión de huecos procede del alzado, cuando es legible. Las escenas anteriores a 1812 usan soluciones de época y monumentos específicos.

- `/3d?lang=es&foto=correria-14` muestra la casa de los Corcuera. La vista lateral se interpreta a partir de ES.01059.ATHA.SCH.PC.23326 del 28 de marzo de 1959. Las cotas del escudo, escalinata y huecos son aproximadas.
- `/3d?lang=es&foto=tienda-34816` abre Ultramarinos Ochoa. La esquina es conocida, la asociación con el frente del 57 es una propuesta. En la escena de 1956 se reutilizan dos recortes de los cristales de ES.01059.ATHA.SCH.PC.20281-20283 del 3 de octubre de 1955. Proceden del mismo recurso local y conservan la licencia CC BY-NC-SA 4.0 de Photo Araba. La ficha de archivo incluye autor y enlace al original.

### Movimiento

El panel Personaje ofrece una prueba de paso, carrera y saludo. El paseo comparte los cálculos de apoyo, rodilla y codo con los vecinos. El paso depende de la distancia y la talla. Los seis retratos usan pesos faciales calculados localmente. Los gestos son animaciones de interpretación y no están sincronizados con grabaciones.

Con el servidor de desarrollo abierto en el puerto 8080, ejecutar `node mundo3d/tools/reconstruccion.cjs` con Playwright y Chromium para comprobar las mallas, las 96 combinaciones de personaje y época, los planos y los controles. Usar `node mundo3d/tools/cantones.cjs` para comprobar los recorridos. Se pueden indicar `PORT` y `CHROMIUM_PATH`.

### Guía del atlas

El marcador representa a Martín en azul noche y usa ocho variantes de vestuario del modelo del paseo. Para volver a renderizarlo tras un cambio de geometría, iniciar el servidor local de desarrollo y ejecutar `node mundo3d/tools/marker.cjs` con Playwright y Chromium disponibles. Volver a compilar el mundo tras generar la lámina. Cada fila contiene la postura de reposo y ocho fases del paso. El atlas solo descarga esta lámina cuando muestra al guía.

## Comprobar un cambio

1. Abrir la portada en los dos idiomas, entrar en 3D y comprobar que el visor sigue permitiendo comparar épocas y consultar las fuentes.
2. Iniciar el freetour, avanzar y retroceder en el audio, abrir el índice de paradas y consultar la fotografía de una parada. La presentación aérea empieza en 2025 y desemboca en el siglo IX. Si se empieza a pie, la presentación se escucha en la aldea. Probar también el reproductor plegado y las vistas de archivo del botón Leer.
3. En cada parada, comprobar la vista a pie, la posibilidad de caminar y la continuidad de la voz. Al salir a pie se recupera el control libre. Al salir del mapa se recupera la época en curso.
4. Escuchar un episodio de la audioguía y un paseo breve desde el mundo a pie. Regresar al atlas durante un episodio y comprobar que el reproductor conserva el audio y la posición. Al elegir otra visita narrada debe sonar una sola pista.
5. Con la red desactivada después de cargar la ruta, comprobar que el reproductor permite reintentar la conexión. La publicación excluye los textos de las locuciones y conserva solo las marcas de tiempo de las escenas.

## Cantones y archivo sobre la maqueta

El selector del mapa y el recorrido a pie comparten los trazados en `web/src/cantones.mjs`. Cada polilínea está ordenada de abajo arriba. Son tramos de paseo que siguen el callejero del modelo y evitan obstáculos. Las longitudes se calculan sobre esos tramos y los nombres son los de referencia actuales. La primera fase disponible en cada ladera describe la expansión de la maqueta. No fecha la apertura de cada cantón. La documentación se enlaza en la ficha peatonal.

`engine/lanes.js` sitúa las obras de interpretación, comprueba los movimientos y ajusta la marcha al desnivel. `engine/neighbours.js` asigna trayectos y tareas de ficción a los vecinos. El paso por San Roque solo admite peatones y caballos. El tramo de escaleras de Anorbín queda reservado a peatones. El modelo representa el arco de la Soledad en 1812 y 1848 y las rampas en 2025.

`web/src/discover.mjs` usa la matriz inversa de `city.json` para situar los recorridos. Al cambiar de plano, comprueba ambos sistemas de coordenadas. El catálogo de fotos se pide al abrir la pestaña. La cámara apunta al anclaje aproximado del archivo, no al punto exacto donde estuvo el fotógrafo. El año de la maqueta y el de la foto se muestran por separado. La lista `visits` enlaza fotos con zonas accesibles en la época seleccionada. No se descargan todas las imágenes de antemano.

Las maquetas del quiosco de la Plaza Nueva, sus puestos, los andenes y el quiosco de La Florida se inspiran en las fichas `plaza-nueva`, `plaza-nueva-mercado-1970`, `andenes-estacion-norte-1951-59` y `florida-quiosco-1909` del catálogo local. Son interpretaciones de escala, geometría y fecha, no levantamientos.

Para abrir una ficha directamente usa `/3d?lang=es&era=1812&canton=soledad` o `/3d?lang=es&foto=plaza-nueva`. Prueba la subida, la bajada, el control manual, la vuelta al mismo cantón, el selector de idioma y el enlace Inicio en las tres vistas. Con Playwright disponible, `node mundo3d/tools/cantones.cjs` comprueba la geometría y ambos sentidos en las fases del modelo peatonal del servidor de desarrollo.

## La ciudad que se defendía

La segunda visita se abre en `/3d?lang=es&tour=defensa` o desde Freetours en el paseo. En `web/data/defensa.json` hay una introducción y siete paradas. Se conservan las coordenadas, las distancias de cámara, los guiones y la secuencia de épocas de la documentación. La escena de 1181 sirve de referencia para el asedio de 1199. El atlas muestra un trayecto orientativo entre las paradas sobre la red de calles. No se conoce el itinerario histórico exacto. En el paseo se enlazan las escenas con un fundido y una aproximación corta por suelo libre, sin cambiar al atlas. Se puede omitir la aproximación mediante el ajuste de movimiento reducido del dispositivo.

La escena del jardín interpreta un tramo occidental junto a Correría. La arquería alude a la intervención del siglo XX. El [Ayuntamiento de Vitoria-Gasteiz](https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u_3033fbb5_15a1c2d0be6__7e4d) distingue ese trabajo del mirador de madera de Villa Suso. Esta maqueta no reproduce los trescientos metros del recorrido ni data la muralla a partir de los arcos.

## Captura de movimiento y luces

La fase avanza con los metros recorridos. Dos ciclos de 48 muestras animan la marcha y la carrera del protagonista. Los peatones comparten la marcha, con sus propias proporciones, velocidad y gestos de oficio. La cinemática inversa mantiene el apoyo del calzado en las pendientes. El salto, las interacciones y los gestos faciales siguen siendo animaciones procedimentales.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Se han usado las tomas 02_01 y 02_03 de CMU Graphics Lab en la [conversión BVH de Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871/data/002). Para rehacer el módulo con NumPy y SciPy, ejecuta `python3 mundo3d/tools/mocap.py /ruta/a/002`. Las muestras se expresan en milímetros y milirradianes.

En Luz y clima se alternan Automática, Realista y Clásica. La luz realista necesita WebGL 2 y se ocupa de los exteriores a cualquier hora y con cualquier tiempo. Está repartida así:

- `engine/shaders.js` contiene los sombreadores: atmósfera con dispersión de Rayleigh y Mie, nubes, estrellas, luna, materiales Cook–Torrance, sombra solar en tres cascadas con penumbra variable, ventanas con cortinas y luz, suelo mojado con charcos y reflejos, nieve, hierba, lluvia, oclusión ambiental, resplandor y exposición automática con curva AgX.
- `engine/sunlight.js` prepara las texturas, descarta los bloques fuera del encuadre y ordena las pasadas. El relieve y la rugosidad se estiman a partir del color. No hay trazado de rayos ni calibración fotométrica de cada material.
- `engine/horizon.js` guarda el perfil de los montes que rodean la Llanada, calculado por `horizonte.py` desde el centro del Casco. No incluye los edificios actuales.
- `engine/climate.js` y el módulo WebAssembly siguen siendo el motor clásico. Se usa en las habitaciones, en el taller de personajes y en equipos sin tarjeta gráfica.

Las superficies se guardan como imágenes comprimidas en `surfaceStore`. El motor clásico hace su copia, de 1,4 MB cada una, la primera vez que dibuja (`wakeClassic`). Mientras se pasea, el atlas suelta su lienzo con `dormir` y lo rehace al volver. El código fuente de `world.wasm` no está en este repositorio.

`?luz=pbr` fuerza la luz realista y `?calidad=alta|baja|prueba` fija la calidad. Sin ese parámetro, `keepPace` en `engine/immersion.js` ajusta la resolución para mantener el ritmo de imágenes. `?prueba=1` expone `window.PASEO` y `window.GLOBO` para las pruebas.

## Fachadas, iglesias y suelo reales

La malla fotográfica de 2026 de geoEuskadi se ve bien desde el aire y deformada a pie de calle. Por eso el paseo no la dibuja: la usa para medir.

- `tools/fachadas.py` endereza la malla sobre cada cara a la calle del plano, a 5 cm por píxel, quita la luz del día del vuelo y mide el alero, la línea del bajo, los miradores y los balcones. De 4.082 caras acepta 2.897; rechaza las medianeras y las que tienen huecos grandes sin fotografiar, que dibuja el motor. `tools/hitos.py` recorta con su volumen Santa María, San Miguel, San Vicente y San Pedro. `tools/suelo.py` saca el suelo de la ortofoto verdadera de 2025 y, en `suelo-clases.webp`, la distancia a cada calzada y a cada césped del plano de `laboratorio3d` (OpenStreetMap a través de Overture): con ella el sombreador dibuja asfalto, bordillo y hierba nítidos.
- `sh mundo3d/tools/fachadas.sh` repite todo el proceso. Después de cambiarlo, volver a compilar.
- `engine/real-facades.js` lo dibuja. Los bajos a menos de 58 m y las calles de menos de 8,5 m los construye el motor, con el color y la altura medidos, porque desde el aire esas zonas no se ven bien.
- Las imágenes tienen una copia a media resolución para el móvil (`-m.webp`). Al volver a la vista aérea se sueltan de la memoria.
- Desde 1888 los edificios que ya existían llevan su fachada de hoy. Cada iglesia aparece desde que tuvo su torre actual (`REAL_CHURCH`).
- `tools/alrededores.py` completa la ciudad con `laboratorio3d/entorno.bin`. En `cercanos.json` van los 687 edificios que faltaban donde se puede andar y la época de construcción de 209 del plano; en `alrededores.bin`, las paredes, cubiertas, suelo y árboles que se ven hasta 7 km. Cada edificio aparece desde la época de su año en el catastro; los derribados antes de hoy no constan y faltan. Dentro del Casco ese año suele ser el de la rehabilitación, así que ahí no se usa.
- `engine/outskirts.js` dibuja ese fondo y `engine/blocks.js` los bajos de los bloques recientes: escaparates con interior calculado en el sombreador, portales, persianas y garajes.
- `?sinfotos` enseña el paseo sin estos datos, para comparar.
- La autoría «Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi» se ve en pantalla mientras se usan (`#wCredit`).

## Presencia a pie

- El paseo empieza en primera persona. La sombra propia se ve en el suelo. V cambia a la cámara de seguimiento.
- `engine/immersion.js` aparta los mandos al caminar, presenta cada época al llegar y enciende el sonido con el primer gesto. Los mandos vuelven al mover el ratón, al tocar la pantalla o con Tab. La elección de silencio se recuerda.
- `engine/soundscape.js` sintetiza el ambiente en el navegador, sin grabaciones: viento, lluvia, pasos según el suelo, conversaciones sin palabras, aves, animales, oficios, campanas y tráfico desde 1956. Cada fuente se oye desde su lugar. La elección de sonidos por época es una interpretación.
- `engine/attire.js` viste a los vecinos según la fecha. Tejidos, colores y prendas son una interpretación general de cada siglo, no retratos documentados.

## Vuelo en globo

`/3d?lang=es&modo=globo` abre el vuelo directamente. El dibujo está en `laboratorio3d/web/globo.mjs` y los mandos, el viento y el sonido en `web/src/balloon.mjs`. El globo es un mirador de esta web. No representa un vuelo real en esas fechas: el primero tripulado se hizo en París en 1783. El viento de la escena rodea el casco para que nadie se pierda. «Bajar aquí a pie» funciona donde el modelo peatonal tiene calles.

## Ventana al pasado

`/ventana` y `/leihoa` abren el modo para el móvil. `web/src/window.mjs` lee la cámara, el GPS y la orientación, y `engine/lens.js` dibuja la calle de la época con esa misma mirada. Un mando mezcla la cámara con la recreación.

- El paseo está en metros ETRS89 / UTM 30N. `web/src/geo.mjs` convierte la latitud y la longitud a ese encuadre.
- El GPS de un móvil se equivoca entre cinco y quince metros entre casas altas. `lensSpot` lo corrige hacia el eje de la calle más próxima y deja libres las plazas. También se puede elegir el punto en el plano.
- La brújula se desvía unos grados cerca de metal. Se corrige arrastrando la escena. En iOS el rumbo solo se toma con el móvil algo inclinado, que es cuando es fiable.
- El campo de visión se supone de 65 grados en el lado largo de la imagen. Se ajusta con dos dedos y se recuerda.
- La imagen y la posición se tratan en el teléfono y no se envían. La cabecera `Permissions-Policy` permite la cámara solo a esta web.
- La luz sigue el sol de ese momento. El botón de luz la cambia por la de la tarde.
- Fuera de Vitoria se puede probar desde tres calles. En el ordenador se mira con el ratón.

Falta probarlo en la calle con varios teléfonos. En las pruebas automáticas se simulan la cámara, el GPS y la brújula.

## Concordancia de las dos vistas

La compilación genera `data/atlas.json` con los contornos que cumplen las tolerancias de centroide y superficie. Para representar los balcones, miradores y ventanas se verifica también la coincidencia de los dos extremos del frente y su sentido. Se descartan los portales marcados para revisión. La malla de terreno del paseo tiene 333 por 366 cotas con separación de tres metros y se funde con el terreno exterior. Los edificios antiguos sin documentación de su época conservan alturas y composiciones aproximadas. El inventario PERI actual no documenta por sí solo sus antecedentes medievales.

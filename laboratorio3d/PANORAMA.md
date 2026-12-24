# Dos barrios en una escena · ensayo del 24 de diciembre de 2026

**Estado experimental.** El encargo de ampliar el piloto se aplica en su rama de prueba. El criterio de dispositivo físico no se ha dado por superado. La prueba real en un móvil de gama media y en Safari de macOS permanece abierta. La intervención se limita a los dos barrios aprobados. Se conservan las rutas del atlas y del paseo que ve el público.

## Qué se puede comprobar

La escena carga los trece sectores por proximidad al encuadre. «Casco Viejo», «Ensanche» y «Ambos» cambian la cámara sin deshacer la ciudad. El contador de cada vista se refiere al barrio elegido, aunque aparezcan edificios del otro. El filtrado de fechas cambia los índices visibles en las mallas. En los cambios de época no se pide otra ciudad al servidor.

|Corte|Casco Viejo|Ensanche|Suma de huellas|Piezas singulares|
|---|---:|---:|---:|---:|
|1932|429|175|604|8|
|1957|526|223|749|9|
|1970|621|316|937|9|
|Hoy|923|546|1.469|9|

Las cifras son registros catastrales actuales que pasan el filtro de antigüedad. La vista actual incluye tres superficies sin volumen elevado acreditado. Los nueve modelos se superponen a la trama con sustitución de 51 huellas, sin duplicar la geometría. No se deben sumar los monumentos al total. El monumento de la Virgen Blanca ocupa un espacio abierto y carece de una huella de edificio que sustituir.

El Casco cuenta con Santa María, San Pedro, San Miguel, San Vicente, Montehermoso y los Arquillos. El Ensanche incluye la Plaza de España con el Ayuntamiento, la plaza de la Virgen Blanca con la representación del monumento a la Batalla y la estación. La Catedral Nueva y Artium quedan fuera de los polígonos municipales utilizados. El archivo [hitos.json](hitos.json) identifica la composición, fuentes y ubicación de cada pieza. Las referencias sin los cuatro primeros dígitos se comparan solo dentro de este conjunto municipal.

Los modelos se han dibujado por separado en [Blender mediante Python](monumentos.py), con perfiles de naves, arcos y torres propios de cada lugar. Se estudiaron las plantas y las cotas de los retornos de 2017. Algunos puntos de remates altos aparecen fuera de la clase de edificio, especialmente en San Miguel y San Pedro. Las alturas finales, fachadas, agujas, arcos y esculturas están simplificados e interpretados. En las fechas antiguas se marca expresamente la incertidumbre de la continuidad del alzado. La estación actual figura a partir del corte de 1957. No se ha dibujado el edificio anterior. Tampoco se ha completado la revisión histórica de cada solar. El vuelo asociado a 1970 es de 1968.

## Luz y movilidad

El botón de sol usa SunCalc con centro 42,847° N, 2,673° O, eje X hacia el este y Z hacia el sur. La fecha de iluminación y la hora local de Madrid se ajustan por separado del corte histórico. El día inicial es el 21 de septiembre de 2026 a las 17:10. Las sombras siguen el sol. Las intensidades ambientales, la iluminación nocturna y la elección de las ventanas encendidas son artísticas. No se simulan las condiciones meteorológicas de un día histórico. El ciclo acelerado se detiene al cerrar su panel. Se han verificado el norte y el signo del recorrido, los dos equinoccios, solsticios y cambios de hora con [pruebas ejecutables](probar.mjs).

El arbolado actual tiene 1.211 posiciones de inventario. Los trazados contemporáneos se guardan por separado en [calles.json](calles.json), datos derivados de [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), disponibles bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Se incluyen 539 segmentos de calle y 10 de vías tranviarias. En el panel de información se puede activar un tranvía ilustrativo en un tramo continuo de unos 490 metros. Su recorrido de ida y vuelta no representa el horario ni el servicio completo. El tranvía, las vías y los árboles actuales se ocultan al retroceder en el tiempo.

## Mediciones y límites de la prueba

Linux con renderizado por software, sin GPU física accesible. Las cifras son observaciones de una ejecución con otros procesos posibles. La carga se mide hasta la escena completa desde la navegación, no como tiempo de descarga de una red móvil. La prueba integrada mueve la cámara 360° en diez segundos y registra la cadencia de los fotogramas solicitados. P95 es el percentil 95 del intervalo entre fotogramas. Las llamadas y triángulos son máximos de la órbita. Durante el giro se reduce temporalmente la resolución y se omiten los detalles de ventana. Al detenerse se recupera la calidad.

|Ejecución|Ventana|Carga completa|FPS de órbita|P95|Máx. llamadas|Máx. triángulos|Cambios de fecha|
|---|---|---:|---:|---:|---:|---:|---:|
|WebKit 26.5 Linux, prueba web|1210 × 756|4,44 s|5,1|271 ms|29|181.452|243–372 ms|
|Chromium 158 con emulación táctil, prueba web|390 × 844|3,55 s|4,5|817 ms|28|180.205|87–343 ms|
|WebKit 26.5 Linux, emulación táctil, copia portátil|390 × 844|5,80 s|8,7|174 ms|28|180.647|260–534 ms|

Las cifras de fluidez son bajas en software. No se extrapolan a un iPhone, a un móvil Android ni a Safari. Tampoco permiten comparar directamente navegadores, porque se midieron compilaciones de prueba sucesivas y las cargas locales fueron distintas. El tiempo de cambio incluye la pulsación y dos ciclos de pantalla. Se probaron giro, cambio de fecha, evidencia, selección del modelo, controles solares, movimiento del tranvía, idiomas y vistas a distintas escalas. En las pasadas finales se obtuvieron escenas visibles sin errores de consola.

El visor web solicita aproximadamente 3,24 MB antes de compresión HTTP. Se incluyen 1.872.255 bytes de las trece teselas comprimidas y 324.818 de los nueve modelos. El terreno y los diccionarios de fuentes y calles son independientes. Los GLB completos de los otros tres años se conservan para auditoría y no se descargan en el recorrido. Los controles del contenedor original siguen en [CONTROL.md](CONTROL.md). El nuevo GLB de monumentos se valida por separado y se ha regenerado byte a byte con Blender 4.3.2.

### Cómo cerrar la validación real

1. Abrir la vista de prueba con `?medir=1` desde Safari en macOS y un teléfono de gama media. Registrar equipo, versión del sistema y navegador. Revisar la primera imagen en frío y la consola. La ruta de previsualización conserva la protección de Vercel.
2. En información elegir «Medir rendimiento · 10 s» y mantener la página visible. Guardar la medición. El cálculo es local y no se transmite el resultado a ningún servicio.
3. Probar también el cambio de época desde la misma perspectiva, el gesto de dos dedos, las cuatro posiciones solares y la ficha de Santa María. Registrar tiempos, fallos y calentamiento. Hasta tener estos resultados no se propone sustituir el visor público.

## Regeneración

Desde laboratorio3d, tras seguir el [procedimiento de preparación](README.md). La generación normal reutiliza la copia comprimida del GLB preparada en Blender y las trazas derivadas.

```sh
mkdir -p salida
blender -t 3 -b --factory-startup --python-exit-code 1 --python monumentos.py -- "$PWD/salida/hitos.glb"
python generar-hitos.py salida/hitos.glb salida/hitos.deflate64
cmp hitos.deflate64 salida/hitos.deflate64
(cd salida && ln -s ../raw raw && python ../calles.py)
cmp calles.json salida/calles.json
sh build.sh salida/visor
node verificar.mjs salida/visor/tiles
python portatil.py salida/visor salida/Gasteiztoria-Casco-y-Ensanche-3D.html
```

El enlace simbólico de fuentes se crea únicamente en una salida nueva. Los datos geográficos se atribuyen según [AUDITORIA.md](AUDITORIA.md). Tres dimensiones de la trama, volumen de cubiertas y colores se derivan de la preparación métrica. Los nombres de los sectores, la cobertura de las vistas y sus posiciones de cámara son decisiones de presentación.

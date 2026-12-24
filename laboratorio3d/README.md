# Gasteiztoria · Ciudad 3D

La acción Mundo 3D de las dos portadas abre `/ciudad-3d?lang=es` o `/ciudad-3d?lang=eu`. El atlas de 15 épocas conserva `/3d`, sus rutas, el paseo y los enlaces guardados. La nueva vista representa trece sectores y nueve conjuntos singulares. Las pruebas físicas en móvil y Safari siguen abiertas.

## Integración web

El paso final de `scripts/publish_site.sh` instala las versiones bloqueadas de Node y ejecuta `scripts/build_city.py` después de `build_world.py`. El empaquetado valida la geometría, los 33 pares de fichas y la posición de las 17 paradas. Copia solo los recursos de ejecución bajo un prefijo derivado del contenido. Las versiones históricas reutilizan el modelo actual. El archivo, los capítulos y la cámara de calle se abren a petición. Para las rutas de escucha se usa el catálogo filtrado del paseo. El cliente no recibe los guiones ni incorpora ficheros de audio al paquete.

Para probar localmente desde la raíz en un directorio de salida nuevo, antes del cambio de nombre de la portada vasca y sin el almacenamiento editorial de producción, ejecutar en orden

```sh
npm ci --prefix laboratorio3d --include=dev --ignore-scripts --no-fund --no-audit
python3 scripts/build_local.py site-output
python3 scripts/build_world.py site-output
python3 scripts/build_city.py site-output
```

Usar un servidor con rutas limpias. Revisar la entrada en ambas lenguas, `?view=ensanche&year=1932`, los monumentos, el cielo y las fichas. Sin WebGL 2 queda disponible el acceso al atlas. El reproductor del modelo sigue los lugares sobre la ciudad actual. «Ver época» abre el capítulo en el atlas y «A pie» lo abre en la calle. El punto de escucha se transmite en segundos. La reproducción puede requerir otro toque según el navegador.

Para revertir la incorporación, restaurar la versión de producción anterior en Vercel o revertir la integración completa. El atlas clásico también funciona por enlace directo, sin el visor nuevo.

[Pruebas de los dos barrios](PANORAMA.md) · [Auditoría y atribuciones](AUDITORIA.md) · [Muestras y mediciones del piloto inicial](CONTROL.md)

## Probar con Node 22 o 24 y Python 3.12

Desde la raíz del repositorio, sin credenciales ni consultas al catastro durante la construcción web.

```sh
npm ci --prefix laboratorio3d --ignore-scripts --no-audit --no-fund
sh laboratorio3d/build.sh laboratorio3d/salida/visor
node laboratorio3d/verificar.mjs laboratorio3d/salida/visor/tiles
(cd laboratorio3d/salida/visor/tiles && sha256sum -c ../../../salida.sha256)
python3 -m http.server 4981 --bind 127.0.0.1 --directory laboratorio3d/salida/visor
```

Abrir http://127.0.0.1:4981/ o añadir `?lang=eu&view=ensanche&year=1970`. La entrada abre el Casco. Los botones de los barrios encuadran cada zona o el conjunto. El menú «Monumentos» permite visitar los nueve lugares. El botón del sol controla fecha y hora de luz. La información contiene una prueba local de giro y la opción de mover el tranvía del Ensanche. El selector de fechas conserva la cámara dentro del sector. Con el ojo se distinguen las tres clases de evidencia. Al pulsar una parte aparecen su procedencia y el acceso al fotograma centrado en el punto pulsado. Solo esta consulta opcional y los enlaces documentales necesitan red. El catálogo del atlas se extrae de los ficheros locales durante la compilación.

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

## Datos y geometría

- La preparación espacial está automatizada en Python con GEOS, PROJ y GDAL. La evaluación por barrio se realiza sobre geometrías en ETRS89 zona 30N. Cada parte se intersecta con la superficie restante de su edificio. Se conservan huecos y se simplifican bordes a 12 cm. Las piezas menores de 2 m² y residuos de tolerancia geométrica pueden fundirse en la envolvente o desaparecer. No se pierde ninguna referencia de edificio.
- El punto de cota de cada parte toma el MDT de 1 m. La altura es P95 de puntos de edificio sobre el MDT local o la regla de plantas. Se cuestionan mezclas de medianeras al detectar una cola alta incompatible con el número de plantas. La malla general muestrea el MDT cada 12,5 m. No equivale a una malla urbana de aceras. No hay cotas históricas.
- `ciudad.deflate64` contiene JSON comprimido con zlib y codificado en base64. El generador, el visor, los atributos originales y los modelos están separados. Cada fila contiene referencia, tesela, año, indicador del Ensanche, uso y partes. Cada parte conserva anillos XZ, cota, altura, subida a cumbrera, dirección, origen de altura, clase, plantas, rótulo, dispersión, número de retornos y enlace PERI opcional. Se trabaja en decímetros respecto a 526750 E, 4743800 N y 510 m de altitud, con Z hacia el sur. La orientación se expresa en diezmilésimas de radián.
- Las cubiertas se triangulan con agujeros y se parten por el eje de cumbrera, determinado por el rectángulo mínimo. Las clases complejas se reducen a un tejado simplificado por parte. No se deduce el material real de cada tejado a partir del color. La paleta de prueba está declarada en teselas.mjs. Ventanas, pendiente y dimensión de copa son interpretaciones.
- Las piezas permanecen completas en teselas de 350 m. GLB 2.0, una primitiva por tesela, posiciones cuantizadas a 1/32 m, RGBA lineal y EXT_meshopt_compression. Los identificadores y sus rangos de triángulos están en mesh.extras.partes. El visor separa el color del búfer intercalado para la selección. Los árboles usan instancias compartidas en dos grupos. El procesado sigue la misma convención espacial en todas las épocas.
- El manifiesto de salida `tiles/index.json` incluye entradas, emitidos, exclusiones por año, partes, triángulos, cajas, bytes y SHA-256 por sector. Una combinación vacía tiene registro y carece de GLB de edificios. Los originales de vuelo se consultan aparte. No se aplica una fotografía al terreno.
- El atlas histórico requiere revisión documental por parcela antes de darle validez de reconstrucción. Las fechas del catastro por sí solas no prueban continuidad ni la ausencia de edificios antiguos. No se han rellenado huecos con edificios desaparecidos o árboles inventados. La lectura temporal es una hipótesis explícita.

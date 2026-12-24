# Casco Viejo y Ensanche · auditoría de entrada
24 de diciembre de 2026 · EPSG:25830 · base del repositorio `842e7d4b8330d8e57ade043fb862b1ce7af7cdb0`

## Registro de decisiones

|Fecha|Decisión|Responsable|Alternativa descartada|Motivo|
|---|---|---|---|---|
|24-12-2026|Piloto de prueba en los dos barrios oficiales, condicionado a controles|Dirección del proyecto|Modificar la web pública|Validar la propuesta separadamente|
|24-12-2026|Polígonos 1 y 2 de BarriosSep2019, asignación por punto interior de la huella|Equipo técnico|Recortar edificios al límite|Mantener las medianeras y edificios completos|
|24-12-2026|Nuevo cálculo sobre los LAZ de la hoja 112|Equipo técnico|Copiar las cifras de la muestra municipal|No se encontró el CSV previo en el entorno disponible|
|24-12-2026|Para 1970 se identifica expresamente el vuelo de 1968|Equipo técnico|Rotularlo como ortofoto de 1970|Es la fecha de la evidencia visual disponible|

El [registro del ensayo posterior](PANORAMA.md) detalla las nueve piezas realizadas dentro de los dos barrios. Siguen pendientes la validación en dispositivos físicos, el destino de las dos visitas, la ruta definitiva, la publicación y cualquier ampliación geográfica.

## Qué ha cambiado respecto del diagnóstico recibido

La aplicación tiene dos motores. El atlas aéreo conserva el rasterizador WASM de 520.000 triángulos. La rama revisada ya llega a 1024 × 760 al interactuar, lee una rejilla de 333 × 366 muestras y cruza 853 contornos del paseo. El modelo a pie ofrece iluminación WebGL 2 opcional. El mapa tiene traducción en euskera y recursos con carga diferida. Las cifras de la auditoría adjunta describen otra revisión. Se conserva el producto actual, con sus recorridos, hasta que el piloto supere los controles.

## Atributos

Se descargaron 52 ficheros de [GeoAraba](https://geo.araba.eus/atom/BU/Buildings.atom). El municipal ES.AFA.BU.0159_25830 contiene 24.286 edificios, edición 01-11-2026. La geometría no incorpora BuildingPart. Se complementa con la división de alturas del WFS Katastroa, en consultas espacialmente limitadas y deduplicadas. Los [límites de barrio](https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&lang=es&locale=es&uid=app_j34_0187) son los municipales de septiembre de 2019. Se cuenta una vez cada referencia con punto interior en el barrio. Se conservan huellas completas y patios. Las plantas nulas o iguales a cero no se cuentan como plantas válidas.

|Barrio|Huellas|Plantas > 0|Año|Uso|Plantas y año|
|---|---:|---:|---:|---:|---:|
|Casco Viejo · 26,84 ha|923|919|922|915|919|
|Ensanche · 42,68 ha|546|544|545|544|543|
|Total|1469|1463|1467|1459|1462|
|Cobertura|100 %|99,59 %|99,86 %|99,32 %|99,52 %|

Hay 4.103 recintos de altura asociados por identificador antes del recorte espacial. Dos referencias sin correspondencia de partes mantienen su planta de edificio. La precisión horizontal declarada es 0,1 m en 1.468 registros y 0,4 m en uno. El año fiscal no demuestra antigüedad de cada alzado. La concentración de 126 fechas en 1886 aconseja especial prudencia.

## Medición y excepciones

Se leyeron doce nubes de 500 m de lado. Se usaron 4.760.186 puntos de suelo y edificios dentro del rectángulo de trabajo con resguardo. Se calcula el percentil 95 de clase 6 dentro de la huella, menos la mediana de clase 2 en su anillo exterior de 8 m. Si faltan 5 puntos de suelo se usa MDT. Se exige año conocido hasta 2017, al menos 6 puntos de techo, densidad mínima 0,19 por m² y altura 1,65–95 m. La dispersión P95 menos P05 ayuda a separar cubiertas. Son mediciones derivadas con incertidumbre. No confundir la altitud P95 con la cornisa.

- 1.432 candidatos LiDAR a escala de edificio. La validación por cada parte puede retirar candidatos.
- 34 entradas tienen plantas para estimar la altura si falta una medición fiable. Se usan 3,0 m por planta en el Casco y 3,2 m en el Ensanche.
- Tres casos de control se contrastaron entre el vuelo de 2017 y la ortofoto de 2025. En 59600436000002 (ZE) se observa un espacio abierto, en 59600869000001 (SS) una superficie de plaza y en 59601279000002 (PIS, 2024) un recinto pequeño sin cubierta acreditada. Se estima cero volumen elevado independiente, a la cota del terreno y con carácter conjetural. No se convierte el ruido de bordes del tejado vecino en un edificio. Se conservan los tres registros de entrada y sus motivos. No son mediciones de altura cero.
- Se alcanza el criterio de atributos en el conjunto. Hay una solución de altura para cada sólido y tres tratamientos de rasante. No se atribuye una fecha antigua a las dos entradas sin año.

## Fuentes de contraste

|Fuente|Unidades|Altura no nula|Tipo de cubierta|Plantas|
|---|---:|---:|---:|---:|
|OpenStreetMap, vías cerradas building sin relaciones|922|0|1|11|
|Overture Buildings 2026-12-16.0|970|48|1|12|

El denominador es propio de cada conjunto. No se suman ni se mezclan bases. Los recuentos se hacen por el mismo punto interior. La geometría de contraste no se redistribuye. Los datos abiertos de OSM cambian, por lo que se conservan huellas de control de las descargas.

## Derechos y fechas

- [Arabako Foru Aldundia / Diputación Foral de Álava](https://geo.araba.eus/es/), GeoAraba e INSPIRE BU, CC BY 4.0. [Ayuntamiento de Vitoria-Gasteiz](https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&lang=es&locale=es&uid=app_j34_0187), barrios, CC BY 4.0. Se extraen y simplifican contornos y se generan volúmenes.
- Eusko Jaurlaritza / Gobierno Vasco, geoEuskadi. [Ficha de los modelos de un metro](https://www.euskadi.eus/modelo-digital-elevaciones-1-metro-del-pais-vasco/web01-sede/eu/), reutilización con atribución. MDT 2017 y MDS **2012** de la hoja 112-5-8, disponibles y leídos en ASC, cubren todo el piloto. La diferencia temporal impide tratar el MDS como superficie de 2017. Se usa solo para control de coherencia en edificios anteriores.
- [LiDAR geoEuskadi 2017](https://www.euskadi.eus/ficheros-binarios-del-vuelo-lidar-2017-de-la-comunidad-autonoma-del-pais-vasco/web01-a2lurral/es/). La ficha del vuelo y la de los modelos de elevaciones permiten cualquier uso con mención de autoría. Se acredita a Eusko Jaurlaritza / Gobierno Vasco.
- [Ortofotos](https://web.araba.eus/es/urbanismo/ortoimagenes) de referencia, AFA/DFA, IGN y geoEuskadi. El vuelo americano corresponde a 1956–57. La capa de 1968 es el antecedente visual de 1970. Se cita el año de toma, sin redistribuir originales en el visor.
- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) y [Overture Maps](https://docs.overturemaps.org/attribution/), ODbL para el contraste de edificios.
- [Arbolado urbano 2026](https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=app_j34_0244), Ayuntamiento de Vitoria-Gasteiz, CC BY 4.0. Se extraen 1.211 puntos con presencia confirmada, tras separar 94 sin confirmación y 20 que se solapan con huellas. Se interpretan las dimensiones de copa y fuste. Los árboles actuales solo aparecen en la vista actual.
- PERI de 2006 en el archivo de Gasteiztoria. Se aprovechan 260 correspondencias para ajustar la cornisa del cuerpo principal. El [control de calidad](CONTROL.md) identifica la reutilización de datos y el alcance de las muestras.

La descarga y los conteos se reproducen con los [comandos del piloto](README.md). Los originales se conservan aparte en la instantánea de trabajo. El repositorio mantiene el derivado métrico, las referencias a los servicios y las sumas de comprobación, sin duplicar ortofotos ni fotografías.

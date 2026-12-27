# Gasteiztoria

Atlas histórico bilingüe (euskera y castellano) de Vitoria-Gasteiz. Permite comparar planos y ortofotos, consultar una cronología y explorar calles, lugares y fotografías de época.

## Ejecutar en local

```sh
python -m http.server 8000 --directory dist
```

Abre http://localhost:8000/ y entra en el atlas. La web es estática; no necesita servidor de aplicación, claves, cuentas ni base de datos. Para alojarla, sirve `dist/` como raíz y permite acceder a `/mapa.html` (o `/mapa` si el alojamiento habilita URLs limpias). Al ampliar por encima de `2,2×`, el visor solicita detalle adicional en vivo a los servicios públicos oficiales de geoEuskadi y GeoAraba; si no están disponibles, conserva las teselas locales.

## Validación antes de publicar

```sh
python3 scripts/validate.py
```

Comprueba sintaxis JavaScript, paridad de traducciones EU/ES, integridad de `history-layers.json` y `photos.json`, correspondencia con `CREDITOS.md` y existencia/peso de las imágenes.

## Rutas y cobertura

Las páginas ilustradas de `dist/istorioak` tienen prioridad. Para añadir las
rutas heredadas de los relatos que se leen en diálogo, ejecutar
`node scripts/story-routes.cjs --write` tras regenerar los catálogos y
`node scripts/story-routes.cjs` para comprobarlas. Las reglas de Vercel
conservan el idioma y llevan al lector de `#kaleak/<id>`. El servidor local
básico no aplica redirecciones. Comprobar también un identificador desconocido
en la vista previa (debe devolver HTTP 404).

Los contornos amarillos del atlas son aproximados. Si cambia el mosaico de
un año parcial, regenerar `dist/coverage.js` con
`python scripts/atlas_coverage.py` (Pillow, NumPy, SciPy y contourpy) y
revisar a varias escalas. La referencia atenuada exterior es de 2025. Los
archivos históricos y las teselas de detalle conservan sus píxeles originales.

## Edificios en 3D

Los modelos del Casco Viejo, Mendizorrotza, el Buesa Arena y la Catedral Nueva están en `modelos3d/`, con
el código en castellano y su traducción en `eu.json`. `scripts/build_modelos.py`
publica las páginas en los dos idiomas. Si cambia un texto en el código, hay que
cambiarlo también en `eu.json`: si no, la publicación se detiene.

El Casco Viejo siglo a siglo y el atlas `/3d` comparten motor, relieve y datos en
`laboratorio3d/`. Los publica `scripts/build_city.py`. La antigua `/ciudad-3d`
redirige a `/3d`. El paseo a pie, el vuelo en globo (`/3d?modo=globo`) y la
Ventana al pasado del móvil (`/ventana`) se explican en `mundo3d/README.md`.

```sh
python3 scripts/build_local.py          # genera la web en site-output/
python3 scripts/test_modelos.py         # comprueba modelos, enlaces y caché
```

El entorno del Buesa Arena (árboles, edificios vecinos, ortofotos y copias ligeras del
archivo) lo genera `scripts/buesa_entorno.py`. Su cielo es el de Mendizorrotza
(`materia/cielo-tarde.webp`): los recursos de todos los modelos se publican juntos, así
que dos archivos no pueden llamarse igual.

Al añadir o cambiar una foto en `dist/city/photos/`, ejecuta también
`python3 scripts/build_thumbnails.py` (requiere Pillow) para crear la copia
ligera que usan las tarjetas.

## Fuentes y reutilización

Consulta [los créditos](CREDITOS.md) y el panel «Fuentes y créditos» del atlas. Las licencias de los materiales de terceros siguen siendo las de sus fuentes; que el repositorio sea público no convierte sus archivos en material de dominio público ni permite utilizar comercialmente las fotos con licencia no comercial.

## Istorioak · Relatos

`editorial/stories.json` es la fuente de las historias en euskera y castellano.
Editar ambas versiones juntas. `places` enlaza fichas, fotos o barrios del atlas
en ambas direcciones. El primer destino abre el comparador con los dos años de
`years`. `start` ordena los relatos por época y es aproximado en Arkaia.
Las imágenes y sus créditos proceden de city/photos.json o de las capas de geoEuskadi.
Las referencias de cada relato se muestran al pie. Mantener separadas las
tradiciones, las interpretaciones y las fechas documentadas.

```sh
python3 scripts/build_stories.py
python3 scripts/build_stories.py --check
python3 scripts/validate.py
node scripts/test-atlas.cjs
node scripts/test-review.cjs
```

El generador produce HTML estático para las dos lenguas en dist/istorioak y el
índice compartido dist/story-index.js. Versionar ambos resultados. El acceso
principal al mapa es /atlas-02. El servidor local básico necesita /atlas-02.html
o una reescritura equivalente a cleanUrls de Vercel. No se requieren permisos
del catálogo privado para leer historias. Los borradores del entorno editorial
de Oposik no se sincronizan automáticamente.

## Kale-ikuspegia · Street View

En /atlas-02 el control de persona activa una selección de un solo uso.
El enlace externo usa la latitud y longitud geográficas del clic, nunca la
ubicación del dispositivo. También se puede elegir el centro del mapa o una
ficha. Google determina la disponibilidad de imágenes y la fecha de captura.
La opción ?street=1 inicia el atlas en este modo.

El archivo editorial/memory.json contiene las reseñas de patrimonio perdido.
Usar un lugar existente del atlas o una fuente pública y señalar cualquier
identificación pendiente. El generador produce dist/memory.js.

Comprobar el flujo en una vista previa con Playwright para Python y Chromium
mediante `python3 scripts/test_street.py https://URL-DE-VISTA-PREVIA`.

## Archivo bilingüe

La portada enlaza las vistas `#istorioak`, `#argazkiak`, `#egunez`,
`#gordeak` y `#koadernoak`. Una fotografía se comparte con
`/?lang=eu#argazkia/virgen-blanca`. La fototeca utiliza los metadatos,
los intervalos de fecha y los créditos de `dist/city/photos.json`.
El buscador (Ctrl/Cmd + K) carga los índices de lugares al abrirse.
Los guardados usan identificadores comunes para ambos idiomas y se
conservan en localStorage. Si el navegador bloquea ese almacenamiento,
permanecen en memoria mientras se mantenga la página.

El comparador de `/atlas-02` permite copiar una vista con los dos años,
la posición del separador, el centro, la orientación, la inclinación y
el zoom. La opción de mostrar marcas al comparar está en Capas.
Los grupos numerados representan elementos cercanos a la escala visible.
Al pulsarlos, se amplía la zona. La localización del dispositivo solo
se solicita al pulsar «Cerca de mí».

MapLibre GL JS 5.15.0 se sirve desde `dist/vendor` con integridad SHA-384
y licencia incluida. Las fuentes DM Sans y Newsreader se sirven desde
`dist/fonts` con sus licencias OFL. Al actualizar MapLibre, sustituir
JS, CSS y licencia, y actualizar los dos atributos de integridad.

Para las pruebas se necesita un servidor con las rutas limpias de Vercel
y Playwright para Python con Chromium y WebKit. Se puede indicar la ruta
al ejecutable de Chromium con CHROMIUM_PATH.

```sh
python3 scripts/test_archive.py http://localhost:8000 chromium webkit
python3 scripts/test_street.py http://localhost:8000
```

La prueba del archivo simula una interrupción de las fuentes externas
para comprobar que la cartografía local sigue visible. No escribe en el
catálogo editorial.

## Postales, comparaciones y paseos

La portada utiliza imágenes de la fototeca con sus identificadores originales.
Al pulsar una postal se abre su ficha. Los relatos relacionados se determinan
a partir de las fotos, lugares y asociaciones de `featurePhotos`. Las fotos
cercanas se ordenan por distancia entre las referencias aproximadas del atlas
dentro de la selección actual. Una fecha que abarca varias décadas aparece en
todos los períodos que cruza. Las fotos sin intervalo figuran en «Todas las épocas».

`#lehen` reúne las comparaciones de la Catedral Nueva, Santa María y el Trenico.
Los encuadres de `dist/visits.js` se comparten con el menú Capas. El enlace al
atlas conserva los dos años y la posición del separador. `#ibilaldiak` abre
los paseos de `dist/walks.js` en la primera parada. Al añadir un paseo, incluir
el identificador de su fotografía de portada en la propiedad `cover` del paseo.
La portada, el buscador y el selector del atlas leen esa misma lista.

El índice `#koadernoak` enlaza los capítulos `#atlasa`, `#jauziak`, `#historia`
y `#industria`. Las fuentes tienen su propia dirección, `#iturriak`.
El último capítulo usa los puntos y las descripciones del atlas y sus
teselas locales. `dist/notebooks.js` controla el encuadre y los años.
Al abrir el atlas se mantienen el lugar, las fechas y el separador.

El visor de recortes de `dist/reader.js` se comparte con las páginas de lectura.
Las pruebas del archivo cubren la ampliación, la navegación con el teclado,
las colecciones guardadas y la posición de las paradas respecto al panel.

Para generar capturas de control de los recorridos, define la variable
`ARCHIVE_SNAPSHOTS` con un directorio de salida al ejecutar
`scripts/test_archive.py`. Usa directorios distintos para cada navegador.

## Exposición fotográfica y fichas

La exposición «Vitoria de cerca» se abre en `#erakusketa`. Cada imagen
admite una dirección permanente como `#erakusketa/fournier-revisado-5063`.
Las coordenadas de detalle en `dist/museum.js` se expresan como porcentajes
del ancho y alto de la imagen completa. La ampliación conserva el original.

En `editorial/stories.json`, cada relato de esta serie tiene una lista de
`documents`. Incluye el identificador de Photo Araba, la signatura, un título
y una nota en cada lengua. Son enlaces a las fichas del archivo foral. Se
muestran separados de las fotografías alojadas en el sitio. Al cambiar los
relatos, ejecutar `python3 scripts/build_stories.py`. Al cambiar las fotos
asociadas a lugares, ejecutar también `python3 scripts/build_ehun.py`.

La ruta `#bilduma` agrupa la selección de 106 incorporaciones en ocho temas
mediante los identificadores de `dist/accessions.js`. «Colección completa»
utiliza todas las etapas de `dist/city/history-layers.json`. Ambas vistas
comparten descripciones y fuentes con el atlas. Las pruebas incluyen
`node scripts/test-museum.cjs` y el recorrido de `scripts/test_archive.py`.

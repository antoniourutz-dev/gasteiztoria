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

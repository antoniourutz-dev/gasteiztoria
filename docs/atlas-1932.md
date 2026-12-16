# Ortofoto de Álava de 1932

La fuente reproducible de los 26 archivos del Atlas es la [capa 174 de geoEuskadi, Ortofoto 1932 Álava. Fuente AFA / DFA](https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/174?f=pjson). El resultado se verificó el 16 de diciembre de 2026.

**Créditos.** Arabako Foru Aldundia / Diputación Foral de Álava. Servicio de Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi. [Condiciones de GeoAraba](https://geo.araba.eus/es/) y [ficha del servicio de ortofotografías](https://www.geo.euskadi.eus/geograficos/servicio-de-visualizacion-de-ortofotografias-de-la-comunidad-autonoma-del-pais-vasco/webgeo00-catalog/es/). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Las adaptaciones se detallan a continuación.

## Correspondencia individual

1. Obtener el [JPEG de la capa 174](https://www.geo.euskadi.eus/geoeuskadi/rest/services/U11/ORTOARGAZKIAK/MapServer/export?bbox=-303568.25139325694,5283233.975546054,-290877.8294428238,5295561.814012188&bboxSR=3857&imageSR=3857&size=4000,3886&format=jpg&f=image&layers=show:174). La petición usa el encuadre EPSG:3857 del Atlas. La respuesta de referencia tiene 3.274.921 bytes y SHA-256 `802c002fd57f44b1e281255bd3e92eea8dc48ff056fcd37d8a3fdbbcd2ebd830`.
2. En Pillow, con libwebp 1.6.0, decodificar a RGB. Para `city/1932.webp`, reducir a 1050 × 1020 px con Lanczos y guardar en WebP con calidad 85. Para `city/detail/1932/x-y.webp`, partir siempre del JPEG decodificado a 4000 × 3886 px. Cortar cinco columnas de 800 px y cinco filas con bordes en 0, 777, 1554, 2332, 3109 y 3886 px. Codificar cada tesela con calidad 86. El origen de índices es la esquina superior izquierda.
3. La reproducción coincidió byte por byte con la vista general y las 25 teselas. Sus 26 huellas SHA-256 coinciden con el inventario de Oposik, 2.736.432 bytes. Cada compilación contrasta cada archivo privado con su ruta, longitud, licencia, producto y huella. Véase el [manifiesto público](https://gasteiztoria.vercel.app/origen-publicacion.json), lote `atlas-ortho-04`. Si cambia el JPEG en origen, revisar las diferencias antes de sustituir la serie.

## Alcance de la comparación

El [TIFF del núcleo de Vitoria-Gasteiz](https://geo.araba.eus/deskargak/Cartografia_Base/Ortofotos/Ortofoto_historica_1932-34/1932_Imagenes_COG_Nucleos/Vitoria_Gasteiz_%281932%29.tif) pertenece al [producto de GeoAraba de 1932–34](https://geo.araba.eus/es/-/ortofoto-historica-1932-34). Son 6.951.904 bytes, SHA-256 `105584d8c201beb26f2a596c3b322447e360e8d1e0882d2347c7612634e8b0eb`, EPSG:25830, 5700 × 7272 px a 25 cm. Reproyectado al encuadre del Atlas, ocupa aproximadamente el 3,1 % del área. Se usó como contraste del núcleo. La coincidencia exacta se obtuvo con el servicio de la capa 174. Esta prueba acredita la derivación reproducible, sin presuponer el historial de producción del mosaico provincial.

Quedan fuera de este lote el TIFF, el recorte independiente `city/vieja-1932.webp`, las series de 1970 y 1998 y las composiciones que las incluyen.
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

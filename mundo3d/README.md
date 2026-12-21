# Gasteiztoria · La almendra

La entrada en `/3d?lang=es` o `/3d?lang=eu` conserva el atlas como vista inicial. La experiencia a pie está en castellano. El motor peatonal se importa al pulsar «A pie». El atlas y el paseo comparten documento, audio de la visita y controles de la ruta.

## Desarrollo

Desde la raíz, para preparar una copia local del visor sin regenerar las otras secciones del portal, usa un directorio temporal.

```sh
out=$(mktemp -d)
cp -R dist/3d.html dist/3d-data-v1.js dist/3d-assets dist/fonts dist/tokens.css dist/global-search.js dist/evidence.js dist/sw.js "$out/"
python3 scripts/build_world.py "$out"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$out"
```

Abre `http://127.0.0.1:8080/3d.html?lang=es`. Para probar la navegación general, genera el sitio completo con `sh scripts/publish_site.sh` y sirve `site-output`. Los cambios se hacen en los archivos fuente. El proceso de publicación combina los módulos en el orden de `engine/order.json`, comprueba las huellas SHA-256 de los ZIP de recursos de `packs/` y les asigna una ruta versionada. `dist/3d.html` contiene la interfaz de comunicación con el atlas. La sección peatonal de `web/paseo.html` se inserta en la compilación.

## Editar la visita

- `web/data/almendra.json` conserva la presentación, los guiones y los diez destinos del recorrido. Las coordenadas y los encuadres son los del atlas. En `web/app.mjs`, cada pista avanza cuando se recibe el evento de fin de audio. El reproductor usa la duración real del archivo. Los desplazamientos de cámara se calculan aparte.
- `engine/start.js` define las posiciones transitables y la orientación de la cámara. El modelo de calle tiene una geometría distinta. La línea del tiempo peatonal incluye 1911 entre 1888 y 1932.
- `engine/ensanche.js` contiene dos escenas interpretativas acotadas para la calle de la Estación y la Catedral Nueva. Se accede a ellas por la ruta. Los traslados entre paradas se muestran sobre el atlas.
- `web/src/voice.mjs` resuelve nombres de pista contra copias de escucha autorizadas en Supabase Storage. Utiliza una clave publicable y solicita enlaces de duración limitada. Las pistas de distribución se pueden escuchar públicamente. Los originales permanecen en rutas privadas. Para incorporar otra pista hay que subir y verificar su copia, permitir su nombre exacto en la política de lectura y registrar el nombre aquí. No se incluyen originales, claves de servicio ni enlaces firmados en Git.

## Comprobar un cambio

1. Abrir la portada en los dos idiomas, entrar en 3D y comprobar que el visor sigue permitiendo comparar épocas y consultar las fuentes.
2. Iniciar el freetour, avanzar y retroceder en el audio, abrir el índice de paradas y leer la transcripción. La presentación empieza sobre la ciudad de 2025 y desemboca en el siglo IX.
3. En cada parada, comprobar la vista a pie, la posibilidad de caminar y la continuidad de la voz. Al salir a pie se recupera el control libre. Al salir del mapa se recupera la época en curso.
4. Escuchar un episodio de la audioguía y un paseo breve desde el mundo a pie. Regresar al atlas y comprobar que no sigue sonando la pista anterior.
5. Con la red desactivada después de cargar la ruta, comprobar que el guion sigue accesible y que el reproductor permite reintentar la conexión.

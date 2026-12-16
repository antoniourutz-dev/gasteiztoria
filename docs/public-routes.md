# Rutas públicas de Gasteiztoria

El generador `scripts/build_records.py` centraliza los nombres de las rutas y el menú en ROUTES y PILLARS. El generador de fichas y `scripts/build_collections.py` comparten la plantilla bilingüe. Cada edición se construye desde la salida pública validada, con los mismos identificadores, créditos y campos bilingües. Los enlaces canónicos usan el dominio actual, sin extensión ni barra final.

| Pilar | Destinos activos | Familias de páginas estáticas |
| --- | --- | --- |
| Atlas · Atlasa | /atlas-02?lang=es o eu, #lehen | Mantener los parámetros de vista, capa, año y lugar |
| Historias · Istorioak | #istorioak, #kaleak, /istorioak | /es/historias/ y /eu/istorioak/ |
| Archivo · Artxiboa | /es/fichas y /eu/fitxak, #bilduma, #erakusketa, #argazkiak, #egunez, #rural, #iturriak | /es/efemerides/ y /eu/efemerideak/, /es/concejos/ y /eu/kontzejuak/ |
| Cuadernos y paseos · Koadernoak eta ibilaldiak | #koadernoak, #ibilaldiak | /es/cuadernos/ y /eu/koadernoak/, /es/paseos/ y /eu/ibilaldiak/ |

La marca enlaza a Inicio. Buscar, Guardados e idioma siguen en la barra de herramientas de la aplicación. Las 61 páginas de concejos incluyen las 63 localidades y conservan los enlaces municipales. Las rutas individuales de núcleos y fotos quedan reservadas. Los dos índices de topónimos mantienen sus direcciones actuales.

Cada ficha tiene las rutas /es/fichas/{id} y /eu/fitxak/{id}. Al entrar desde un enlace antiguo, el navegador interpreta #bilduma/{id}, valida el identificador publicado y sustituye esa entrada del historial. Conserva los demás parámetros. La navegación dentro de la colección sigue usando los fragmentos y filtros. Copiar y compartir entregan la URL limpia. El servidor no recibe fragmentos. No hay regla comodín para convertir errores en portadas.

Para verificar las dos ediciones tras el build, ejecutar `python3 scripts/check_record_pages.py`. Con el navegador comprobar además entrada antigua, idioma, volver/avanzar, menú y 404 en ambas familias.

## Segunda entrega

El sitemap enlaza solo parejas de archivos estáticos comprobados en la compilación. Incluye las fichas, las historias, las efemérides, los cuadernos, los paseos y los concejos con sus índices. La página de inicio y las rutas de la aplicación sin canonical por idioma quedan fuera. No se notifican servicios externos.

Las 25 ilustradas mantienen /istorioak/{id}-{idioma}. El índice de historias sigue la exclusión de siete lecturas alternativas del catálogo interactivo para no duplicarlas. Los accesos con fragmento mantienen el lector original, la actividad del cuaderno o los controles del mapa. Los nuevos índices están en el pie de la aplicación y permiten leer el contenido sin JavaScript. La versión interactiva conserva el progreso y las funciones que requieren scripts.

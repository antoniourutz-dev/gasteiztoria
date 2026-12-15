# Catálogo editorial de Gasteiztoria

## Alcance del ensayo

La versión pública de partida es 53467ff. La migración 20261215150928 añade un esquema separado, gasteiz_editorial. No modifica el esquema de revisión gasteiz_private ni su interfaz. Las tablas de edición, entidad, traducción, relación y medios acompañan a 32 tablas de tipos. Cada edición tiene una huella SHA-256 y conserva la posición de lectura. Se distinguen los identificadores del lector de calle y las ediciones ilustradas. Siete entradas de calle remiten a temas ya presentes en la selección principal. Se conservan 142 registros para reproducir las 135 historias únicas y sus variantes.

El estado inicial es draft. Se exige una edición publicada, cada entidad aprobada y los derechos de cada medio comprobados para que published devuelva contenido. El rol de construcción solo puede ejecutar esa función en el esquema privado. Las cuentas web no reciben acceso. Ni las aprobaciones ni el paso a producción forman parte del importador. La web desplegada todavía se compila con el proceso anterior.

## Entradas y consumidores

| Entradas | Destino y consumidor |
| --- | --- |
| stories.json, kaleak.txt, garayo.txt, ehun.txt y series.txt | story, collection, translation, relation. Lectores, páginas HTML de historias, buscador y enlaces históricos |
| memory.json, egunez.txt y referencias de build_egunez | memory, event, clipping. Atlas, Hemeroteca y artículos ilustrados |
| history-layers.json, photos.json y murals.json | phase, place, source, photo, zone, mural. Patrimonio, Fototeca, fichas y Atlas |
| barrios, neighborhoods, street-history, places, osm-centro, trenico y cathedral-stories | Geometrías, topónimos, callejero, comparaciones y textos de barrios del Atlas |
| cuadernos.json, walks, rural, visits, accessions, preguntas y prensa de ehun | Cuadernos, paseos, núcleos, concejos, comparaciones, colecciones y Hemeroteca |
| Imágenes de contenido | media con ruta y huella. Los nombres de los tres buckets separan fotos, cartografía y prensa. El inventario no acredita derechos de redistribución. |

Los siete ficheros de editorial y los once JSON de datos se pueden reconstruir en un directorio temporal. Las seis listas JavaScript extraídas se devuelven en consumer-inputs.json. Los archivos generados, las claves, las sesiones y las colecciones guardadas en navegadores quedan fuera de la importación.

## Ensayo reproducible

Desde la raíz de un checkout limpio, con Python 3, psycopg 3, Node y las utilidades de PostgreSQL 16 en PATH, ejecutar `bash database/gasteiz/rehearse.sh`. Se requiere el puerto local 5447 libre y un usuario sin privilegios de sistema. El script inicializa un clúster temporal de PostgreSQL limitado a localhost. Conserva el volcado local en un directorio privado. No usar el ensayo contra un servidor remoto.

1. Extrae datos con Catalog.extract y copia los objetos en un espacio temporal. Comprueba cada huella.
2. Ejecuta la migración y la carga dos veces. Compara todos los campos, traducciones y enlaces con el original.
3. Prueba la lectura sin acceso a borradores. En una transacción local que revierte, simula las aprobaciones, reconstruye las entradas y modifica una traducción de prueba. Comprueba que cambia el resultado del Atlas y se recupera el original.
4. Vuelca y restaura en otra base vacía. Compara el total y el resumen de las traducciones.

## Antes del corte

Completar la revisión bilingüe y las licencias por imagen. Migrar también el texto editorial que todavía aparece en las plantillas, las listas de fuentes auxiliares y los objetivos de cuadernos. Conectar los seis consumidores de listas, los generadores HTML, las rutas de imágenes, la política de contenido y la validación del build a una edición verificada. La salida temporal de render_sources se debe generar en un directorio vacío. No mezclarla con entradas residuales del repositorio. Si la edición no está aprobada, la construcción debe detenerse. No publicar el manifiesto de gestión.

Verificar objetos, atribuciones, recuentos y rutas antiguas en una compilación aislada. Mantener la edición y el despliegue anteriores accesibles durante el cambio. Si falla la navegación tras el corte, restaurar el alias al despliegue anterior, volver al identificador anterior de edición y comprobar ambos idiomas. Mantener tanto los objetos como las filas de las ediciones anteriores.

## Compilación de una edición

La entrada de servidor es `python scripts/build_edition.py EDICION DIRECTORIO_NUEVO`. El proceso de CI debe recibir la identidad de lectura desde el entorno seguro de PostgreSQL, usar el host directo de Oposik y validar el certificado. Requiere un lector específico que pertenezca a gasteiz_build. No usar el administrador ni la cuenta de servicio. El ejecutable exige una edición publicada y aprobada por la función de lectura, reconstruye el catálogo con una única instantánea de solo lectura y comprueba el mínimo narrativo de cada pieza en castellano y euskera.

Por la entrada estándar se recibe un objeto JSON temporal que asocia cada ruta relativa a su URL de descarga firmada para la versión de Storage. Lo debe generar el proceso privado que autorice los activos una vez comprobados los derechos. No guardar ni registrar esas URL. Se rechazan otro proyecto, rutas sin versión, redirecciones, objetos sin aprobar y diferencias de tamaño o SHA-256. No instalar claves de servicio en el cliente. El resultado estático conserva las rutas relativas de los archivos descargados y el prerenderizado. El calendario y sus referencias proceden de la misma edición. Solo se entrega la salida de dist, nunca las entradas de reconstrucción ni el manifiesto.

`python scripts/editorial_quality.py DIRECTORIO_RECONSTRUIDO` enumera los textos inferiores al umbral con su tipo, identificador, recuentos ES y EU y mínimo aplicable. El código de salida 1 significa que aún quedan textos. En la revisión de contenido también hay que contrastar las afirmaciones y las traducciones. Un texto largo no acredita el cumplimiento editorial.

Las tablas reuse_review, story_proposal y copy_review son privadas. Recogen el análisis de derechos y propuestas separadas por localidad. El lector de la web y el rol de compilación no pueden consultarlas. Una recomendación de atribución no modifica el campo cleared ni autoriza una publicación.

La rama no cambia la configuración de Vercel. Faltan la concesión del acceso de compilación de mínimo privilegio y la emisión de enlaces temporales para la edición con derechos aprobados. El ensayo de revisión únicamente usa la exportación privada de las filas de Oposik y una caché local contrastada con el inventario de Storage. El código de la interfaz conserva todavía algunos textos y referencias auxiliares en plantillas. Comprobarlos antes de activar un cambio de origen en producción.

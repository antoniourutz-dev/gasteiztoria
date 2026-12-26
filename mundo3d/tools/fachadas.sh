#!/bin/sh
# Rehace las fachadas, las iglesias y el suelo reales del paseo a partir de los datos públicos.
# Uso, desde la raíz: sh mundo3d/tools/fachadas.sh TRABAJO CATASTRO.zip TERRENO
#   TRABAJO   carpeta fuera del repositorio; guarda las teselas y las fachadas sin retocar (unos 2 GB)
#   CATASTRO  BU_25830_GML.zip de GeoAraba
#   TERRENO   relieve del paseo: Uint16 de 333 x 366 en pasos de 5 cm (geo.h en el motor)
set -e
T=$1; H=mundo3d/tools; D=mundo3d/web/data
mkdir -p "$T"
node $H/malla.mjs laboratorio3d/fotogrametria.json "$T/malla.json"
python3 $H/huella.py "$2" "$T/huella.png"
python3 $H/fachadas.py "$T/malla.json" "$T/teselas" "$3" "$T/crudo" "$T/fachadas"
python3 $H/hitos.py "$T/malla.json" "$T/teselas" "$3" "$T/crudo/luz.npy" "$T/hitos"
rm -rf $D/fachadas $D/hitos
cp -r "$T/fachadas" $D/fachadas
cp -r "$T/hitos" $D/hitos
python3 $H/suelo.py "$T/orto-2025.png" "$T/huella.png" $D/suelo-2025.webp
python3 $H/movil.py $D
# Antes de enderezar fachadas, los edificios que faltan en el plano y el fondo: necesita los datos de su cabecera.
#   python3 $H/alrededores.py DATOS
# Calzadas y césped del suelo de 2025, con el plano que descomprime laboratorio3d (ver la cabecera de suelo.py):
#   python3 $H/suelo.py clases LAND.bin $D/suelo-clases.webp

#!/bin/sh
set -eu
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
out=${1:-salida/visor}
fonts=${2:-"$dir/../dist/fonts"}
mkdir -p "$out/tiles"
python3 "$dir/referencias.py" "$fonts" "$out/tiles"
node "$dir/teselas.mjs" "$out/tiles"
cp "$dir/web/index.html" "$dir/web/estilo.css" "$out/"
cp "$fonts/newsreader-latin-standard-normal.woff2" "$fonts/dm-sans-latin-wght-normal.woff2" "$fonts/newsreader-LICENSE.txt" "$fonts/dm-sans-LICENSE.txt" "$out/"
"$dir/node_modules/.bin/esbuild" "$dir/web/visor.mjs" --bundle --format=esm --minify --outfile="$out/visor.js" --legal-comments=inline
cp "$dir/node_modules/three/LICENSE" "$out/three-LICENSE.txt"
cp "$dir/node_modules/meshoptimizer/LICENSE.md" "$out/meshoptimizer-LICENSE.txt"
node "$dir/empaquetar.mjs" "$out/tiles"
node "$dir/probar.mjs"
cp "$dir/node_modules/fflate/LICENSE" "$out/fflate-LICENSE.txt"
cp "$dir/node_modules/suncalc/LICENSE" "$out/suncalc-LICENSE.txt"

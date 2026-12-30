#!/bin/sh
set -eu
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
out=${1:-salida/ciudad}
mkdir -p "$out/tiles" "$out/piel"
node "$dir/teselas.mjs" "$out/tiles"
esbuild="$dir/node_modules/.bin/esbuild"
# Las dos páginas comparten el motor en un fragmento común. Los obradores (Web Workers) van aparte.
"$esbuild" "$dir/web/ciudad.mjs" "$dir/web/casco.mjs" --bundle --splitting --format=esm --minify --target=es2022 \
  --chunk-names=motor --outdir="$out" --legal-comments=none --log-level=warning
"$esbuild" "$dir/web/obrador.mjs" "$dir/web/obrador-casco.mjs" --bundle --format=iife --minify --target=es2022 \
  --outdir="$out" --legal-comments=none --log-level=warning
cp "$dir/relieve.bin" "$dir/entorno.bin" "$dir/plano.bin" "$dir/rotulos.json" "$dir/campo.bin" "$dir/perdidos.bin" "$dir/arbolado.bin" "$out/"
cp "$dir/piel/"*.webp "$out/piel/"
node "$dir/transcodificador.mjs" "$out"
cp "$dir/node_modules/three/LICENSE" "$out/three-LICENSE.txt"
cp "$dir/node_modules/meshoptimizer/LICENSE.md" "$out/meshoptimizer-LICENSE.txt"
cp "$dir/node_modules/fflate/LICENSE" "$out/fflate-LICENSE.txt"
cp "$dir/node_modules/suncalc/LICENSE" "$out/suncalc-LICENSE.txt"
node "$dir/partir.mjs" "$out"
node "$dir/empaquetar.mjs" "$out/tiles"
node "$dir/probar.mjs"

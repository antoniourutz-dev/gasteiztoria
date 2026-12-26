async function resource(path) {
  const r = await fetch(path);
  if (!r.ok) throw Error("Recurso inaccesible " + path);
  return r;
}
export const bytes = async (p) => new Uint8Array(await (await resource(p)).arrayBuffer());
export const data = async (name) => (await resource("/3d-assets/paseo/data/" + name + ".json")).json();
export const assets = await data("assets");
export async function world() {
  const [geo, heads, faces, binary, books, tours, h, land, survey, near] = await Promise.all([
    data("city"),
    data("heads"),
    data("meshes").then((meshes) =>
      Promise.all(
        meshes.map((layers) => Promise.all(layers.map((pair) => Promise.all(pair.map(bytes))))),
      ),
    ),
    bytes("/3d-assets/paseo/assets/world.wasm"),
    data("episodes"),
    data("tours"),
    bytes("/3d-assets/paseo/assets/h.bin"),
    bytes("/3d-assets/paseo/assets/land.bin"),
    data("survey"),
    data("cercanos"),
  ]);
  // `e`: época en la que se levantó el edificio actual. Antes de ella no sirve su fachada de hoy.
  for (const b of geo.B) b.e = near.obra[b.i] || 0;
  geo.B.push(...near.edificios);
  return { ...assets, geo: { ...geo, h, land, survey }, heads, faces, binary, books, tours };
}

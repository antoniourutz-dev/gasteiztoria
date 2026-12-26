// Índice de la malla fotográfica de 2026 (geoEuskadi) alrededor del paseo, en su mismo encuadre.
// Uso: node mundo3d/tools/malla.mjs laboratorio3d/fotogrametria.json TRABAJO/malla.json
// Las teselas L1 y L0 no están en el índice de la ciudad: su árbol se pide una vez al servicio público.
import fs from "node:fs";
const [, , source, target] = process.argv;
const t = JSON.parse(fs.readFileSync(source));
const { abs, round, max } = Math;
// De metros respecto a 526750, 4743800 y 510 m a los del paseo. La malla queda 0,35 m por encima de su terreno.
const DX = 526750 - 526728.1653238231, DZ = 4744113.050241958 - 4743800, DY = -0.35;
const AREA = [-278, 462, -460, 440];
const away = (c, m) => {
  const x = max(0, AREA[0] - c[0] - m[0], c[0] - m[0] - AREA[1]), z = max(0, AREA[2] - c[2] - m[2], c[2] - m[2] - AREA[3]);
  return Math.hypot(x, z);
};
const REACH = { 6: 5e3, 4: 1500, 3: 420, 2: 160, 1: 60, 0: 45 };
const nodes = [], index = new Map();
function add(path, parent, o, c, m) {
  const origin = [o[0] + DX, o[1] + DY, o[2] + DZ], centre = [c[0] + DX, c[1] + DY, c[2] + DZ];
  if (away(centre, m) > REACH[path[1]]) return false;
  index.set(path, nodes.length);
  nodes.push({ path, parent: index.get(parent) ?? -1, o: origin, c: centre, m });
  return true;
}
t.rutas.forEach((path, i) => {
  const at = (a, k) => a.slice(i * k, i * k + k).map((v) => v / 10), b = at(t.caja, 6);
  add(path, t.rutas[t.padre[i]], at(t.origen, 3), b.slice(0, 3), b.slice(3));
});
async function deeper(node) {
  const url = t.servicio + node.path + ".json", r = await fetch(url);
  if (!r.ok) throw Error(url + " " + r.status);
  const walk = (q, o, parent) => {
    const e = q.extensions?.ESRI_crs, m = e?.transform, uri = q.content?.uri;
    if (m) o = [o[0] + m[12], o[1] + m[14], o[2] - m[13]];
    if (uri && /glb$/.test(uri)) {
      const b = e.boundingVolume.box, h = (k) => abs(b[3 + k]) + abs(b[6 + k]) + abs(b[9 + k]);
      const path = new URL(uri, url).href.slice(t.servicio.length, -4);
      if (+path[1] < 2) {
        if (!add(path, parent, o, [o[0] + b[0], o[1] + b[2], o[2] - b[1]], [h(0), h(2), h(1)])) return;
        parent = path;
      }
    }
    for (const c of q.children || []) walk(c, o, parent);
  };
  walk((await r.json()).root, node.exact, node.path);
}
const list = nodes.filter((n) => n.path[1] === "2" && away(n.c, n.m) <= REACH[1]);
for (const n of list) n.exact = [n.o[0] - DX, n.o[1] - DY, n.o[2] - DZ];
let next = 0;
await Promise.all(Array.from({ length: 12 }, async () => {
  while (next < list.length) await deeper(list[next++]);
}));
const out = {
  servicio: t.servicio,
  rutas: nodes.map((n) => n.path),
  padre: nodes.map((n) => n.parent),
  origen: nodes.flatMap((n) => n.o.map((v) => round(v * 100))),
  caja: nodes.flatMap((n) => [...n.c, ...n.m].map((v) => round(v * 10))),
};
fs.writeFileSync(target, JSON.stringify(out));
const by = {};
for (const n of nodes) by[n.path[1]] = (by[n.path[1]] || 0) + 1;
console.log(nodes.length, "teselas", by, fs.statSync(target).size, "bytes");

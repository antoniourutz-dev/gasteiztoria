const dates = [
  "S. IX",
  "1025",
  "1181",
  "1202",
  "1256",
  "1431",
  "1600",
  "1812",
  "1848",
  "1888",
  "1911",
  "1932",
  "1956",
  "1977",
  "1991",
  "2025",
];
const walks = [
  [
    "El pozo de la aldea",
    0,
    [18.45, -122, -0.14, 0.047],
    [17.75, -130, -0.052, 0.05],
    "La colina de Gasteiz",
    0,
  ],
  [
    "El cerro amurallado",
    2,
    [20, -137, -0.22, 0.13],
    [14, -144, -0.26, 0.22],
    "El entorno de Santa María",
    2,
  ],
  [
    "Calle Cuchillería",
    10,
    [176.18, 122, -0.206, 0.125],
    [174.53, 112, -0.199, 0.186],
    "Los oficios y las tiendas",
    4,
  ],
  [
    "Casa del Cordón",
    6,
    [176.2, 111, 0.33, 0.28],
    [174.25, 104, 1.16, 0.47],
    "El doble portal de piedra",
    6,
  ],
  ["San Francisco", 6, [142, 215, 2.39, 0.397], [153, 215, 2.55, 0.411], "La iglesia desaparecida", 4],
  [
    "Claustro de San Francisco",
    6,
    [143, 287.6, 1.44, 0.124],
    [156, 288, 1.77, 0.16],
    "El patio y las galerías",
    5,
  ],
  [
    "Plaza Nueva",
    10,
    [51, 319, -0.409, 0.119],
    [44, 310, -0.468, 0.171],
    "Los soportales y el quiosco",
    7,
  ],
  [
    "Mercado de Abastos",
    10,
    [219, 354, 3.32, 0.154],
    [216, 365, 3.14, 0.215],
    "La plaza antes de los Fueros",
    9,
  ],
  [
    "Plaza de los Fueros",
    15,
    // Las casas de 1934 cierran hoy el sitio desde donde se veía el mercado: se mira ya dentro de la plaza.
    [215, 373, 3.0, 0.08],
    [216, 383, 2.8, 0.1],
    "El mismo lugar, hoy",
    9,
  ],
  [
    "Catedral de Santa María",
    12,
    [25, -132, -0.49, 0.282],
    [17, -140, -0.36, 0.41],
    "Plaza y pórtico",
    5,
  ],
  [
    "Correría y El Portalón",
    10,
    [-14, -234, -0.351, 0.185],
    [-13.86, -246, -0.551, 0.24],
    "La salida norte",
    5,
  ],
  [
    "Calle Correría",
    10,
    [-64, 83, -0.092, 0.16],
    [-65.3, 70, -0.06, 0.17],
    "Talleres de la ladera oeste",
    3,
  ],
  [
    "Plaza de la Virgen Blanca",
    12,
    [-53, 307, 0.51, 0.157],
    [-48, 295, 0.57, 0.239],
    "La plaza y San Miguel",
    5,
  ],
  [
    "Calle Zapatería",
    10,
    [-110, -8, -0.012, 0.12],
    [-110, -22, 0.03, 0.19],
    "La segunda calle de poniente",
    3,
  ],
  ["Calle Pintorería", 6, [222, 134, -0.186, 0.15], [220, 123, -0.25, 0.185], "La ladera oriental", 4],
  [
    "Plaza de la Burullería",
    11,
    [13, -254, -2.36, 0.19],
    [8, -248, -2.41, 0.26],
    "La torre de los Anda",
    5,
  ],
];
function station(idx, n = epoch) {
  return (
    n >= walks[idx][5] &&
    !(idx == 0 && n >= 2) &&
    !(idx == 5 && n > 10) &&
    !(idx == 7 && (n < 10 || n > 12)) &&
    !(idx == 8 && n < 14) &&
    !(idx == 4 && n > 10)
  );
}
const choose = (i, n) => (station(i, n) ? n : walks[i][1]);
function nameOf(i, n) {
  if (n === 15 && besideGarden(cam.x, cam.z)) return "Jardín de la Muralla";
  if (i < 0) return nearestStreet(cam.x, cam.z);
  if (i == 7 || i == 8)
    return n <= 9
      ? "Antes del mercado"
      : n <= 12
        ? "Mercado de Abastos"
        : n == 13
          ? "El solar del mercado"
          : "Plaza de los Fueros";
  if (i == 0 && n >= 2) return "Colina de Gasteiz";
  if (i === 1 && n >= 5) return "Plaza de Santa María";
  if (i === 3 && n < 6) return "Solares de Cuchillería";
  if ((i === 4 || i === 5) && n > 10) return "Solar de San Francisco";
  if (i === 6 && n < 7) return "Al sur de la muralla";
  return walks[i][0];
}
function position(v) {
  return { x: v[0], z: v[1], a: v[2], p: v[3] ?? 0.152, y: 1.64 };
}
function between(a, b, u) {
  return a + (b - a) * u;
}
function ride(i, t) {
  let [name, n, start, end] = walks[i],
    v = position(start.map((k, j) => between(k, end[j], t)));
  v.y += 0.016 * sin(t * 63);
  return v;
}
const namedRoads = geo.R.filter((r) => r[0]);
function nearestStreet(x, z) {
  if (annex())
    return annex() === 8 ? "Calle de la Estación · Recreación" : "Catedral Nueva · Recreación";
  if (epoch < 2 && hypot(x - 18, z + 134) < 65) return "Aldea de Gasteiz";
  if (epoch >= 7 && abs(x - 40) < 32 && abs(z - 295) < 32) return "Plaza Nueva";
  if (epoch >= 4 && epoch <= 10 && x > 125 && x < 207 && z > 235 && z < 320)
    return "Convento de San Francisco";
  if (x > 182 && x < 250 && z > 351 && z < 435) return nameOf(7, epoch);
  const hit = alleyPosition(x, z);
  if (hit) return hit.lane.title;
  let d = 2800,
    title = "Llanada alavesa";
  for (let [name, l] of namedRoads)
    if (!name.startsWith("Cantón") || lanes.some((l) => l.title === name && epoch >= l.first))
      for (let j = 1; j < l.length; j++) {
        let v = distSegment(x, z, l[j - 1], l[j]);
        if (v < d) {
          d = v;
          title = name;
        }
      }
  return title;
}
const shots = walks.map(([name, n, p]) => [n, ...p]);
shots.push(
  [10, 175.55, 118, -0.224, 0.12],
  [10, 171.9, 104, 1.274, 0.432],
  [10, 175.9, 119, -0.7, -0.064],
  [15, 40, 315, 0, 0.16],
);

// The traveller lives in street coordinates. The eye is computed separately on every frame.
const lineAngle = (a, b) => atan2(sin(b - a), cos(b - a)),
  ease = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-dt * k)),
  tween = (x) => {
    x = fraction(x);
    return x * x * (3 - 2 * x);
  };

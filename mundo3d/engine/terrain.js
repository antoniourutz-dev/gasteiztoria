const relief = new Uint16Array(geo.h.buffer),
  ground = geo.land;
let baseX = 0,
  baseZ = 0,
  active = [],
  polys = [],
  entry = [],
  centerPeople,
  loaded = false;
const fraction = (a) => max(0, min(1, a)),
  mixAt = (a, b, u) => a + (b - a) * u;
function terrain(x, z) {
  let u = max(0, min(331.99, (x + 425.5) / 3)),
    v = max(0, min(364.99, (z + 534.5) / 3)),
    i = floor(u) + floor(v) * geo.width,
    w = geo.width;
  return (
    mixAt(
      mixAt(relief[i], relief[i + 1], u % 1),
      mixAt(relief[i + w], relief[i + w + 1], u % 1),
      v % 1,
    ) * 0.05
  );
}
// Terrazas de San Miguel y del Machete: el terreno medido cada tres metros las convertía en cuestas.
function terraced(h, x, z, inset) {
  for (const t of geo.terraces) {
    if (epoch < t.t || x < t.edge[0][0] - 3 || x > t.edge.at(-1)[0] + 3 || z > 246 || z < 174) continue;
    // Distancia al borde del muro, positiva hacia la terraza.
    let d = 1e9;
    for (let j = 1; j < t.edge.length; j++) {
      const [a, c] = [t.edge[j - 1], t.edge[j]],
        u = c[0] - a[0],
        v = c[1] - a[1],
        s = fraction(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v)),
        far = hypot(a[0] + u * s - x, a[1] + v * s - z);
      if (far < abs(d)) d = far * ((x - a[0]) * v - (z - a[1]) * u > 0 ? 1 : -1);
    }
    const beside = fraction((min(x - t.edge[0][0], t.edge.at(-1)[0] - x) + 3) / 3);
    if (d >= inset) {
      if (contains({ p: t.p, x, z, r: 0 }, x, z, 3)) h = mixAt(h, t.level[0] + t.level[1] * (x - t.level[2]), beside);
    } else if (d > -11) h = mixAt(h, min(h, mixAt(t.foot, h, fraction((-d - 3) / 8))), beside);
  }
  return h;
}
function grade(x, z, inset = 0) {
  if (inside) return 0;
  if (annex()) return terrain(baseX < -289 ? -331 : -24, 390);
  let h = terrain(x, z);
  if (epoch < 2) {
    let f = fraction(1.6 - max(abs(x - 18) / 23, abs(z + 134) / 42));
    return mixAt(h, terrain(18, -134), f);
  }
  if (epoch >= 7 && abs(z - 295) < 46 && abs(x - 40) < 46) {
    let X = x - 40,
      Z = z - 295,
      f = fraction((40 - max(abs(X * 0.993 + Z * 0.116), abs(-X * 0.116 + Z * 0.993))) / 5);
    h = mixAt(h, terrain(40, 295), f);
  }
  if (epoch >= 4 && epoch <= 10 && x > 116 && x < 220 && z > 222 && z < 334) {
    let f = fraction(min(x - 116, 220 - x, z - 222, 334 - z) / 9);
    h = mixAt(h, terrain(166, 275), f);
  }
  return epoch >= 7 ? terraced(h, x, z, inset) : h;
}
function zone(x, z) {
  if (annex()) return 2;
  return ground[(Math.round(z) + 537) * 1000 + Math.round(x) + 428] || 20;
}
// Suelo sin urbanizar en la época elegida, por parcelas del tamaño de la malla.
function unbuilt(x, z, s) {
  if (epoch >= 4 && epoch <= 10 && x > 118 && x < 207 && z > 220 && z < 325) return false;
  if (epoch < 2) return !((abs(x - 17) < 4 && abs(z + 134) < 39) || (abs(x - 17) < 30 && abs(z + 131) < 3));
  const since = floor(zone(x + s * 0.5, z + s * 0.5) / 4);
  // Fuera de las murallas el plano no distingue: decide la edad de los edificios de alrededor.
  if (since === 5 && epoch >= 5 && epoch < 15) {
    const code = plainCode(x + s * 0.5, z + s * 0.5);
    if (code >= 0) return !(code & 15) || (code & 15) > epoch;
  }
  return epoch < since;
}
const wild = (x, z) => unbuilt(floor(x / 3) * 3, floor(z / 3) * 3, 3);
function openField(x, z, r) {
  for (let i = -r; i <= r; i += 6)
    for (let j = -r; j <= r; j += 6) if (wild(x + i, z + j)) return true;
  return false;
}
function surface() {
  let l = floor(baseX / 3) * 3,
    d = floor(baseZ / 3) * 3;
  const known = new Map();
  function groundWay(x, z) {
    const key = x * 4096 + z;
    if (!known.has(key)) {
      const dx = grade(x + 1.5, z) - grade(x - 1.5, z),
        dz = grade(x, z + 1.5) - grade(x, z - 1.5),
        k = 511 / hypot(dx, 3, dz);
      known.set(key, ((-dx * k) & 1023) | (((3 * k) & 1023) << 10) | (((-dz * k) & 1023) << 20) | 0x40000000);
    }
    return known.get(key);
  }
  let near = epoch < 2 ? 14 : epoch < 5 ? 15 : epoch < 8 ? 1 : epoch >= 14 ? 3 : 2;
  function patch(x, z, s) {
    let x0 = x + s,
      z0 = z + s,
      street = zone(x + s * 0.5, z + s * 0.5) & 3,
      open = unbuilt(x, z, s);
    let t = open ? 13 : near,
      scale = t == 13 ? 5.4 : t == 3 ? 3.2 : t == 2 ? 3 : 3.8;
    let color = open ? 0xb7af74 : epoch < 5 ? 0xc1aa8e : epoch >= 13 ? (street == 3 ? 0xc6cace : 0xb4b8bb) : street == 3 ? 0xd4cbbc : 0xc2bbb0;
    // Junto a los muros de las terrazas la malla del suelo se queda atrás; el borde lo pone terrace().
    let a = [x, grade(x, z, s * 1.5), z],
      b = [x0, grade(x0, z, s * 1.5), z],
      c = [x0, grade(x0, z0, s * 1.5), z0],
      e = [x, grade(x, z0, s * 1.5), z0];
    function tri(A, B, C) {
      let at = (ptr / 17) * 3;
      for (let q of [A, B, C]) {
        bends[at++] = groundWay(q[0], q[2]);
        vertex(q, q[0] / scale, q[2] / scale);
      }
      buf[ptr++] = color;
      buf[ptr++] = t;
    }
    tri(a, b, c);
    tri(a, c, e);
  }
  for (let i = -16; i < 16; i++)
    for (let j = -16; j < 16; j++) {
      let s = abs(i + 0.5) < 7 && abs(j + 0.5) < 7 ? 3 : 12;
      for (let x = 0; x < 12; x += s)
        for (let z = 0; z < 12; z += s) patch(l + i * 12 + x, d + j * 12 + z, s);
    }
}
const churchT = {
    45571520: [6, -165, 1.22],
    41719168: [-11, 200, 1.06],
    41719930: [105, 156, 1.11],
    458682752: [-167, 85, 1.1],
  },
  squares = [34693624, 34693626, 34693627];
function availability(b, n = epoch) {
  if (n < b.t || (b.i < 0 && b.i > -3 && n >= 7)) return false;
  if (n <= 8 && n >= 5 && b.t >= 5 && b.m < 12 && !b.name && b.i > 0 && !squares.includes(b.i))
    return false;
  if (n <= 12 && b.i == 671355962) return false;
  return true;
}
function distSegment(x, z, a, b) {
  let u = b[0] - a[0],
    v = b[1] - a[1],
    s = fraction(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1));
  return sq(a[0] + u * s - x) + sq(a[1] + v * s - z);
}
function contains(b, x, z, margin = 0.21) {
  if (abs(b.x - x) > b.r + margin || abs(b.z - z) > b.r + margin) return false;
  let hit = false,
    p = b.p;
  for (let j = 0, k = p.length - 1; j < p.length; k = j++) {
    let a = p[j],
      c = p[k];
    if (a[1] > z != c[1] > z && x < ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1]) + a[0]) hit = !hit;
    if (margin && distSegment(x, z, a, c) < margin * margin) return true;
  }
  return hit;
}
function openAt(x, z, strict = true) {
  if (inside && (abs(x) > 4.47 || abs(z) > 5.47)) return false;
  if (annex() === 8) return abs(x + 23.5) < 8 && z > 677 && z < 782;
  if (annex() === 9) return abs(x + 331.5) < 17.9 && z > 381.5 && z < 416;
  if (x < -278 || x > 462 || z < -460 || z > 440) return false;
  if (!strict) return true;
  if (epoch >= 7)
    for (const t of geo.terraces)
      for (let j = 1; j < t.edge.length; j++) if (distSegment(x, z, t.edge[j - 1], t.edge[j]) < 0.3) return false;
  return (
    !polys.some((b) => contains(b, x, z)) &&
    !blocks.some((b) => x > b[0] - 0.21 && x < b[2] + 0.21 && z > b[1] - 0.21 && z < b[3] + 0.21)
  );
}
function safe(cam) {
  if (openAt(cam.x, cam.z)) return true;
  for (let r = 0.42; r < 56; r += 0.5)
    for (let q = 0; q < 32; q++) {
      let x = cam.x + r * sin((q * PI) / 16),
        z = cam.z + r * cos((q * PI) / 16);
      if (openAt(x, z)) {
        cam.x = x;
        cam.z = z;
        return false;
      }
    }
  return false;
}
const atGrade = (x, z, a, f, s = 1) => at(x, z, a, f, grade(x, z), s);
const distanceFrom = (x, z) => hypot(x - baseX, z - baseZ);
function tint(photo) {
  if (!photo?.length)
    return pick([0xd6c6a9, 0xc3b39f, 0xe2ccba, 0xb7bdb5, 0xa9aea1, 0xc59e7c, 0xebb97b, 0xcdbca6]);
  let [r, g, b] = photo;
  return (
    (min(250, floor(67 + r * 0.86)) << 16) |
    (min(249, floor(68 + g * 0.86)) << 8) |
    min(240, floor(49 + b * 0.83))
  );
}

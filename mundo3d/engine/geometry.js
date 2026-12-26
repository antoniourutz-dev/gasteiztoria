const { cos, sin, abs, min, max, PI, hypot, floor, sqrt, atan2 } = Math,
  half = PI / 2,
  ring = PI * 2;
const materials = [
  "",
  "cobblestone_floor_05",
  "cobblestone_05",
  "square_cobblestone",
  "medieval_wall_01",
  "medieval_wall_02",
  "medieval_wood",
  "old_stone_wall_02",
  "stone_wall",
  "medieval_blocks_03",
  "red_bricks_04",
  "clay_roof_tiles",
  "reed_roof_03",
  "grass_ground",
  "brown_mud_dry",
  "grassy_cobblestone",
  "plastered_wall_02",
  "weathered_brown_planks",
  "wood_table_001",
  "rough_plaster_03",
  "fabric_leather_01",
  "cobblestone_floor_02",
  "stone_wall_03",
];
let engine, mem, buf, arr, ptr, solid, epoch, seed, blocks, people, transform, bird, stops;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  pick = (a) => a[floor(rnd() * a.length)],
  tone = (c, s) =>
    (min(255, (c >> 16) * s) << 16) +
    (min(255, ((c >> 8) & 255) * s) << 8) +
    floor(min(255, (c & 255) * s)),
  white = 0xc1c1c1,
  iron = 0x32363a,
  brass = 0xb48b47,
  stone = 0xffecd4,
  wood = 0x9b8067;
function start(bytes) {
  engine = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports;
  mem = engine.memory.buffer;
  arr = new Float32Array(mem, engine.scene(), 468000 * 17);
  buf = new Uint32Array(mem, engine.scene(), arr.length);
}
// Normales suaves por vértice, empaquetadas en 10 bits por eje. Cero: cara plana.
const bends = new Uint32Array(468000 * 3);
function bend(at, n) {
  const m = transform,
    x = n[0] * m[2] + n[2] * m[3],
    y = n[1] * m[5],
    z = n[2] * m[2] - n[0] * m[3],
    k = 511 / (sqrt(x * x + y * y + z * z) || 1);
  bends[at] = ((x * k) & 1023) | (((y * k) & 1023) << 10) | (((z * k) & 1023) << 20) | 0x40000000;
}
// Igual que quad, con la normal de cada esquina.
function curved(a, b, c, d, na, nb, nc, nd, col, t) {
  let i = (ptr / 17) * 3;
  quad(a, b, c, d, col, t);
  bend(i++, na);
  bend(i++, nb);
  bend(i++, nc);
  bend(i++, na);
  bend(i++, nc);
  bend(i, nd);
}
// Cada superficie se guarda comprimida, como imagen. El motor clásico necesita su propia copia,
// de 1,4 MB por superficie, y solo se hace la primera vez que ese motor va a dibujar.
const surfaceStore = new Map();
let classicAwake = false;
function toClassic(id, img) {
  const w = img.naturalWidth || img.width,
    h = img.naturalHeight || img.height,
    a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  const c = a.getContext("2d", { willReadFrequently: true });
  c.drawImage(img, 0, 0);
  const v = c.getImageData(0, 0, w, h).data;
  new Uint8Array(mem, engine.texture(id), v.length).set(v);
  if (id > 0) engine.mips(id);
  a.width = a.height = 0;
}
function wakeClassic() {
  if (classicAwake) return;
  classicAwake = true;
  for (const [id, x] of surfaceStore) toClassic(id, x.img);
}
function upload(id, img) {
  const entry = { img };
  surfaceStore.set(id, entry);
  keepSurface(id, img);
  if (classicAwake) toClassic(id, img);
  if (img instanceof HTMLCanvasElement)
    img.toBlob(async (blob) => {
      if (!blob || surfaceStore.get(id) !== entry) return;
      const photo = new Image(),
        url = URL.createObjectURL(blob);
      photo.src = url;
      try {
        await photo.decode();
        if (surfaceStore.get(id) === entry) entry.img = photo;
      } catch {
        URL.revokeObjectURL(url);
      }
    });
}
const shops = [
  "PANADERÍA",
  "SASTRERÍA",
  "ULTRAMARINOS",
  "BOTICA",
  "TABERNA",
  "TEJIDOS",
  "LIBRERÍA",
  "CAFÉ",
  "ZAPATERÍA",
  "CUCHILLERÍA",
  "PLAZA DE ABASTOS",
  "VITORIA",
  "OGITEGIA",
  "FRUTERÍA",
  "ARTESANÍA",
  "GOZOTEGIA",
];
function extras(create) {
  seed = 412;
  {
    let a = create(512, 512),
      c = a.getContext("2d");
    for (let i = 0; i < 36; i++) {
      let ang = i * 2.39,
        x = 256 + cos(ang) * sqrt(i) * 30,
        y = 256 + sin(ang) * sqrt(i) * 29;
      c.strokeStyle = "#635130";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(256, 280);
      c.lineTo(x, y);
      c.stroke();
      for (let j = 0; j < 91; j++) {
        c.fillStyle =
          "hsl(" + (63 + rnd() * 24) + "," + (22 + rnd() * 26) + "%," + (23 + rnd() * 27) + "%)";
        c.beginPath();
        c.ellipse(
          x + rnd() * 108 - 54,
          y + rnd() * 120 - 60,
          4 + rnd() * 7,
          2 + rnd() * 4,
          rnd() * PI,
          0,
          ring,
        );
        c.fill();
      }
    }
    upload(44, a);
  }
  for (let j = 0; j < shops.length; j++) {
    let a = create(512, 512),
      c = a.getContext("2d");
    c.scale(1, 4);
    c.fillStyle = ["#264442", "#762f23", "#28303c", "#3b4226"][j % 4];
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "#c19a5f";
    c.lineWidth = 3;
    c.strokeRect(7, 6, 498, 116);
    c.strokeRect(13, 11, 486, 106);
    c.fillStyle = "#ffecb3";
    c.font = "bold 54px Georgia, serif";
    c.textAlign = "center";
    c.fillText(shops[j], 256, 83, 449);
    upload(24 + j, a);
  }
  for (let j = 0; j < 4; j++) {
    let a = create(512, 512),
      c = a.getContext("2d");
    let s = c.createLinearGradient(0, 0, 154, 512);
    s.addColorStop(0, j == 1 ? "#e7c894" : "#9dafb1");
    s.addColorStop(0.4, j == 1 ? "#a47b4b" : "#49565e");
    s.addColorStop(1, j == 1 ? "#543e2d" : "#181f25");
    c.fillStyle = s;
    c.fillRect(0, 0, 512, 512);
    if (j !== 3) glassPatina(c, j);
    if (j == 3) {
      for (let y = -1; y < 11; y++)
        for (let x = -1; x < 10; x++) {
          let X = x * 64 + (y % 2) * 32,
            Y = y * 48;
          c.fillStyle = ["#674538", "#a5814b", "#345675", "#1b364c", "#57778e"][(x + 2 * y + 80) % 5];
          c.beginPath();
          c.moveTo(X, Y - 44);
          c.lineTo(X + 29, Y);
          c.lineTo(X, Y + 44);
          c.lineTo(X - 29, Y);
          c.fill();
        }
    } else {
      c.fillStyle = j == 2 ? "#cbc2ab" : "#302a25";
      for (let i = 0; i <= (j == 2 ? 4 : 2); i++)
        c.fillRect((i * 512) / (j == 2 ? 4 : 2) - 7, 0, 14, 512);
      for (let i = 0; i <= 4; i++) c.fillRect(0, i * 128 - 5, 512, 10);
    }
    upload(40 + j, a);
  }
}
function at(x, z, a, fn, y = 0, s = 1) {
  const b = transform,
    c = cos(a),
    d = sin(a);
  transform = [
    b[0] + x * b[2] + z * b[3],
    b[1] + z * b[2] - x * b[3],
    (b[2] * c - b[3] * d) * s,
    (b[3] * c + b[2] * d) * s,
    b[4] + y * b[5],
    b[5] * s,
  ];
  fn();
  transform = b;
}
function vertex(p, u, v) {
  let m = transform;
  arr[ptr++] = m[0] + p[0] * m[2] + p[2] * m[3];
  arr[ptr++] = m[4] + p[1] * m[5];
  arr[ptr++] = m[1] + p[2] * m[2] - p[0] * m[3];
  arr[ptr++] = u;
  arr[ptr++] = v;
}
function tr(a, b, c, col, t = 0) {
  vertex(a, 0, 0);
  vertex(b, 1, 0);
  vertex(c, 0.5, 1);
  buf[ptr++] = col;
  buf[ptr++] = t;
}
function quad(a, b, c, d, col, t = 0, width = 0, height = 0) {
  let u = 1,
    v = 1;
  if (t) {
    let f =
      [1, 3.8, 3, 3.2, 3, 3.1, 2.1, 3.2, 3, 4, 3, 3.3, 3, 6, 4.5, 4, 3, 2, 2, 3, 1.3, 3.5, 3][t] || 1;
    u = width || hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / f;
    v = height || hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / f;
  }
  vertex(a, 0, v);
  vertex(b, u, v);
  vertex(c, u, 0);
  buf[ptr++] = col;
  buf[ptr++] = t;
  vertex(a, 0, v);
  vertex(c, u, 0);
  vertex(d, 0, 0);
  buf[ptr++] = col;
  buf[ptr++] = t;
}
function panel(x, y, z, w, h, col, t = 0, fit = false) {
  quad(
    [x - w / 2, y, z],
    [x + w / 2, y, z],
    [x + w / 2, y + h, z],
    [x - w / 2, y + h, z],
    col,
    t,
    fit ? 1 : 0,
    fit ? 1 : 0,
  );
}
function floorQ(x, z, y, w, d, col, t = 0) {
  quad(
    [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2],
    [x - w / 2, y, z - d / 2],
    col,
    t,
  );
}
function block(x, z, w, d) {
  let m = transform,
    X = m[0] + x * m[2] + z * m[3],
    Z = m[1] + z * m[2] - x * m[3],
    a = abs(w * m[2]) + abs(d * m[3]),
    b = abs(w * m[3]) + abs(d * m[2]);
  blocks.push([X - a / 2, Z - b / 2, X + a / 2, Z + b / 2]);
}
function box(x, y, z, w, h, d, c, t = 0, collide = false) {
  let l = x - w / 2,
    r = l + w,
    a = z - d / 2,
    b = a + d,
    H = y + h;
  panel(x, y, b, w, h, c, t);
  panel(x, y, a, w, h, c, t);
  for (let i of [l, r]) quad([i, y, a], [i, y, b], [i, H, b], [i, H, a], c, t);
  floorQ(x, z, H, w, d, c, t);
  if (y > 0.15) floorQ(x, z, y, w, d, c, t);
  if (collide) block(x, z, w, d);
}
function beam(a, b, w, c, n = 5, r = w, t = 0) {
  let [x, y, z] = a,
    dx = b[0] - x,
    dy = b[1] - y,
    dz = b[2] - z,
    L = hypot(dx, dy, dz) || 1,
    D = hypot(dx, dz),
    u = D ? dz / D : 1,
    v = D ? -dx / D : 0;
  let prev, q, p, g, one, two, way, before;
  const taper = (w - r) / L;
  for (let i = 0; i <= n; i++) {
    let ca = cos((i * ring) / n),
      sa = sin((i * ring) / n),
      X = u * ca + (v * sa * dy) / L,
      Z = v * ca - (u * sa * dy) / L,
      Y = (D * sa) / L;
    p = [x + w * X, y + w * Y, z + w * Z];
    q = [b[0] + r * X, b[1] + r * Y, b[2] + r * Z];
    way = [X + (taper * dx) / L, Y + (taper * dy) / L, Z + (taper * dz) / L];
    if (i) {
      curved(prev, p, q, g, before, way, way, before, c, t);
      if (i > 1 && i < n) {
        tr(one, prev, p, c);
        tr(two, g, q, c);
      }
    } else {
      one = p;
      two = q;
    }
    prev = p;
    g = q;
    before = way;
  }
}
// Pendiente de un perfil de revolución en cada anillo. En un canto vivo no se promedia.
function profileSlope(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const side = (a, b) => {
      if (!a || !b) return null;
      const dy = b[0] - a[0],
        dr = b[1] - a[1],
        l = hypot(dy, dr) || 1;
      return [dy / l, -dr / l];
    };
    const low = side(rows[i - 1], rows[i]),
      high = side(rows[i], rows[i + 1]);
    const smooth = low && high && low[0] * high[0] + low[1] * high[1] > 0.45;
    const both = smooth ? [low[0] + high[0], low[1] + high[1]] : null;
    out.push([both || low || high, both || high || low]);
  }
  return out;
}
function form(x, z, rows, c, n = 9, t = 0) {
  let a, last;
  const slopes = profileSlope(rows);
  rows.forEach(([y, r, d = r, off = 0, side = 0], row) => {
    let b = [];
    for (let i = 0; i < n; i++)
      b.push([x + r * sin((i * ring) / n) + side, y, z + d * cos((i * ring) / n) + off]);
    if (a) {
      const [h0, v0] = slopes[row - 1][1],
        [h1, v1] = slopes[row][0],
        wide = max(r, last[0], 1e-4),
        deep = max(d, last[1], 1e-4);
      const way = (i, h, v) => [sin((i * ring) / n) * h * deep, v * max(wide, deep), cos((i * ring) / n) * h * wide];
      for (let i = 0; i < n; i++) {
        let j = (i + 1) % n;
        curved(a[i], a[j], b[j], b[i], way(i, h0, v0), way(j, h0, v0), way(j, h1, v1), way(i, h1, v1), c, t);
      }
    }
    a = b;
    last = [r, d];
  });
}
function ball(x, y, z, r, h, d, c, n = 7, t = 0) {
  form(
    x,
    z,
    [
      [y - h, 0],
      [y - h * 0.73, r * 0.66, d * 0.66],
      [y, r, d],
      [y + h * 0.69, r * 0.69, d * 0.69],
      [y + h, 0],
    ],
    c,
    n,
    t,
  );
}
function arch(x, y, z, w, h, b, col, t = 9, goth = false, fill = 0, glass = 0, n = 12) {
  let prev, edge;
  for (let i = 0; i <= n; i++) {
    let a = (PI * i) / n,
      dx = cos(a),
      dy = goth ? 1 - Math.pow(abs(dx), 0.72) : sin(a);
    if (goth) {
      dx = 1 - (i * 2) / n;
      dy = sqrt(1 - sq((abs(dx) + 0.45) / 1.45)) / 0.95;
    }
    let p = [x + (w * dx) / 2, y + h * dy, z],
      q = [x + (w / 2 + b) * dx, y + (h + b) * dy, z];
    if (i) {
      quad(prev, p, q, edge, tone(col, i % 3 ? 0.96 : 1.04), t);
      if (fill)
        tr([x, y, z - 0.015], [...prev.slice(0, 2), z - 0.015], [p[0], p[1], z - 0.015], fill, glass);
    }
    prev = p;
    edge = q;
  }
}
function sq(x) {
  return x * x;
}
function door(x, w, h, point = false, clr = wood, z = 0.14) {
  let hh = w * (point ? 0.77 : 0.43),
    b = h - hh;
  panel(x, 0, z, w, b + 0.01, clr, 6);
  arch(x, b, z + 0.019, w, hh, 0.19, stone, 9, point, 0x42362b);
  for (let side of [-1, 1]) {
    box(x + side * (w / 2 + 0.102), 0, z - 0.01, 0.205, b, 0.24, stone, 9);
    box(x + side * (w / 2 + 0.102), b - 0.12, z, 0.31, 0.12, 0.33, stone, 9);
    for (let y of [0.29, b - 0.29])
      box(x + side * w * 0.295, y, z + 0.018, w * 0.39, 0.062, 0.025, iron);
    if (w > 1.3) ball(x + side * 0.12, 1.04, z + 0.05, 0.05, 0.05, 0.04, brass);
  }
  box(x, 0, z + 0.01, 0.038, b, 0.025, 0x382925);
  box(x, 0, z + 0.12, w + 0.36, 0.08, 0.42, white, 9);
}

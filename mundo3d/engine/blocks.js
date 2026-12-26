// Bloques levantados desde la posguerra: bajos con locales, portales y garajes, y pisos con persianas y terrazas.
// La disposición de cada bajo es interpretada; la altura, el color y, donde hay foto, los pisos son los reales.
const PANE = () => (gpuReady() ? 46 : 42),
  SHOW = () => (gpuReady() ? 45 : 41);
// Fuera del Casco, también los bajos de las casas antiguas son hoy locales y portales.
const recent = (b, real) =>
  epoch >= 12 && (b.y >= 1945 || (b.e >= 12 && epoch >= b.e) || (epoch >= 13 && !!real && b.t >= 5));
const metals = [0x3b3f42, 0xc9cbca, 0x4b4038, 0x8f9496, 0x23282b];
// Cerco metálico con su cristal; `parts` reparte las hojas.
function glazing(x, y, z, w, h, colour, parts, glass, detailed) {
  panel(x, y, z, w, h, white, glass, true);
  if (!detailed) return;
  for (let i = 0; i <= parts; i++) box(x + (i / parts - 0.5) * w, y, z + 0.02, 0.055, h, 0.07, colour, 16);
  for (const v of [0, h - 0.055]) box(x, y + v, z + 0.02, w, 0.055, 0.07, colour, 16);
}
function rollerShutter(x, w, h, z, detailed) {
  const colour = pick([0x9a9d9f, 0x7f8587, 0xb5b3ac, 0x5d6668]);
  panel(x, 0, z, w, h, colour, 16);
  if (detailed) for (let y = 0.09; y < h - 0.1; y += 0.14) box(x, y, z + 0.004, w, 0.05, 0.03, tone(colour, 0.84), 16);
  box(x, h - 0.06, z + 0.07, w + 0.1, 0.3, 0.2, tone(colour, 0.7), 16);
}
function storefront(x, w, h, z, detailed) {
  const metal = pick(metals),
    sign = pick([0x1f3a4d, 0x7a2327, 0x2f4a3a, 0xd9d4c8, 0x2a2a2c, 0xc58a2c]),
    glass = min(2.55, h - 0.75),
    entry = w > 2.6 ? pick([-1, 1]) * (w / 2 - 0.62) : 0;
  panel(x, 0, z, w, h - 0.12, tone(metal, 0.8), 16);
  if (entry) {
    const long = w - 1.42;
    glazing(x - (entry > 0 ? 0.62 : -0.62), 0.42, z + 0.02, long, glass - 0.42, metal, max(1, Math.round(long / 1.5)), SHOW(), detailed);
    glazing(x + entry, 0.03, z + 0.02, 0.96, glass, metal, 1, SHOW(), detailed);
  } else glazing(x, 0.03, z + 0.02, w - 0.12, glass, metal, 2, SHOW(), detailed);
  box(x, glass + 0.09, z + 0.06, w, min(0.62, h - glass - 0.16), 0.13, sign, 16);
  if (rnd() < 0.6) panel(x, glass + 0.12, z + 0.128, min(w - 0.3, 3.3), min(0.56, h - glass - 0.22), white, 24 + (epoch >= 14 ? pick([12, 13, 14, 15, 4, 0]) : floor(rnd() * 10)), true);
  addLight(x, 2.2, 0.8, 0.8);
  if (rnd() < 0.3) {
    const cloth = pick([0x7d3a33, 0x3b5a4c, 0xc9b48b, 0x374a63]);
    quad([x - w / 2, glass - 0.12, z + 1.25], [x + w / 2, glass - 0.12, z + 1.25], [x + w / 2, glass + 0.2, z + 0.12], [x - w / 2, glass + 0.2, z + 0.12], cloth, 62);
    panel(x, glass - 0.34, z + 1.25, w, 0.22, cloth, 62);
  }
}
function lobby(x, h, z, detailed) {
  const metal = pick([0x4b4038, 0x2b2d2f, 0x9a8a63]),
    top = min(2.75, h - 0.5);
  box(x, 0, z, 2.5, h - 0.25, 0.1, pick([0x8c867d, 0x5f5a55, 0xc6bba9, 0x9b6a4d]), 9);
  glazing(x, 0.04, z + 0.07, 1.84, top, metal, 2, PANE(), detailed);
  box(x, top + 0.12, z + 0.42, 2.7, 0.12, 0.9, 0xbdb8ae, 16);
  if (!detailed) return;
  box(x + 1.09, 1.2, z + 0.06, 0.2, 0.34, 0.05, 0xa9a9a4);
  box(x, 0, z + 0.2, 2.1, 0.06, 0.4, 0xb9b4aa, 9);
  for (const s of [-1, 1]) box(x + s * 0.09, 0.95, z + 0.13, 0.03, 0.5, 0.04, 0xb9bcbc);
  addLight(x, 2.4, 0.6, 0.55);
}
function streetFloor(b, w, h, k, D) {
  const detailed = D < 30,
    z = 0.05,
    face = pick([0xb8b2a8, 0x8f8a83, 0xc9c2b4, 0x777370, 0xa8937f]);
  panel(0, -1.2, 0.02, w, h + 1.2, face, rnd() < 0.5 ? 9 : 16);
  box(0, h - 0.16, 0.08, w, 0.16, 0.2, 0xc6c1b6, 16);
  const n = max(1, Math.round(w / 4.4)),
    bay = w / n,
    door = floor(rnd() * n);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * bay - w / 2,
      r = rnd(),
      wide = bay - 0.5;
    if (bay > 2.7 && (i === door || (n > 6 && i % 6 === door % 6))) lobby(x, h, z, detailed);
    else if (wide < 1.3) continue;
    else if (r < 0.56) storefront(x, wide, h - 0.2, z, detailed);
    else if (r < 0.74) rollerShutter(x, wide, min(2.9, h - 0.55), z + 0.02, detailed);
    else if (r < 0.84 && wide > 2.6) rollerShutter(x, min(3.2, wide), min(2.5, h - 0.6), z + 0.02, detailed);
    else
      for (const s of wide > 2.8 ? [-1, 1] : [0]) {
        glazing(x + s * bay * 0.24, 1.15, z + 0.02, 1.2, 1.25, pick(metals), 2, PANE(), detailed);
        if (detailed) for (let j = -5; j <= 5; j++) panel(x + s * bay * 0.24 + j * 0.11, 1.12, z + 0.12, 0.018, 1.3, iron);
      }
  }
}
function upperFloors(b, w, base, h, D, k, hue) {
  const detailed = D < 30,
    mid = D < 60,
    n = max(1, Math.round((h - base) / 2.95)),
    step = (h - base) / n,
    brick = !hue && (b.i + (b.y || 0)) % 5 < 3,
    colour = hue ?? (brick ? pick([0xf2dccb, 0xe6c3a8, 0xffe9d8]) : pick([0xe4ddd0, 0xd6c9b4, 0xeae6dc, 0xc8b49a])),
    metal = pick([0xe2e2de, 0x5b4a3c, 0x3d4144]),
    shutter = pick([0xd9d6cd, 0x8c6f52, 0x7b8a80, 0xc9bfa9]),
    slab = tone(colour, brick ? 1.08 : 0.9),
    solid = rnd() < 0.55,
    cols = max(1, Math.round(w / 3.15)),
    bay = w / cols,
    kinds = Array.from({ length: cols }, (_, i) => {
      const j = min(i, cols - 1 - i);
      return abs(sin((b.i % 997) * 1.7 + j * 12.9898 + k) * 43758.5453) % 1;
    });
  panel(0, base, 0.028, w, h - base, colour, brick ? 10 : 16);
  if (mid) box(0, h - 0.24, 0.12, w + 0.04, 0.24, 0.42, slab, 16);
  for (let j = 0; j < n; j++) {
    const y = base + j * step;
    if (mid && brick) box(0, y - 0.1, 0.05, w, 0.2, 0.08, 0xd9d2c4, 16);
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * bay - w / 2,
        type = kinds[i],
        drop = rnd();
      if (type > 0.92 || bay < 1.3) continue;
      const terrace = type < 0.34 && bay > 2.5,
        ww = terrace ? min(2, bay - 0.7) : type > 0.76 ? 0.72 : min(1.5, bay - 0.6),
        low = terrace ? 0.08 : 0.98,
        tall = step - low - 0.42;
      if (detailed) glazing(x, y + low, 0.05, ww, tall, metal, ww > 1 ? 2 : 1, PANE(), true);
      else panel(x, y + low, 0.05, ww, tall, white, PANE(), true);
      const fall = drop < 0.4 ? 0.16 : drop < 0.8 ? 0.2 + 0.6 * rnd() : 1;
      panel(x, y + low + tall * (1 - fall), 0.105, ww, tall * fall, shutter, 16);
      if (detailed && fall > 0.2)
        for (let q = 0.06; q < tall * fall; q += 0.11) panel(x, y + low + tall - q, 0.109, ww, 0.016, tone(shutter, 0.7));
      if (!terrace) {
        if (mid) box(x, y + low - 0.09, 0.11, ww + 0.2, 0.08, 0.2, 0xcfc8bb, 16);
        continue;
      }
      const long = bay - 0.35;
      box(x, y - 0.1, 0.5, long, 0.16, 0.96, 0xc9c2b5, 16);
      if (solid) {
        box(x, y + 0.06, 0.95, long, 0.86, 0.08, slab, brick ? 10 : 16);
        for (const s of [-1, 1]) box(x + s * (long / 2 - 0.04), y + 0.06, 0.5, 0.08, 0.86, 0.9, slab, brick ? 10 : 16);
      } else {
        box(x, y + 0.92, 0.95, long, 0.05, 0.05, iron);
        for (const s of [-1, 1]) box(x + s * (long / 2 - 0.03), y + 0.92, 0.5, 0.05, 0.05, 0.9, iron);
        if (mid) for (let q = -long / 2; q <= long / 2; q += detailed ? 0.12 : 0.36) panel(x + q, y + 0.02, 0.95, detailed ? 0.02 : 0.05, 0.92, iron);
      }
    }
  }
}
function recentFront(b, w, h, D, k, real, hue) {
  if (w < 1.6 || h < 2.6) return;
  const base = real ? real.base : min(h, h < 7 ? h * 0.92 : 3.75);
  streetFloor(b, w, base, k, D);
  if (!real && h - base > 2.4) upperFloors(b, w, base, h, D, k, hue);
}

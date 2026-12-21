// Bordes de cuero redondeados, costura, pasadores y repujado.
function travellerBag(leather, lining) {
  const edge = tone(leather, 0.59),
    thread = 0xdabc82;
  function outline(w, lo, hi, z, r) {
    const pts = [];
    for (const [x, y, a] of [
      [w - r, hi - r, 0],
      [-w + r, hi - r, half],
      [-w + r, lo + r, PI],
      [w - r, lo + r, 3 * half],
    ]) {
      for (let j = 0; j <= 4; j++) {
        let v = a + (j * PI) / 8;
        pts.push([x + r * cos(v), y + r * sin(v), z]);
      }
    }
    return pts;
  }
  function pad(w, lo, hi, z, d, col, r) {
    let last;
    for (let [dz, inset, t] of [
      [d, 0.012, 0.67],
      [d - 0.015, 0, 0.91],
      [0.012, 0, 1.04],
      [0, 0.011, 1.19],
    ]) {
      let a = outline(w - inset, lo + inset, hi - inset, z + dz, r);
      for (let i = 0; i < a.length; i++) {
        let j = (i + 1) % a.length;
        if (last) quad(last[i], last[j], a[j], a[i], tone(col, t), 20);
      }
      last = a;
    }
    for (let j = 0; j < last.length; j++)
      tr(last[j], last[(j + 1) % last.length], [0, (hi + lo) / 2, z - 0.005], col);
  }
  pad(0.18, 0, 0.273, -0.064, 0.124, leather, 0.036);
  pad(0.184, 0.088, 0.277, -0.089, 0.046, 0x79462a, 0.035);
  let rim = outline(0.164, 0.109, 0.257, -0.095, 0.026);
  for (let i = 0; i < rim.length; i++) {
    const p = rim[i],
      q = rim[(i + 1) % rim.length];
    beam(p, q, 0.0031, edge, 4);
    const count = Math.ceil(hypot(p[0] - q[0], p[1] - q[1]) / 0.013);
    for (let j = 0; j < count; j++) {
      let point = (u) => [mixAt(p[0], q[0], u), mixAt(p[1], q[1], u), -0.099];
      beam(point(j / count), point((j + 0.57) / count), 0.0014, thread, 4);
    }
  }
  for (let s of [-1, 1]) {
    const X = 0.114 * s;
    box(X, 0.053, -0.097, 0.031, 0.216, 0.012, edge, 20);
    for (let i = 0; i < 3; i++) ball(X, 0.179 + i * 0.027, -0.105, 0.003, 0.003, 0.003, 0x2a1812, 5);
    for (let k of [-1, 1]) {
      box(X + 0.021 * k, 0.084, -0.111, 0.007, 0.052, 0.007, brass);
      box(X, 0.106 + k * 0.022, -0.111, 0.046, 0.006, 0.007, brass);
    }
    box(X, 0.104, -0.116, 0.005, 0.028, 0.005, brass);
    ball(X, 0.067, -0.109, 0.006, 0.006, 0.004, brass);
  }
  ball(0, 0.177, -0.096, 0.037, 0.037, 0.006, edge, 12);
  ball(0, 0.177, -0.101, 0.031, 0.031, 0.006, brass, 12);
  ball(0, 0.177, -0.105, 0.026, 0.026, 0.004, 0x33474a, 12);
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    tr(
      [0, 0.177, -0.111],
      [0.026 * sin(a), 0.177 + 0.026 * cos(a), -0.111],
      [0.01 * sin(a + 0.48), 0.177 + 0.01 * cos(a + 0.48), -0.111],
      lining,
    );
  }
}
function wovenScarf(t, w, sw, red, ivory, long) {
  // Movimiento amortiguado según el paso, con un dobladillo de dos colores.
  for (let s of [-1, 1]) {
    let last;
    for (let k = 0; k <= 18; k++) {
      let f = k / 18,
        lift = 0.026 * sin(4 * t - 3 * f) * w * f * f;
      const x = -0.077 + s * (0.042 + 0.016 * f) + 0.035 * f * sw + 0.014 * sin(3.2 * t - 4 * f) * w * f;
      const y = 1.473 - f * ((s < 0 ? 0.341 : 0.234) + (long ? 0.117 : 0)) + 0.015 * f * sw;
      const z =
        -0.139 -
        0.055 * (1 - Math.exp(-7 * f)) -
        0.045 * f * f +
        lift -
        (long ? 0.137 : 0.034) * (1 - Math.exp(-5 * f));
      let row = [];
      for (let j = 0; j <= 6; j++) {
        const u = j / 6 - 0.5;
        row.push([
          x + 0.081 * u,
          y + 0.019 * u * sin(2 * f + s),
          z + 0.009 * sin(u * 8 + f * 3) + 0.011 * u * s,
        ]);
        if (j && last)
          quad(
            last[j - 1],
            last[j],
            row[j],
            row[j - 1],
            k === 16 || k === 14 ? ivory : tone(red, 1.04 + 0.21 * cos(j * 1.6 + f * 3)),
            62,
          );
      }
      last = row;
    }
    for (let [x, y, z] of last) beam([x, y, z], [x + 0.004, y - 0.024, z - 0.003], 0.0026, ivory, 4);
  }
}
function carving(x, L, hw, H, s) {
  // Dovelas y nervios en el plano del portal. Variación determinista.
  for (let k = 0; k < 24; k++) {
    const atv = (q, r, z) => [
      x + q * (hw + r),
      L + ((H + r) * sqrt(max(0, 1 - sq((abs(q) + 0.45) / 1.45)))) / 0.95,
      z,
    ];
    let p = k / 12 - 1 + 0.003,
      q = (k + 1) / 12 - 1 - 0.003;
    quad(
      atv(p, 0.036, 0.262),
      atv(q, 0.036, 0.262),
      atv(q, 0.66, 0.262),
      atv(p, 0.66, 0.262),
      tone(0xe4c49c, 0.9 + 0.086 * cos(k * 6.86)),
      9,
    );
    for (let r of [0.026, 0.17, 0.702])
      beam(atv(p, r, 0.28), atv(q, r, 0.28), 0.038, 0xd4b791, 6, 0.037, 9);
    if (s === 1) {
      for (let i = 0; i < 5; i++) {
        let knot = (u, j) => {
          let v = atv(
            p + (q - p) * u,
            0.443 + 0.041 * sin((k + u) * 3.14 + j * PI),
            0.394 + 0.037 * cos((k + u) * PI + j * PI),
          );
          return v;
        };
        for (let j of [0, 1])
          beam(knot(i / 5, j), knot((i + 1) / 5, j), 0.041, j ? 0xd4aa6e : 0xf0d4a0, 6);
      }
    }
  }
  for (let side of [-1, 1]) {
    for (let k = 0; k < 5; k++)
      box(
        x + side * (hw + 0.344),
        k * 0.399,
        0.251,
        0.633,
        0.384,
        0.069,
        tone(0xdac099, 1 + 0.07 * cos(k * 1.96 + s)),
        9,
      );
    if (s === 1)
      for (let k = 0; k < 52; k++) {
        const point = (i, j) => [
          x + side * (hw + 0.452) + 0.043 * sin(i * 0.735 + j * PI),
          (i * L) / 52,
          0.389 + 0.043 * cos(i * 0.735 + j * PI),
        ];
        for (let j of [0, 1]) beam(point(k, j), point(k + 1, j), 0.046, j ? 0xdeb47d : 0xf0d4a0, 6);
      }
  }
  ball(x, L + H + 0.386, 0.395, 0.247, 0.251, 0.068, 0x927157, 15);
  ball(x, L + H + 0.386, 0.433, 0.209, 0.211, 0.061, 0xd9bf95, 15);
  for (let j = 0; j < 8; j++)
    ball(
      x + 0.137 * sin((j * PI) / 4),
      L + H + 0.386 + 0.137 * cos((j * PI) / 4),
      0.488,
      0.038,
      0.038,
      0.029,
      0xb08457,
      6,
    );
}
function arcadeDetail(c, h, r, H, w, i) {
  const sand = 0xe6d6c0;
  for (let j = 0; j < 13; j++) {
    let a = (j * PI) / 13 + 0.006,
      b = ((j + 1) * PI) / 13 - 0.006;
    const point = (p, d, z) => [c + (r + d) * cos(p), h + (r + d) * sin(p), z];
    quad(
      point(a, 0, 0.367),
      point(b, 0, 0.367),
      point(b, 0.274, 0.367),
      point(a, 0.274, 0.367),
      tone(sand, 0.95 + 0.06 * cos(j * 1.46)),
      9,
    );
  }
  box(c, h + r - 0.16, 0.39, 0.293, 0.48, 0.194, sand, 9);
  for (let y of [H + 0.07, H + 3.06, H + 5.88]) box(c, y, 0.462, w, 0.109, 0.406, stone, 9);
  for (let [y, ht] of [
    [H + 0.4, 2.1],
    [H + 3.4, 1.83],
  ]) {
    box(c, y + ht, 0.422, 1.63, 0.153, 0.332, sand, 9);
    box(c, y + ht + 0.144, 0.462, 1.85, 0.066, 0.452, sand, 9);
    for (let s of [-1, 1]) box(c + s * 0.693, y - 0.05, 0.391, 0.114, ht + 0.056, 0.236, sand, 9);
  }
  for (let j = 0; j < 6; j++) panel(c - w / 2, 0.504 + 0.435 * j, 0.327, 0.527, 0.021, 0x937760);
  for (let s of [-1, 1]) {
    let x = c + 0.66 * s;
    tr([x, H + 0.31, 0.419], [x, H, 0.406], [x, H + 0.31, 1.04], stone, 9);
  }
}
function stoneworkDetail(w, h, base, id, trim) {
  for (let side of [-1, 1]) {
    for (let y = 0, k = 0; y < h - 0.44; y += 0.458, k++) {
      let W = (k % 2 ? 0.28 : 0.427) * (id % 2 ? 0.93 : 1);
      box(
        ((w - W - 0.031) * side) / 2,
        y,
        0.145,
        W,
        0.448,
        0.149,
        tone(0xe3cbae, 0.88 + 0.113 * cos(k * 2.35)),
        9,
      );
    }
  }
  box(0, 0.062, 0.141, w, 0.245, 0.238, 0x847366, 7);
  box(0, base - 0.194, 0.168, w, 0.038, 0.336, tone(trim, 0.79), 6);
  box(0, h - 0.308, 0.14, w, 0.095, 0.32, 0xc3aa8c, 9);
}

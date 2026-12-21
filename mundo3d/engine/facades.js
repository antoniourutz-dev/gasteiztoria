function windowF(x, y, z, w, h, trim, c, detail, bal = false, modern = false) {
  const f = detail > 0 ? 0.09 : 0.055;
  panel(x, y - f, z, w + 2 * f, h + 2 * f, trim, 6);
  panel(x, y, z + 0.018, w, h, white, modern ? 42 : rnd() < 0.16 ? 41 : 40, true);
  if (!detail) return;
  panel(x, y - 0.048, z + 0.039, 0.054, h + 0.073, trim);
  for (let j = 1; j <= 3; j++) panel(x, y + (h * j) / 4, z + 0.042, w, 0.034, trim);
  if (epoch >= 7 && detail == 2 && !bal) {
    for (let s of [-1, 1])
      for (let q = 1; q <= 10; q++)
        panel(x + s * w * 0.79, y + (q * h) / 11, z + 0.06, w * 0.436, 0.029, tone(c, 0.57));
  }
  box(x, y - 0.15, z, w + 0.32, 0.14, 0.32, stone, 9);
  for (let i of [-1, 1]) {
    box(x + (i * (w + f)) / 2, y, z + 0.024, f, h, 0.1, trim, 6);
    if (detail == 2 && !bal) {
      let X = x + i * w * 0.79;
      box(X, y, z, w * 0.46, h, 0.1, c, 6);
      for (let q of [0.14, h - 0.18]) panel(X, y + q, z + 0.063, w * 0.45, 0.09, c, 18);
    }
  }
  if (!bal) return;
  box(x, y - 0.16, z + 0.26, w + 0.65, 0.14, 0.89, stone, 9);
  for (let p of [0.12, 0.87, 0.96]) box(x, y + p, z + 0.675, w + 0.57, 0.035, 0.035, iron);
  for (let i = -6; i <= 6; i++) {
    let X = x + ((w + 0.5) * i) / 12;
    panel(X, y - 0.03, z + 0.681, 0.028, 1, iron);
    if (i % 3 == 0) box(X, y + 0.38, z + 0.68, 0.055, 0.12, 0.055, iron);
  }
  for (let i of [-1, 1]) {
    box(x + i * (w + 0.52) * 0.5, y + 0.96, z + 0.34, 0.04, 0.04, 0.7, iron);
    for (let j = 1; j <= 4; j++)
      box(x + i * (w + 0.52) * 0.5, y, z + j * 0.133, 0.021, 0.95, 0.021, iron);
  }
  if (rnd() < 0.4) {
    box(x, y + 0.67, z + 0.8, 0.7, 0.21, 0.23, 0xa54d34);
    for (let j = 0; j < 11; j++)
      ball(
        x + rnd() * 0.65 - 0.32,
        y + 0.94 + rnd() * 0.13,
        z + 0.82,
        0.083,
        0.09,
        0.09,
        pick([0x4d612c, 0x324924, 0xb13537, 0xf4c977]),
        4,
      );
  }
}
function roof(w, d, h, p, t = 11, gap = 0.43) {
  let a = w / 2 + gap;
  for (let i of [-1, 1]) {
    let z = i * (d / 2 + gap);
    quad([-a, h, z], [a, h, z], [a, h + p, 0], [-a, h + p, 0], 0xffffff, t);
    box(0, h - 0.19, z, w + gap * 2, 0.19, 0.15, wood, 18);
    tr([a * i, h, z], [a * i, h, 0], [a * i, h + p, 0], 0xb8a282, 4);
  }
  box(0, h + p - 0.07, 0, w + gap * 2, 0.17, 0.22, t == 12 ? 0x976f3e : 0xc38963, t);
}
function goth(x, y, z, w, h) {
  let b = h - w * 0.82;
  panel(x, y, z, w, b, white, 43, true);
  arch(x, y + b, z + 0.019, w, h - b, w * 0.09, stone, 9, true, 0x394751);
  for (let i of [-0.5, 0, 0.5]) box(x + i * w, y, z, w * (i ? 0.085 : 0.045), b, 0.15, stone, 9);
  for (let i of [-0.25, 0.25])
    arch(
      x + i * w,
      y + b - w * 0.23,
      z + 0.053,
      w * 0.46,
      w * 0.44,
      0.065,
      stone,
      9,
      true,
      0x465059,
      0,
      8,
    );
  box(x, y - 0.16, z, w + 0.39, 0.18, 0.47, stone, 9);
  for (let i = -2; i <= 2; i++) panel(x, y + b * (0.5 + 0.18 * i), z + 0.04, w, 0.041, iron);
}
function cordonFront(w, h, near) {
  let stoneBase = 0xd2b99b,
    rich = 0xc39e83,
    grid = 0x443832;
  panel(0, -1, 0.056, w, h + 1, rich, 9);
  panel(0, -0.7, 0.079, w, 5.75, stoneBase, 9);
  let X = w * 0.151;
  for (let s of [-1, 1]) {
    let x = s * X,
      hw = w * 0.093,
      L = 2.16,
      H = 1.89;
    panel(x, -0.45, 0.138, hw * 2, L + 0.45, 0x684d3c, 6);
    arch(x, L, 0.16, hw * 2, H, 0.931, stoneBase, 9, true, 0x6a5242, 0, 20);
    for (let t of [-1, 1]) {
      let u = x + t * (hw + 0.345);
      box(u, -0.25, 0.148, 0.64, L + 0.26, 0.25, stoneBase, 9);
      box(u, L - 0.16, 0.21, 0.94, 0.17, 0.41, stone, 9);
      box(u, -0.12, 0.17, 0.87, 0.38, 0.38, stone, 9);
    }
    if (near) {
      carving(x, L, hw, H, s);
      for (let j = -10; j <= 10; j++) {
        let u = j / 10,
          y = L + (H * sqrt(1 - sq((abs(u) + 0.45) / 1.45))) / 0.95;
        box(x + u * hw, 0, 0.183, 0.034, y, 0.053, grid);
      }
      for (let j = 1; j <= 11; j++) {
        let y = j * 0.34,
          dy = max(0, (y - L) / H),
          wd = hw * min(1, max(0, 1.45 * sqrt(max(0, 1 - sq(dy * 0.95))) - 0.45));
        box(x, y, 0.19, wd * 2, 0.031, 0.045, grid);
      }
      box(x, 0, 0.207, 0.061, 3.98, 0.058, grid);
      for (let d of [-0.13, 0.13]) ball(x + d, 1.03, 0.236, 0.05, 0.058, 0.046, brass);
      if (s == 1) {
        arch(x, L, 0.341, hw * 2 + 0.81, H + 0.386, 0.088, 0xf1d1a5, 9, true, 0, 0, 26);
        for (let d of [-1, 1]) {
          let u = x + d * (hw + 0.46);
          beam([u, 0, 0.336], [u, L, 0.336], 0.071, 0xf4d3a5, 8);
          for (let q of [0.44, 0.56, 0.67]) ball(u, q, 0.336, 0.11, 0.08, 0.113, 0xe3c291);
        }
      }
    }
    let side = s * w * 0.382;
    panel(side, 0, 0.144, 1.22, 2.2, white, 40, true);
    arch(side, 2.21, 0.17, 1.22, 0.55, 0.18, stone, 9, false, 0x413b30);
    for (let j = -2; j <= 2; j++) panel(side + j * 0.236, 0, 0.212, 0.028, 2.23, iron);
  }
  for (let y of [5.06, 6.64, h - 1.11, h - 0.23]) box(0, y, 0.19, w, 0.14, 0.45, stone, 9);
  for (let [i, f] of [0.122, 0.354, 0.646, 0.882].entries()) {
    let x = (f - 0.5) * w;
    panel(x, 5.32, 0.132, 1.45, 1.29, white, 41, true);
    for (let y of [6.9, 10.43])
      windowF(x, y, 0.19, 1.46, 2.33, 0x6c513d, wood, near ? 1 : 0, epoch >= 7);
  }
  for (let i of [-1, 0, 1]) {
    let x = i * w * 0.294;
    box(x, 4.29, 0.214, 0.46, 0.54, 0.24, stone, 9);
    tr([x - 0.23, 4.32, 0.34], [x + 0.23, 4.32, 0.34], [x, 4.02, 0.34], 0xc6ad8c);
    panel(x, 4.28, 0.344, 0.086, 0.51, 0x614836);
    panel(x, 4.54, 0.345, 0.33, 0.083, 0x614836);
  }
  for (let i = 0; i < 20; i++) box(((i - 9.5) * w) / 20, h - 0.43, 0.271, 0.13, 0.22, 0.71, wood, 18);
  box(0, h - 0.19, 0.205, w, 0.193, 1.05, wood, 6);
}
function arcade(x, z, rot, n, w, cloister = false, houses = false) {
  at(x, z, rot, () => {
    let h = cloister ? 2.45 : 3.34,
      r = w / 2 - 0.29,
      H = h + r + 0.31,
      W = n * w;
    for (let i = 0; i <= n; i++) {
      let u = i * w - W * 0.5;
      box(u, -1, 0, 0.53, h + 1, 0.65, stone, 9, true);
      box(u, h - 0.18, 0, 0.84, 0.18, 0.88, stone, 9);
      box(u, 0, 0, 0.78, 0.45, 0.82, stone, 9);
      if (i == n) break;
      let c = u + w / 2;
      for (let j = 0; j < 12; j++) {
        let p = (PI * j) / 12,
          q = p + PI / 12,
          l = c + r * cos(p),
          a = h + r * sin(p),
          m = c + r * cos(q),
          b = h + r * sin(q);
        quad([l, a, 0.29], [m, b, 0.29], [m, H, 0.29], [l, H, 0.29], 0xd4c4ae, 9);
        quad([l, a, 0.29], [m, b, 0.29], [m, b, -0.29], [l, a, -0.29], stone, 9);
      }
      arch(c, h, 0.323, r * 2, r, 0.22, stone, 9, false);
      if (houses) {
        arcadeDetail(c, h, r, H, w, i);
        windowF(c, H + 0.4, 0.407, 1.26, 2.1, wood, wood, 1, true);
        windowF(c, H + 3.4, 0.407, 1.14, 1.83, wood, wood, 1);
        if (!houses.pass) door(c, 1.93, 3.54, false, wood, -3.12);
      }
    }
    box(0, H, -1.7, W, houses ? 5.97 : 0.49, 4, stone, 9);
    if (!houses || !houses.pass) box(0, -1, -4.18, W, H + 1, 1.7, stone, 9, true);
    box(0, H, 0.19, W, 0.18, 0.61, stone, 9);
    let y = H + (houses ? 6 : 0.47);
    quad(
      [-W / 2, y, 0.87],
      [W / 2, y, 0.87],
      [W / 2, y + 1.47, -4],
      [-W / 2, y + 1.47, -4],
      0xffffff,
      11,
    );
    box(0, y - 0.14, 0.78, W, 0.2, 0.29, wood, 18);
    if (!houses)
      for (let i = 0; i < n; i++) panel((i + 0.5) * w - W / 2, 0.72, -3.28, 1.01, 1.8, white, 40, true);
  });
}

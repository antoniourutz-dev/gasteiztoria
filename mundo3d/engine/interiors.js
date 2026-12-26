function lightCandle(x, y, z) {
  form(
    x,
    z,
    [
      [y, 0.071],
      [y + 0.044, 0.071],
      [y + 0.09, 0.02],
      [y + 0.2, 0.019],
      [y + 0.242, 0.063],
      [y + 0.255, 0.063],
      [y + 0.255, 0],
    ],
    brass,
    12,
  );
  beam([x, y + 0.252, z], [x, y + 0.455, z], 0.031, 0xffe6b8, 9);
  ball(x, y + 0.486, z, 0.019, 0.045, 0.02, 0xffb33b, 9);
  form(
    x,
    z,
    [
      [y + 0.452, 0.016],
      [y + 0.48, 0.027],
      [y + 0.553, 0],
    ],
    0xffb657,
    8,
    47,
  );
  addLight(x, y + 0.52, z, 1.08);
}
function longTable(x, z, w, d) {
  box(x, 0.804, z, w, 0.104, d, 0xc28355, 18, true);
  for (let i of [-1, 1])
    for (let s of [-1, 1]) {
      let X = x + i * (w / 2 - 0.133),
        Z = z + s * (d / 2 - 0.124);
      form(
        X,
        Z,
        [
          [0, 0.079],
          [0.06, 0.105],
          [0.15, 0.079],
          [0.488, 0.066],
          [0.547, 0.095],
          [0.61, 0.069],
          [0.83, 0.083],
        ],
        wood,
        9,
        6,
      );
    }
}
function volumes(x, z) {
  box(x, 0, z, 2.14, 2.87, 0.33, 0x68432e, 17, true);
  for (let j = 0; j < 7; j++) {
    let h = 0.17 + j * 0.38;
    box(x, h, z + 0.16, 2.14, 0.055, 0.32, 0xc89b6a, 6);
    for (let i = 0; i < 19; i++) {
      let c = pick([0x92391c, 0x644939, 0x2a5451, 0x595839, 0x322c34]),
        X = x - 0.901 + i * 0.1;
      let H = 0.217 + rnd() * 0.104;
      box(X, h + 0.054, z + 0.197, 0.095, H, 0.24, c, 20);
      for (let y of [0.093, H]) panel(X, h + y, z + 0.322, 0.079, 0.014, brass);
    }
  }
}
function nave(k) {
  let sacred = k == 1 || k == 6,
    dark = 0x735236,
    off = 0xf4dbc1;
  floorQ(0, 0, 0, 10.4, 12.4, off, k == 4 ? 14 : sacred ? 3 : 17);
  floorQ(0, 0, 5.86, 10.4, 12.4, dark, 6);
  let dim = k == 4;
  for (let a = 0; a < 4; a++)
    at(0, 0, a * half, () => {
      let w = a % 2 ? 12 : 10,
        z = a % 2 ? -5 : -6;
      box(0, 0, z - 0.1, w + 0.4, 6, 0.2, off, sacred ? 9 : dim ? 6 : 16);
      box(0, 0, z + 0.04, w, 0.36, 0.078, dark, sacred ? 9 : 6);
      if (a == 2) door(0, 1.63, 2.65, sacred, 0x965c34, z + 0.09);
      for (let x of [-w * 0.435, 0, w * 0.435]) {
        if (a == 2 && !x) continue;
        if (sacred) {
          form(
            x,
            z + 0.241,
            [
              [0, 0.27],
              [0.259, 0.31],
              [0.457, 0.197],
              [3.451, 0.165],
              [3.64, 0.291],
              [3.79, 0.356],
            ],
            stone,
            10,
            9,
          );
          for (let i of [-1, 1])
            beam(
              [x + i * 0.172, 0.23, z + 0.206],
              [x + i * 0.172, 3.55, z + 0.206],
              0.063,
              stone,
              10,
              0.065,
              9,
            );
        } else if (a !== 0 || x) box(x, 0, z + 0.106, 0.209, 5.86, 0.204, dark, 6);
      }
      for (let s of [-1, 1]) {
        let x = w * s * 0.221,
          h = dim ? 1.06 : sacred ? 2.36 : 1.75,
          y = sacred ? 0.99 : 1.22;
        let windowHere = a % 2 === 1 || (a == 0 && sacred);
        if (windowHere) {
          if (sacred) arch(x, y + h, z + 0.102, 1.45, 0.969, 0.16, stone, 9, true, 0x714124);
          panel(x, y - 0.07, z + 0.042, 1.59, h + 0.177, dim ? wood : 0x543329, 6);
          panel(x, y, z + 0.065, 1.341, h, sacred ? 0xeed4b4 : 0xffe0b1, sacred ? 43 : 47, true);
          for (let j = -1; j < 2; j++) box(x + j * 0.336, y, z + 0.112, 0.041, h, 0.06, iron);
          for (let j = 1; j < 5; j++) box(x, y + (h * j) / 5, z + 0.105, 1.37, 0.024, 0.044, iron);
          box(x, y - 0.135, z + 0.162, 1.779, 0.121, 0.32, stone, 9);
          addLight(x, y + 0.78, z + 0.51, 1.27);
        }
        if (sacred) arch(w * 0.216 * s, 3.63, z + 0.303, w * 0.434, 1.628, 0.112, stone, 9, true);
      }
    });
  if (sacred) {
    for (let j = 0; j < 16; j++) {
      let a = (j * PI) / 8,
        r = j % 2 ? 2.02 : 3.021;
      let p = [r * sin(a), 5.31, r * cos(a)],
        q = [0, 5.77, 0];
      beam(p, q, 0.081, stone, 8, 0.112, 9);
      ball(...p, 0.136, 0.092, 0.139, brass, 9);
      for (let s of [-1, 1]) {
        let m = a + (s * PI) / 8,
          h = j % 2 ? 3.021 : 2.02;
        beam(p, [h * sin(m), 5.31, h * cos(m)], 0.078, stone, 8, 0.075, 9);
      }
      if (j % 2 == 0) {
        let scale = min(4.4 / abs(sin(a)), 5.33 / abs(cos(a)));
        beam([scale * sin(a), 3.57, scale * cos(a)], p, 0.173, stone, 11, 0.083, 9);
      }
    }
    ball(0, 5.545, 0, 0.443, 0.269, 0.443, brass, 17);
    if (k == 1) {
      for (let j = 0; j < 16; j++) {
        const T = (v) => [sin((v * PI) / 8), cos((v * PI) / 8)],
          pt = (a, r, y) => [T(a)[0] * r, y, T(a)[1] * r];
        const R = (v) => (v % 2 ? 2.02 : 3.021);
        tr(
          [0, 5.825, 0],
          pt(j, R(j), 5.371),
          pt(j + 1, R(j + 1), 5.371),
          j % 2 ? 0x305570 : 0x326474,
          19,
        );
        tr(
          pt(j, R(j), 5.35),
          pt(j + 1, R(j + 1), 5.35),
          pt(j + 0.5, 4.23, 4.977),
          j % 2 ? 0x9d503b : 0x863c31,
          19,
        );
        beam(pt(j, R(j), 5.238), pt(j + 1, R(j + 1), 5.238), 0.037, brass, 7);
        beam(pt(j, 0.462, 5.634), pt(j, R(j), 5.244), 0.036, brass, 7);
        let pos = pt(j, R(j), 5.235);
        ball(...pos, 0.079, 0.049, 0.079, 0xecc270, 9);
        for (let i = 0; i < 6; i++)
          ball(
            pos[0] + sin((i * PI) / 3) * 0.131,
            5.242,
            pos[2] + cos((i * PI) / 3) * 0.131,
            0.066,
            0.059,
            0.067,
            0xd49946,
            7,
          );
        for (let i = 0; i < 3; i++) {
          let r = 0.83 + 0.36 * i;
          ball(...pt(j + 0.5, r, 5.741 - 0.174 * r), 0.045, 0.023, 0.045, 0xffd48c, 7);
        }
      }
      ringAt(0, 5.277, 0, 0.357, 0.034, brass, 0, 32);
      ball(0, 5.264, 0, 0.336, 0.054, 0.336, 0x7b3226, 15);
      for (let j = 0; j < 8; j++)
        beam([0, 5.17, 0], [0.28 * sin((j * PI) / 4), 5.196, 0.28 * cos((j * PI) / 4)], 0.032, brass);
    }
  } else
    for (let j = -5; j <= 5; j += 2) {
      box(0, 3.76, j, 10, 0.31, 0.237, dark, 6);
      for (let s of [-1, 1]) beam([s * 4.86, 2.494, j], [s * 3.481, 3.87, j], 0.148, wood, 6, 0.154, 6);
    }
  if (!dim && k != 1) {
    let y = sacred ? 3.714 : 2.914;
    beam([0, y, 0], [0, 5.86, 0], 0.025, iron);
    ringAt(0, y, 0, 0.784, 0.053, brass, 0, 32);
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4,
        x = 0.784 * cos(a),
        z = 0.784 * sin(a);
      lightCandle(x, y, z);
      if (j % 2 == 0) beam([0, y + 0.794, 0], [x, y, z], 0.016, iron);
    }
  }
  if (k == 1 || k == 6) {
    floorQ(0, 0, 0.009, 2.36, 9.97, k == 1 ? 0x842d25 : 0x234551, 20);
    for (let s of [-1, 1]) for (let d of [1, 1.116]) floorQ(s * d, 0, 0.013, 0.043, 9.974, brass);
    for (let j = -5; j <= 5; j++) {
      let x = 0.679 * (j % 2 ? 1 : -1);
      for (let s of [-1, 1])
        beam([x, 0.017, j * 0.8], [x + s * 0.21, 0.017, j * 0.8 + 0.28], 0.012, brass, 4);
    }
    longTable(0, -4.34, 4.14, 0.931);
    for (let i of [-1, 1]) {
      lightCandle(i * 1.63, 0.917, -4.34);
      lightCandle(i * 1.36, 0.917, -4.34);
    }
    if (k == 1) {
      for (let s of [-1, 1])
        at(s * 3.13, -1, 0, () => {
          box(0, 0, 0, 1.49, 0.674, 0.77, 0x995831, 6, true);
          box(0, 0.667, 0, 1.524, 0.083, 0.814, 0x613720, 17);
          for (let v of [-1, 1]) box(v * 0.514, 0.015, 0, 0.074, 0.764, 0.838, brass);
          box(0, 0.484, 0.413, 0.18, 0.211, 0.073, iron);
          lightCandle(-0.36, 0.759, 0);
          wicker(0.284, 0, 0.754, 1);
        });
    } else {
      box(0, 1.354, -5.51, 0.189, 2.92, 0.17, brass);
      box(0, 3.343, -5.5, 1.718, 0.181, 0.18, brass);
      for (let i of [-1, 1])
        for (let j of [-2, -0.37, 1.29, 2.948]) {
          box(i * 2.83, 0.442, j, 2.793, 0.126, 0.52, wood, 6, true);
          box(i * 2.83, 0.424, j + 0.253, 2.796, 0.623, 0.091, dark, 6);
          for (let s of [-1, 1]) box(i * 2.83 + s, 0.01, j, 0.164, 0.434, 0.481, wood, 6);
        }
    }
  } else {
    if (k == 3 || k == 5) {
      for (let x of [-3.34, -1.13, 1.13, 3.34]) volumes(x, -5.66);
      for (let s of [-1, 1]) at(s * 4.78, 0, -s * half, () => volumes(0, 0));
    } else {
      box(0, 0, -5.561, 3.961, 5.893, 0.823, 0xdbbca3, 7, true);
      box(0, 0.025, -5.031, 2.61, 1.731, 0.244, 0x443028, 4);
      box(0, 1.741, -5.09, 3.26, 0.162, 0.52, wood, 6);
      for (let i = -1; i <= 1; i++)
        beam([i * 0.277 - 0.416, 0.09, -4.841], [i * 0.316 + 0.336, 0.184, -4.481], 0.097, 0x553320, 9);
      addLight(0, 0.853, -4.213, 2.65);
      for (let s of [-1, 1]) {
        barrel(s * 2.867, -4.947);
        barrel(s * 3.534, -5.136);
      }
    }
    for (let s of [-1, 1]) {
      longTable(s * 2.789, -0.237, 1.19, 3.344);
      for (let j = 0; j < 4; j++) {
        let z = -1.427 + j * 0.772;
        if (j == 0 || j == 3) lightCandle(s * 2.789, 0.914, z);
        else if (k == 5 || k == 3) {
          at(s * 2.666, z, 0.21 * j, () => {
            box(0, 0.91, 0, 0.718, 0.044, 0.429, 0x724324, 20);
            for (let i of [-1, 1]) {
              box(i * 0.167, 0.952, 0, 0.318, 0.016, 0.401, 0xfff0ce);
              for (let j = 0; j < 9; j++)
                floorQ(i * 0.167, j * 0.038 - 0.16, 0.971, 0.263, 0.005, 0x413022);
            }
          });
        } else {
          wicker(s * 2.789, z, 0.908, 1.28);
          for (let i = 0; i < 6; i++)
            marketFruit(
              s * 2.789 + 0.154 * sin(i),
              1.147,
              z + 0.147 * cos(i),
              i % 2 ? 0xc6381e : 0xd2912d,
            );
        }
      }
      box(s * 3.87, 0.396, -0.177, 0.412, 0.092, 2.93, wood, 6, true);
      for (let j of [-1, 1]) box(s * 3.87, 0, -0.177 + j, 0.283, 0.419, 0.146, wood, 6);
    }
    if (k == 5)
      at(0, -3.69, 0, () => {
        longTable(0, 0, 2.21, 1.06);
        for (let s of [-1, 1]) box(s * 0.884, 0.915, 0, 0.26, 1.787, 0.29, wood, 6);
        box(0, 2.449, 0, 2.25, 0.25, 0.367, wood, 6);
        box(0, 1.31, 0, 1.326, 0.203, 0.86, wood, 6);
        beam([0, 1.514, 0], [0, 2.448, 0], 0.147, iron, 14);
        beam([-0.276, 2, 0.027], [1.26, 1.84, 0.687], 0.052, iron);
        for (let j = 0; j < 13; j++) ringAt(0, 1.614 + j * 0.063, 0, 0.144, 0.012, brass);
        box(0, 0.91, 0, 1.286, 0.033, 0.805, 0xfee8c9);
      });
  }
}
function roomBuild() {
  baseX = baseZ = 0;
  loaded = true;
  seed = 788;
  bulbList = [];
  blocks = [];
  people = [];
  polys = [];
  bends.fill(0);
  ptr = 0;
  transform = [0, 0, 1, 0, 0, 1];
  centerPeople = [-3.29, -3.227, 0.6];
  nave(inside);
  solid = ptr / 17;
  staticVersion++;
  engine.workarea(solid, solid);
  engine.climate(-0.51, 1.17, 0, 0.92, 0.61, 0.29, 0, 0, 0, 0.64, 0, 1341);
  engine.bake(solid, 0, 0);
  engine.lightSource(0, 0, 0, 0);
  for (let b of bulbList) engine.lightSource(...b);
  let roles = inside == 2 || inside == 4 ? [3, 6, 2] : [4, 4, 6];
  roles.forEach((role, i) =>
    people.push({
      role,
      i,
      offset: i * 0.27,
      slope: 0,
      dir: i == 0 ? 0.79 : -1.35,
      x: [-3.29, 1.79, 3.61][i],
      z: [-3.227, -0.27, 3.42][i],
      female: i == 1 && inside != 3,
      len: 0,
      col: [0x763328, 0x424e47, 0x3c3c4a][i],
      shirt: 0xc9ac8a,
      hair: 0x3e230e,
      skin: 0xc78e6a,
      scale: 1,
    }),
  );
}
function roomMotion(cam, t) {
  if (inside == 2 || inside == 4)
    for (let i = 0; i < 15; i++) {
      let x = 0.647 * sin(i * 1.71),
        z = -4.716 + 0.153 * cos(i * 2.1);
      form(
        x,
        z,
        [
          [0.131, 0.109],
          [0.289, 0.12],
          [0.44 + 0.17 * cos(8 * t + i * 3), 0.076, 0.042],
          [0.669 + 0.24 * sin(t * 5 + i), 0.001, 0.001, 0, 0.082 * sin(6 * t + i)],
        ],
        i % 2 ? 0xffb331 : 0xff6524,
        7,
        47,
      );
    }
  for (let p of people)
    if (hypot(cam.x - p.x, cam.z - p.z) > 0.65)
      at(p.x, p.z, p.dir, () => human(p, t, 0, true, true), 0.014);
}

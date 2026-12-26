let inside = 0,
  rideType = 0,
  axle = 0,
  speedNow = 0,
  hoof = 0,
  parked = null,
  home = null,
  social = [],
  oldCam = 0,
  enterIndex = -1;
// El carro que espera en la Plaza Nueva desaparece cuando el motor sustituye a los caballos.
const hitched = () => parked && !(parked.street && epoch > 11);
const rooms = [
  null,
  [
    "Casa del Cordón",
    "La sala de la bóveda estrellada",
    6,
    15,
    3,
    9,
    "Sigue con la mirada los nervios de la bóveda. En el centro se cruzan las estrellas y las claves doradas.",
  ],
  [
    "Mesón de la plaza",
    "Una mesa bajo los soportales",
    7,
    15,
    6,
    13,
    "En los bancos se mezclan las conversaciones de los arrieros y de quienes han llegado a la plaza a vender.",
  ],
  [
    "San Francisco",
    "La biblioteca del convento",
    5,
    10,
    5,
    5,
    "Entre los estantes, un lector aprovecha la luz alta. Imaginamos aquí una estancia del convento desaparecido.",
  ],
  [
    "Casa de la aldea",
    "El fuego en la colina",
    0,
    1,
    0,
    2,
    "El humo sube hacia las vigas. Aquí se come, se teje y se guardan las provisiones que durarán todo el invierno.",
  ],
  [
    "Imprenta",
    "Tinta y papel en Cuchillería",
    9,
    12,
    2,
    18,
    "Los cajistas eligen las letras de metal. El componedor reúne los tipos en líneas que luego se entintan y se llevan a la prensa.",
  ],
  [
    "Santa María",
    "Una capilla lateral",
    5,
    15,
    9,
    4,
    "Las vidrieras cambian el color de la piedra a lo largo del día. Mira el arco apuntado y las claves de la bóveda.",
  ],
];
function ringAt(x, y, z, r, w, color, ax = 0, count = 20) {
  let q = (a) => (ax ? [x, y + r * sin(a), z + r * cos(a)] : [x + r * sin(a), y, z + r * cos(a)]);
  for (let i = 0; i < count; i++) beam(q((i * ring) / count), q(((i + 1) * ring) / count), w, color, 6);
}
function mare(t, cycle, move, kind, ridden) {
  let hide = kind == 1 ? 0x894327 : 0x52342a,
    dark = 0x291e1a,
    hair = 0x291d18,
    strap = 0x43281c,
    b = 0.028 * cos(2 * cycle) * move + 0.005 * sin(2 * t),
    nod = 0.027 * sin(t * 1.76) + 0.041 * sin(cycle) * move,
    sway = 0.046 * sin(t * 1.9);
  // A horizontal loft from the croup to the withers.
  let rows = [
    [-0.92, 1.19, 0.014, 0.031],
    [-0.834, 1.215, 0.218, 0.221],
    [-0.66, 1.23, 0.316, 0.311],
    [-0.48, 1.22, 0.326, 0.322],
    [-0.24, 1.17, 0.305, 0.315],
    [0, 1.169, 0.336, 0.334],
    [0.22, 1.179, 0.321, 0.343],
    [0.46, 1.22, 0.297, 0.331],
    [0.63, 1.235, 0.268, 0.317],
    [0.76, 1.21, 0.19, 0.218],
    [0.81, 1.217, 0.025, 0.076],
  ];
  let prev;
  for (let [z, y, w, h] of rows) {
    let a = Array.from({ length: 20 }, (_, i) => [
      w * cos((i * PI) / 10),
      y + b + h * sin((i * PI) / 10),
      z,
    ]);
    if (prev)
      for (let i = 0; i < 20; i++) {
        let j = (i + 1) % 20;
        quad(prev[i], prev[j], a[j], a[i], tone(hide, 1 + 0.097 * sin(((i + 0.5) * PI) / 10)), 20);
      }
    prev = a;
  }
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      let x = 0.186 * s,
        z = 0.532 * f,
        p = cycle + (s > 0 ? PI : 0) + (f < 0 ? PI * 0.77 : 0);
      let u = (((p / ring) % 1) + 1) % 1,
        flight = u > 0.585 ? sin(((u - 0.585) * PI) / 0.415) : 0;
      let d = (u < 0.585 ? 1 - (u * 2) / 0.585 : -cos(((u - 0.585) * PI) / 0.415)) * 0.395 * move,
        lift = flight * 0.224 * move;
      let A = [x, 1.27 + b, z],
        B = [x, 0.858 + b + 0.42 * lift, z - f * 0.107 + d * 0.31],
        K = [x, 0.543 + lift * 0.62, z + (f > 0 ? 0.033 : -0.149) + d * 0.74 + lift * 0.92],
        L = [x, 0.18 + lift, z + d - 0.051],
        T = [x, 0.091 + lift, z + d + 0.021];
      ball(x, 1.14 + b, z, 0.151, 0.312, f == 1 ? 0.211 : 0.25, hide, 12);
      beam(A, B, 0.151, hide, 13, 0.1, 20);
      beam(B, K, 0.108, hide, 12, 0.053, 20);
      ball(...K, 0.063, 0.071, 0.071, tone(hide, 0.77), 10);
      beam(K, L, 0.05, tone(hide, 0.62), 10, 0.036);
      beam(L, T, 0.047, s * f < 0 ? 0xe3ceb2 : dark, 9, 0.051);
      ball(...L, 0.051, 0.056, 0.053, dark, 8);
      form(
        x,
        T[2],
        [
          [0.006 + lift, 0.068, 0.096, 0.023],
          [0.042 + lift, 0.067, 0.088, 0.021],
          [0.115 + lift, 0.047, 0.061, 0],
          [0.12 + lift, 0],
        ],
        0x302a27,
        10,
      );
      if (s * f < 0)
        beam(
          L,
          L.map((v, j) => mixAt(v, K[j], 0.31)),
          0.045,
          0xffefd7,
          10,
          0.048,
        );
    }
  at(
    0,
    0,
    0,
    () => {
      form(
        0,
        0,
        [
          [1.18, 0.215, 0.262, 0.527],
          [1.37, 0.234, 0.324, 0.589],
          [1.557, 0.189, 0.324, 0.663],
          [1.757, 0.134, 0.24, 0.822 + nod],
          [1.933, 0.105, 0.174, 0.944 + nod],
          [2.013, 0.071, 0.103, 1.001 + nod],
        ],
        hide,
        18,
        20,
      );
      for (let i = 0; i < 20; i++) {
        let k = i / 19,
          y = 1.473 + 0.571 * k,
          z = 0.258 + 0.697 * k + nod * k;
        beam(
          [0, y, z],
          [-0.115 - 0.043 * k, y - 0.083 - 0.05 * k, z + 0.029],
          0.045,
          tone(hair, 0.79 + (i % 5) * 0.072),
          6,
          0.011,
        );
      }
      at(0, nod, 0, () => {
        form(
          0,
          0,
          [
            [1.531, 0.067, 0.09, 1.346],
            [1.557, 0.1, 0.132, 1.347],
            [1.633, 0.107, 0.144, 1.308],
            [1.734, 0.105, 0.168, 1.224],
            [1.81, 0.137, 0.216, 1.128],
            [1.924, 0.134, 0.166, 1.078],
            [2.013, 0.1, 0.117, 1.032],
            [2.029, 0, 0, 1.03],
          ],
          hide,
          17,
          20,
        );
        ball(0, 1.593, 1.357, 0.106, 0.081, 0.128, 0x4a3530, 13);
        for (let s of [-1, 1]) {
          let E = [s * 0.131, 1.873, 1.151];
          ball(...E, 0.022, 0.021, 0.027, 0x120f0d, 9);
          ball(s * 0.149, 1.88, 1.154, 0.005, 0.006, 0.007, 0xd1bb93, 6);
          ball(0.073 * s, 1.621, 1.434, 0.02, 0.018, 0.022, 0x150f0e, 7);
          beam([s * 0.066, 1.97, 1.001], [s * 0.109, 2.154, 1.073], 0.048, hide, 10, 0.006);
          beam([s * 0.073, 2.02, 1.035], [s * 0.111, 2.147, 1.072], 0.026, 0x3e281e, 6, 0.003);
          for (let [A, B] of [
            [
              [0.115, 1.965, 1.059],
              [0.137, 1.83, 1.061],
            ],
            [
              [0.137, 1.83, 1.061],
              [0.117, 1.625, 1.29],
            ],
            [
              [0.11, 1.664, 1.295],
              [0, 1.703, 1.433],
            ],
            [
              [0.117, 1.932, 1.1],
              [0, 1.956, 1.213],
            ],
          ])
            beam([s * A[0], A[1], A[2]], [s * B[0], B[1], B[2]], 0.016, strap, 6);
          ball(0.12 * s, 1.642, 1.295, 0.025, 0.026, 0.026, brass);
          let goal = kind == 1 ? [0.164 * s, 1.76, 0.398] : [0.164 * s, 1.439, -1.948];
          let mid = [0.266 * s, kind == 1 ? 1.477 : 1.272, kind == 1 ? 0.85 : -0.238];
          beam([0.121 * s, 1.642, 1.295], mid, 0.011, strap, 5);
          beam(mid, goal, 0.011, strap, 5);
        }
        for (let j = 0; j < 7; j++)
          beam(
            [0, 2.024, 1.05],
            [0.046 * sin(j * 6.66), 1.914, 1.237 - 0.009 * cos(j)],
            0.015,
            hair,
            5,
            0.004,
          );
        beam([0, 1.909, 1.246], [0, 1.698, 1.404], 0.026, 0xffdfbe, 6, 0.012);
      });
    },
    b + nod * 0.5,
  );
  for (let j = 0; j < 16; j++) {
    let C = tone(hair, 1 + (j % 4) * 0.125),
      X = 0.072 * sin(3.21 * j),
      m = -0.939 - 0.049 * cos(3 * j);
    beam([0, 1.398 + b, -0.773], [X, 1.13, m], 0.032, C, 5, 0.029);
    beam([X, 1.13, m], [X + sway, 0.711, m - 0.064], 0.029, C, 5, 0.026);
    beam(
      [X + sway, 0.711, m - 0.064],
      [X * 1.41 + sway * 1.5, 0.394 - 0.084 * sin(j), m - 0.106 + 0.085 * sin(t * 3 + j * 0.31)],
      0.026,
      C,
      6,
      0.007,
    );
  }
  for (let s of [-1, 1]) {
    for (let z of kind == 1 ? [0.162] : [-0.147, 0.474])
      beam([s * 0.032, 1.537 + b, z], [s * 0.355, 1.17 + b, z], 0.035, strap, 7);
    if (kind == 1) {
      box(s * 0.32, 1.103 + b, -0.052, 0.046, 0.33, 0.664, 0x184545, 62);
      box(s * 0.345, 1.117 + b, -0.052, 0.017, 0.024, 0.634, brass);
      box(s * 0.331, 1.131 + b, -0.341, 0.152, 0.263, 0.236, strap, 20);
      box(s * 0.343, 1.246 + b, -0.343, 0.189, 0.124, 0.248, 0xa96a3d, 20);
      box(s * 0.444, 1.195 + b, -0.343, 0.012, 0.075, 0.05, brass);
    }
  }
  if (kind == 1) {
    ball(0, 1.493 + b, -0.061, 0.308, 0.085, 0.393, strap, 15);
    ball(0, 1.537 + b, -0.297, 0.263, 0.102, 0.107, 0x60321b, 14);
  }
}
function carriage(t, dist) {
  let c = 0x1e4943,
    rail = 0xb37940;
  box(0, 0.614, -0.299, 1.378, 0.135, 2.213, 0xae7342, 6);
  box(0, 0.766, -0.683, 1.368, 0.44, 1.414, c, 20);
  box(0, 0.813, 0.202, 1.241, 0.325, 0.538, 0x57261c, 20);
  box(0, 1.111, 0.191, 1.254, 0.127, 0.627, 0x94432e, 20);
  box(0, 1.09, -0.128, 1.298, 0.469, 0.074, c, 20);
  box(0, 1.08, -1.375, 1.413, 0.48, 0.088, c);
  for (let i of [-1, 1]) {
    box(i * 0.68, 0.835, -0.714, 0.074, 0.652, 1.415, c, 6);
    box(0, i < 0 ? 1.544 : 0.838, -1.426, 1.46, 0.043, 0.033, rail);
    box(i * 0.682, 1.474, -0.723, 0.089, 0.059, 1.525, rail, 6);
    for (let j = 0; j < 6; j++) box(i * 0.725, 0.861, -0.22 - j * 0.203, 0.018, 0.514, 0.017, rail);
    beam([i * 0.572, 0.728, 0.562], [i * 0.424, 1.121, 3.319], 0.047, wood, 8);
    beam([i * 0.449, 1.08, 2.98], [i * 0.302, 1.476, 2.65], 0.033, 0x362a1e, 6);
    box(i * 0.577, 0.492, 0.672, 0.242, 0.051, 0.489, iron);
    beam([i * 0.61, 0.766, -1.279], [i * 0.61, 1.245, -1.279], 0.029, iron);
    form(
      i * 0.61,
      -1.44,
      [
        [1.012, 0.07],
        [1.199, 0.099],
      ],
      0xffb04c,
      8,
      47,
    );
    form(
      i * 0.61,
      -1.44,
      [
        [1.199, 0.119],
        [1.297, 0.03],
      ],
      brass,
      8,
    );
  }
  for (let f of [-1, 1]) {
    let r = f == 1 ? 0.406 : 0.559,
      z = f == 1 ? 0.478 : -0.895;
    beam([-0.927, r, z], [0.927, r, z], 0.074, iron, 9);
    for (let i of [-1, 1]) {
      let x = i * 0.839;
      ringAt(x, r, z, r - 0.028, 0.036, iron, 1, 32);
      ringAt(x, r, z, r - 0.073, 0.038, rail, 1, 32);
      for (let j = 0; j < 12; j++) {
        let a = (j * PI) / 6 + dist / r;
        beam([x, r, z], [x, r + (r - 0.075) * cos(a), z + (r - 0.075) * sin(a)], 0.021, rail, 6, 0.016);
      }
      beam([x - 0.104, r, z], [x + 0.104, r, z], 0.084, rail, 11);
      ball(0.949 * i, r, z, 0.042, 0.071, 0.071, brass, 9);
    }
  }
  for (let i = 0; i < 3; i++) {
    box(-0.434 + 0.4 * i, 1.218, -0.74, 0.349, 0.184 + 0.082 * i, 0.551, 0x7d4329, 20);
    box(-0.434 + 0.4 * i, 1.218, -0.745, 0.046, 0.192 + 0.082 * i, 0.574, brass);
  }
}
function conveyance(p, t, kind, heading, rider, dist = 0, v = 0) {
  let q = kind == 2,
    move = fraction(abs(v) * 0.75),
    cy = (dist * ring) / (2.396 + 0.175 * abs(v)),
    lift = q ? 0.304 : 0.705 + 0.034 * move * cos(cy * 2);
  let y = grade(p.x, p.z) + 0.008;
  at(
    p.x,
    p.z,
    PI - heading,
    () => {
      let h = q ? 2.54 : 0,
        delta = grade(p.x + sin(heading) * h, p.z - cos(heading) * h) - y;
      if (q) carriage(t, dist);
      at(0, h, 0, () => mare(t, cy, move, kind, rider), delta + 0.014);
      if (rider) {
        let a = { ...player };
        Object.assign(player, {
          run: 0,
          pace: 0,
          phase: 0,
          wave: 0,
          impact: 0,
          air: 0,
          twist: player.twist * 0.29,
        });
        at(
          0,
          q ? 0.19 : -0.029,
          0,
          () => costume(t, { x: 0, z: 0, preview: true, mounted: kind }),
          lift,
        );
        Object.assign(player, a);
      }
    },
    y,
  );
  if (rider) engine.actor(p.x, p.z, p.x + 0.23, p.z, p.x - 0.23, p.z, 1, 1, 0.91);
}
function canDrive(x, z, a, k) {
  let s = sin(a),
    c = cos(a);
  let test = (X, Z) => openAt(x + Z * s + X * c, z - Z * c + X * s);
  if (!test(0, 0)) return false;
  const pass = alleyPosition(x, z);
  if (
    pass &&
    ((k === 2 && pass.lane.key === "roque") ||
      (pass.lane.key === "anorbin" && epoch >= 9 && pass.d < 12))
  )
    return false;
  for (let [lo, hi, w] of k == 1
    ? [[-0.85, 1.37, 0.32]]
    : [
        [-1.4, 0.75, 0.86],
        [0.8, 3.9, 0.45],
      ]) {
    for (let j = lo; j <= hi + 0.01; j += 0.36)
      if (!test(-w, j) || !test(w, j) || !test(0, j)) return false;
    if (!test(-w, hi) || !test(w, hi) || !test(0, hi)) return false;
  }
  return true;
}
function driveInput(p, dt, F, L, turn, swift) {
  let k = rideType,
    oldX = p.x,
    oldZ = p.z,
    m = player;
  let d = dt / Math.max(1, Math.ceil(dt / 0.05)),
    yaw = clamp(L + turn, -1, 1);
  let desired = clamp(F, -1, 1) * (F < 0 ? 1.99 : swift ? (k == 2 ? 5.4 : 7.8) : k == 2 ? 2.9 : 3.26);
  if (keys.has("Space")) desired = 0;
  for (let j = 0; j < dt - 0.00001; j += d) {
    speedNow = ease(
      speedNow,
      desired,
      keys.has("Space") ? 21 : desired * speedNow < 0 ? 7 : desired ? 2.7 : 5.5,
      d,
    );
    if (abs(speedNow) < 0.02) speedNow = 0;
    let a =
      m.face +
      yaw * d * (k == 2 ? 0.27 + min(0.77, abs(speedNow) * 0.28) : 1.57) * (speedNow < -0.1 ? -1 : 1);
    let u = speedNow * d,
      X = p.x + u * sin(a),
      Z = p.z - u * cos(a);
    if (canDrive(X, Z, a, k)) {
      p.x = X;
      p.z = Z;
      m.face = a;
      axle += u;
    } else if (canDrive(p.x, p.z, a, k)) {
      m.face = a;
      speedNow = 0;
    } else speedNow = 0;
  }
  if (!drag && !document.pointerLockElement && (yaw || F) && !backTime)
    p.a += lineAngle(p.a, m.face) * (1 - Math.exp(-dt * 5.7));
  m.twist = ease(m.twist, yaw, 5, dt);
  m.clock += dt;
  let dist = hypot(p.x - oldX, p.z - oldZ);
  if (sound && audio && (hoof += dist) > 0.57 + 0.048 * abs(speedNow)) {
    hoof = 0;
    for (let i of [0, 0.068]) {
      let now = audio.currentTime + i;
      toneAt(i ? 141 : 96, now, 0.095, 0.123, 0.36);
      toneAt(i ? 713 : 534, now, 0.059, 0.038, 0.61, "triangle");
    }
  }
  return dist;
}

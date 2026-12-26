// Cada perfil comparte coordenadas textiles con el siguiente. Las costuras
// se mueven con el paño y el dibujo no vuelve a empezar en cada triángulo.
function clothStrip(lo, hi, color, tu, tv0, tv1, material = 62, smooth = null) {
  const count = lo.length - 1;
  const way = lo.map((_, j) => {
    const l = max(0, j - 1),
      r = min(count, j + 1);
    const a = [0, 1, 2].map((k) => lo[r][k] + hi[r][k] - lo[l][k] - hi[l][k]),
      b = [0, 1, 2].map((k) => hi[j][k] - lo[j][k]);
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  });
  // En un tubo cerrado, la primera y la última costura comparten normal.
  if (hypot(...lo[0].map((x, k) => x - lo[count][k])) < 1e-4)
    way[0] = way[count] = way[0].map((x, k) => x + way[count][k]);
  for (let j = 0; j < count; j++) {
    let at = (ptr / 17) * 3;
    if (smooth) {
      for (const [side, k] of [[0, j], [0, j + 1], [1, j + 1], [0, j], [1, j + 1], [1, j]]) bend(at++, smooth[side][k]);
    } else for (const k of [j, j + 1, j + 1, j, j + 1, j]) bend(at++, way[k]);
    const u = (j * tu) / count,
      v = ((j + 1) * tu) / count,
      c = typeof color === "number" ? color : color((j + 0.5) / count);
    vertex(lo[j], u, tv0);
    vertex(lo[j + 1], v, tv0);
    vertex(hi[j + 1], v, tv1);
    buf[ptr++] = c;
    buf[ptr++] = material;
    vertex(lo[j], u, tv0);
    vertex(hi[j + 1], v, tv1);
    vertex(hi[j], u, tv1);
    buf[ptr++] = c;
    buf[ptr++] = material;
  }
}

function mantle(t, pace, swing, coat, accent, linen, short) {
  const steps = 64;
  // Distancia desde el cuello, semiancho, fondo, abombamiento.
  const bands = [
    [0, 0.112, 0.103, 0],
    [0.03, 0.158, 0.121, 0.005],
    [0.069, 0.222, 0.15, 0.008],
    [0.096, 0.262, 0.168, 0.009],
    [0.136, 0.293, 0.177, 0.012],
    [0.183, 0.304, 0.183, 0.013],
    [0.235, 0.303, 0.192, 0.013],
    [0.34, 0.317, 0.207, 0.019],
    [0.43, 0.322, 0.215, 0.022],
    [0.56, 0.335, 0.226, 0.025],
    [0.66, 0.346, 0.239, 0.027],
    [0.81, 0.359, 0.254, 0.028],
    [0.926, 0.369, 0.268, 0.03],
    [0.94, 0.37, 0.269, 0.03],
    [0.966, 0.372, 0.271, 0.03],
    [0.979, 0.374, 0.272, 0.03],
    [1, 0.376, 0.274, 0.03],
  ];
  const depth = short ? 0.627 : 0.756;
  let prev,
    last = 0;
  for (const [v, rx, rz, r] of bands) {
    const next = [];
    const fold = (a) =>
      0.57 * cos(10 * a + v * 0.9) + 0.32 * sin(17 * a - 0.7 * v) + 0.19 * cos(23 * a + v * 1.6);
    for (let i = 0; i <= steps; i++) {
      let k = (2 * i) / steps - 1,
        a = k * (1.75 - v * 0.43),
        q = r * fold(a);
      let x = (rx + q) * sin(a) + v * v * (0.013 * sin(t * 1.96 + k) + swing * 0.033),
        y =
          1.469 -
          depth * v +
          v * v * (0.128 * k * k + 0.026 * k + 0.009 * cos(a * 8 + v) + swing * 0.025 * k),
        z =
          -(rz + q) * cos(a) -
          0.039 * v -
          0.018 * sin(v * PI) -
          v * v * (0.044 * pace + 0.009 * sin(t * 2.15 + k + 0.8) + swing * 0.06 * k);
      // El codo levanta la tela al llevar el brazo hacia atrás.
      z -= 0.121 * max(0, k * swing * 1.53) * sin(v * PI * 0.91);
      next.push([x, y, z]);
    }
    if (prev) {
      let dye = v === 0.94 || v === 0.979 ? tone(linen, 0.71) : v === 0.966 ? accent : coat;
      clothStrip(
        prev,
        next,
        (u) => {
          const a = (u * 2 - 1) * (1.75 - v * 0.43);
          return tone(
            dye,
            (0.9 + 0.19 * fold(a) + 0.045 * sin(a * 22)) *
              (1 - 0.18 * Math.exp(-a * a * 2.7 - v * v * 6)),
          );
        },
        1.61,
        last * 1.14,
        v * 1.14,
      );
      for (let i of [0, steps]) beam(prev[i], next[i], 0.004, tone(linen, 0.67), 5);
    }
    prev = next;
    last = v;
  }
  // Capucha caída, con la boca vuelta y un pliegue interior en sombra.
  drape(
    0,
    0,
    [
      [1.132, 0.008, 0.012, -0.266],
      [1.169, 0.067, 0.041, -0.25],
      [1.244, 0.139, 0.065, -0.213, -0.021],
      [1.328, 0.173, 0.089, -0.171, -0.009],
      [1.402, 0.17, 0.078, -0.14, 0.015],
      [1.46, 0.125, 0.088, -0.079],
      [1.473, 0.094, 0.066, -0.069],
    ],
    tone(coat, 0.77),
    40,
    0.062,
  );
  drape(
    0,
    0,
    [
      [1.217, 0.026, 0.02, -0.286],
      [1.282, 0.114, 0.057, -0.204],
      [1.381, 0.148, 0.053, -0.171],
      [1.442, 0.118, 0.043, -0.156],
    ],
    tone(coat, 0.51),
    36,
    0.065,
  );
  for (let s of [-1, 1]) {
    const lip = [
      [0, 1.203, -0.303],
      [s * 0.049, 1.235, -0.299],
      [s * 0.104, 1.298, -0.267],
      [s * 0.145, 1.374, -0.217],
      [s * 0.129, 1.436, -0.139],
      [s * 0.085, 1.47, -0.063],
    ];
    for (let i = 1; i < lip.length; i++)
      beam(lip[i - 1], lip[i], 0.013, tone(coat, 1.04), 9, 0.017, 62);
  }
}
function baldric(leather, cape, swing) {
  const path = [
    [-0.155, 1.403, 0.105],
    [-0.144, 1.46, 0.045],
    [-0.149, 1.47, -0.031],
    [-0.161, 1.424, -0.131],
    [-0.144, 1.377, -0.204],
    [-0.085, 1.29, -0.238],
    [-0.053, 1.243, -0.256],
    [-0.012, 1.188, -0.259],
    [0.046, 1.119, -0.27],
    [0.11, 1.037, -0.281],
    [0.174, 0.953, -0.29],
    [0.204, 0.892, -0.302],
  ];
  for (const face of [-1, 1]) {
    let prev;
    for (let j = 0; j < path.length; j++) {
      let [x, y, z] = path[j];
      if (j >= 3 && (face === 1 || !cape))
        z = [-0.118, -0.134, -0.163, -0.171, -0.174, -0.17, -0.164, -0.145, -0.143][j - 3];
      if (j > 8) x += (swing * 0.012 * (j - 8)) / 3;
      if (cape && face === -1 && j > 7) z -= (j - 7) * 0.011 + player.pace * 0.019;
      const edge = [-1, -0.82, -0.73, 0.73, 0.82, 1].map((k) => [
        x + k * 0.021,
        y + k * 0.016 * fraction((j - 2) * 0.5),
        -face * (z + 0.003 * k * k),
      ]);
      if (prev)
        clothStrip(
          prev,
          edge,
          (u) => tone(leather, u < 0.2 || u > 0.8 ? 0.55 : u < 0.4 || u > 0.6 ? 1.69 : 0.92),
          0.1,
          j * 0.12 - 0.12,
          j * 0.12,
          20,
        );
      prev = edge;
    }
  }
}
function feltHat(tall) {
  const felt = 0x332f2c;
  drape(
    0,
    0,
    [
      [0.147, 0.14, 0.165, 0, 0.006],
      [0.155, 0.145, 0.172, 0, 0.006],
      [0.163, 0.111, 0.128],
      [0.18, 0.104, 0.121],
      [0.207, 0.105, 0.12],
      ...(tall
        ? [
            [0.308, 0.119, 0.133],
            [0.314, 0.118, 0.132],
            [0.318, 0, 0],
          ]
        : [
            [0.231, 0.103, 0.119],
            [0.26, 0.089, 0.102],
            [0.279, 0.059, 0.073],
            [0.288, 0, 0],
          ]),
    ],
    felt,
    44,
    0.007,
  );
  drape(
    0,
    0,
    [
      [0.163, 0.109, 0.126],
      [0.191, 0.11, 0.125],
    ],
    0x1b1716,
    40,
    0.005,
  );
}
// Mechones curvos de grosor decreciente siguiendo el contorno de la nuca.
function hairLocks(f, mane, t, pace) {
  const count = f ? 72 : 62;
  for (let j = 0; j < count; j++) {
    const u = j / (count - 1),
      a = 1.09 + u * (ring - 2.18),
      shade = tone(mane, 1.14 + 0.24 * sin(j * 19.7) + 0.095 * cos(a * 3));
    const sway = sin(j * 3.47) * 0.003 + 0.003 * pace * cos(t * 5 + j * 0.13);
    const end = (f ? 0.015 : 0.048) + 0.038 * (1 + cos(a)) + 0.008 * cos(j * 4.28);
    const strand = (k) => {
      const v = a + 0.113 * (1 - k) + 0.039 * sin(PI * k + a * 2.35);
      const w = 0.096 + 0.004 * cos(j * 1.1) + 0.004 * sin(PI * k) - 0.014 * k * k;
      return [
        sin(v) * w + k * k * sway,
        0.179 + 0.007 * sin(j * 3.01) * (1 - k) - (0.179 - end) * k,
        (0.111 + 0.009 * sin(PI * k) - 0.008 * k * k) * cos(v) - 0.015 - k * (f ? 0.027 : 0.01),
      ];
    };
    let head = strand(0);
    for (let k = 1; k <= 4; k++) {
      let next = strand(k / 4);
      beam(head, next, 0.011 - (k - 1) * 0.0017, shade, 5, k === 4 ? 0.001 : 0.011 - k * 0.0017, maneMaterial());
      head = next;
    }
  }
}
function gatheredHair(mane, ribbon) {
  ball(0, 0.098, -0.128, 0.074, 0.065, 0.067, tone(mane, 0.85), 16, maneMaterial());
  for (let j = 0; j < 20; j++) {
    const u = (j * ring) / 20;
    const path = (k) => [
      0.077 * sin(u + k * 0.61) * sin(PI * k),
      0.099 + 0.066 * cos(u + k * 0.61) * sin(PI * k),
      -0.131 + 0.067 * cos(PI * k),
    ];
    for (let k = 0; k < 6; k++)
      beam(path(k / 6), path((k + 1) / 6), 0.008, tone(mane, 1.21 + 0.26 * cos(j * 3)), 5);
  }
  beam([-0.076, 0.042, -0.13], [0.067, 0.151, -0.122], 0.006, 0xd4a35a, 7);
  ball(0.069, 0.153, -0.125, 0.013, 0.012, 0.014, ribbon, 8);
}
function brooch(x, y, z, scale, gem) {
  at(
    x,
    z,
    0,
    () => {
      const metal = 0xd4aa68;
      ball(0, 0, 0, 0.026, 0.026, 0.008, 0x966531, 10);
      for (let j = 0; j < 12; j++) {
        let a = (ring * j) / 12;
        ball(0.022 * sin(a), 0.022 * cos(a), 0.008, 0.004, 0.004, 0.004, metal, 6);
      }
      ball(0, 0, 0.009, 0.014, 0.014, 0.011, gem, 10);
      ball(-0.005, 0.007, 0.019, 0.003, 0.003, 0.002, 0xffeed4, 5);
    },
    y,
    scale,
  );
}
function pilgrimCollar(t, pace, swing, trim, dye) {
  // Trenzado sobre el cuello del manto y borla en movimiento.
  for (let i = 0; i < 34; i++) {
    const q = (j, s) => {
      let a = (j / 34) * 2.62 - 1.31;
      return [
        0.15 * sin(a),
        1.417 + 0.009 * cos(a * 3) + 0.003 * s * sin(4 * j),
        -0.156 * cos(a) - 0.024 + 0.003 * s * cos(4 * j),
      ];
    };
    for (let s of [-1, 1]) beam(q(i, s), q(i + 1, s), 0.0028, s === 1 ? trim : dye, 4);
  }
  let x = 0.014 * sin(t * 2.35) + swing * 0.031,
    y = 1.066 + 0.014 * abs(swing),
    z = -0.304 - 0.021 * pace;
  beam([0, 1.206, -0.305], [x, y + 0.061, z], 0.005, tone(trim, 0.77), 6);
  ball(x, y + 0.059, z, 0.013, 0.014, 0.014, 0xbb8b55, 8);
  form(
    x,
    z,
    [
      [y, 0.022, 0.021],
      [y + 0.033, 0.012, 0.014],
      [y + 0.051, 0.008, 0.007],
    ],
    dye,
    10,
    62,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * ring;
    beam(
      [x + 0.01 * sin(a), y + 0.033, z + 0.01 * cos(a)],
      [x + 0.022 * sin(a), y - 0.006 * cos(a * 5), z + 0.023 * cos(a)],
      0.0024,
      i % 3 ? dye : trim,
      4,
    );
  }
}

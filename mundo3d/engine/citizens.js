const stories = [
  [
    "Alaia",
    "Tejedora",
    "Al amanecer, la hierba me moja el borde de la falda. En casa hemos dejado la lana al lado del fuego. Si se humedece, hoy nos costará el doble hilarla.",
  ],
  [
    "Eneko",
    "Campesino",
    "Mi padre plantó aquel manzano antes de levantar la casa. Cuando regreso de la Llanada, busco sus ramas para saber cuánto me falta.",
  ],
  [
    "Mikel",
    "Cantero",
    "Cuando suena la última campana todo el mundo se apresura. Yo siempre me vuelvo un instante. Quiero ver la sombra que hace la muralla sobre los campos.",
  ],
  [
    "Elvira",
    "Alfarera",
    "En casa aún hay olor a humo. Hemos vuelto a encender el horno y, por primera vez en semanas, traigo cántaros para vender.",
  ],
  [
    "Garazi",
    "Aprendiz",
    "Mi hermano y yo hemos bajado desde lo alto. Mi madre dice que en esta ladera pronto habrá tantos talleres que no se distinguirá un martillo de otro.",
  ],
  [
    "Lope",
    "Cuchillero",
    "Hoy dicen que vivimos en una ciudad. Mi taller mide lo mismo que ayer. Pero al grabar el nombre de Vitoria en una hoja, la mano me tiembla un poco.",
  ],
  [
    "Inés",
    "Costurera",
    "De pequeña, mientras mi madre hablaba con los mercaderes, seguía con el dedo el cordón de piedra del portal. Ahora es mi hija quien me pide que paremos.",
  ],
  [
    "Simón",
    "Recadero",
    "Cruzo la plaza bajo los arcos cuando llueve. Conozco las losas que se mueven. Si pisas una de ellas llegas a casa con las medias empapadas.",
  ],
  [
    "Jacinta",
    "Cestera",
    "Cada jueves traigo los cestos por pares. Al volver, si queda alguno sin vender, mi hijo lo lleva en la cabeza como si fuese una corona.",
  ],
  [
    "Ramón",
    "Mozo de estación",
    "Antes sabía que había llegado el tren por el silbido. Ahora lo sé por el tropel de maletas y pasos que sube desde la estación.",
  ],
  [
    "Felisa",
    "Vendedora de fruta",
    "Los días de mercado guardo la manzana más roja debajo del mostrador. A las doce mi hija sale de la escuela y viene corriendo por esta calle. Siempre sabe dónde buscar.",
  ],
  [
    "Julián",
    "Tipógrafo",
    "Dos años han pasado y sigo diciéndoles a los clientes que giren junto al convento. Hasta que uno me mira, se me olvida que ya no está.",
  ],
  [
    "Pilar",
    "Tendera",
    "Si cierras los ojos, puedes orientarte por los olores. El pan a un lado, las manzanas al otro. Mi madre me enseñó así el camino del mercado.",
  ],
  [
    "Andrés",
    "Mecánico",
    "Hoy he pasado con la bici por donde comprábamos el pescado. Sin la cubierta del mercado, la plaza parece el doble de grande.",
  ],
  [
    "Nerea",
    "Estudiante",
    "Siempre quedamos en la plaza de los Fueros. Mi abuelo sigue llamándola la plaza del mercado. Un día le pediré que me dibuje dónde estaba cada puesto.",
  ],
  [
    "Unai",
    "Fotógrafo",
    "Mi amona me enseñó una foto del mercado. He vuelto con su cámara y llevo un rato intentando encontrar desde dónde la sacó. Me gustaría poder enseñarle las dos fotos juntas.",
  ],
];
function cast() {
  let n = epoch,
    idx = 0;
  function add(x, z, toX = x, toZ = z, dir = 0, role = -1) {
    let i = idx++,
      female = role == 0 ? [0, 3, 4, 6, 8, 10, 12, 14].includes(n) : rnd() < 0.48;
    let col = pick([
      0x424a51, 0x535348, 0xa34b38, 0x425955, 0x69554b, 0x775241, 0x303641, 0x354552, 0x613935,
      0xc1894f,
    ]);
    if (role == 0) col = n < 5 ? 0x874125 : n >= 13 ? 0x425970 : 0x9c4333;
    people.push({
      i,
      x,
      z,
      toX,
      toZ,
      dir,
      role,
      female,
      col,
      shirt: pick([0xc3b7a3, 0xd3be9c, 0xaaa18d, 0xc0ad98]),
      hair: pick([0x34251c, 0x65503a, 0x37302a, 0x644331, 0x97866e]),
      skin: pick([0xc98969, 0xb98567, 0xd69773, 0xdca67f]),
      scale: (female ? 0.94 : 0.99) + rnd() * 0.066,
      len: hypot(x - toX, z - toZ),
      offset: rnd(),
      speed: 0.89 + rnd() * 0.48,
    });
  }
  seed = 3953 + n * 5;

  if (annex()) {
    const train = annex() === 8,
      x = train ? -23.5 : -331.5,
      z = train ? 731.7 : 389.5;
    centerPeople = [x + 3, z + 2, 1.2];
    add(x + 3, z + 2, x + 3, z + 2, 1.2, 0);
    for (let i = 0; i < 15; i++) {
      const side = i % 2 ? 1 : -1,
        u = side * (train ? 2 + rnd() * 2.9 : 3 + rnd() * 12);
      if (train) add(x + u, z - 42 + rnd() * 31, x + u, z + 10 + rnd() * 30);
      else add(x + u, z - 6, x + u, z + 11 + rnd() * 9);
    }
    return;
  }
  let a = lifePosition(n);
  centerPeople = a;
  add(a[0], a[1], a[0], a[1], a[2], 0);
  function foot(x, z, X = x, Z = z, dir = 0, role = -1) {
    let r = hypot(X - x, Z - z),
      count = Math.ceil(r / 0.67) || 1;
    for (let j = 0; j <= count; j++)
      if (!openAt(mixAt(x, X, j / count), mixAt(z, Z, j / count))) return;
    add(x, z, X, Z, dir, role);
  }
  if (n < 2) {
    foot(20.3, -140, 20.3, -140, -1.47, 6);
    foot(19.2, -140, 19.2, -140, 1.62, 3);
    foot(19, -154, 19, -115);
    foot(17.2, -125, 17.4, -156);
    foot(21.54, -136, 21.54, -136, -1.34);
    foot(19.2, -145, 18.3, -111);
    foot(15.6, -146, 15.6, -146, 0.98);
    return;
  }
  if (n >= 4) {
    foot(172.9, 112.3, 172.9, 112.3, 1.94);
    foot(176.88, 115.75, 176.88, 115.75, -1.45);
    foot(177.71, 128, 172.29, 103);
    foot(169.45, 88, 174.77, 114);
  }
  if (n >= 7) {
    for (let j = 0; j < 20; j++) {
      let x = 40 + (j % 2 ? 1 : -1) * (6 + rnd() * 17),
        z = 272 + rnd() * 47;
      if (j % 3 == 0) foot(x, z, x, z, PI * rnd());
      else foot(x, z, x + rnd() * 6 - 3, z > 296 ? 274 : 315);
    }
  }
  if (n >= 4 && n <= 10) {
    foot(141, 217, 198, 219);
    foot(176, 216, 135, 216);
    foot(158, 276, 158, 299, 0, 1);
    foot(176, 299, 176, 276, 0, 1);
    foot(150, 288, 158, 288, 0, 1);
  }
  if (n >= 9) {
    foot(202, 364, 230, 367);
    foot(218, 370, 208, 369);
    foot(209, 370, 209, 370, -2.61);
    foot(206.7, 368, 206.7, 368, 0.7);
  }
  if (n >= 2) for (let j = 0; j < 7; j++) foot(5 + j * 5.2, -149, 6 + j * 5.2, -126);
  if (n >= 9 && n <= 11 && distanceFrom(40, 295) < 78) {
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        let x = 40 + s * 22,
          z = 282 + j * 8;
        foot(x + s * 0.74, z, x + s * 0.74, z, -s * half, 2);
        foot(x - s * 1.22, z + 0.45, x - s * 1.22, z + 0.45, s * half + 0.175, 3);
      }
  }
  if (n >= 10 && n <= 12 && distanceFrom(216, 372) < 79) {
    for (let j of [-1, 1]) {
      let x = 216 + j * 11;
      foot(x, 372.83, x, 372.83, PI, 2);
      foot(x + 0.41, 370.56, x + 0.41, 370.56, -0.11, 3);
      foot(x + 3.46, 370.42, x + 3.46, 370.42, 1.8, 6);
      foot(x + 4.6, 370.31, x + 4.6, 370.31, -half, 3);
    }
  }
  if (n >= 5 && n < 11 && distanceFrom(166, 275) < 88) {
    foot(154.61, 286, 154.61, 286, -2.14, 4);
    foot(154.74, 285, 154.74, 285, -0.39, 6);
  }
  if (n >= 7 && distanceFrom(40, 295) < 92) {
    for (let [x, z] of [
      [22, 314],
      [35, 307],
      [45, 271],
      [54, 284],
      [53, 314],
      [30, 289],
    ]) {
      foot(x, z, x, z, 1.45, 6);
      foot(x + 1.23, z + 0.18, x + 1.23, z + 0.18, -1.66, n >= 13 ? 4 : 6);
    }
    foot(47, 316, 46, 276, 0, 5);
    foot(29, 276, 29, 312, 0, 5);
  }
  if (n >= 4) foot(176.67, 117.23, 172.38, 91.27, 0, 5);
  let ix = 0;
  for (let [name, l] of geo.R) {
    ix++;
    if (!name || lanes.some((l) => l.title === name && epoch < l.first)) continue;
    for (let k = 1; k < l.length; k++) {
      let p = l[k - 1],
        q = l[k],
        dx = q[0] - p[0],
        dz = q[1] - p[1],
        r = hypot(dx, dz);
      if (r < 3.6 || distSegment(baseX, baseZ, p, q) > 64 * 64) continue;
      seed = ix * 15401 + k * 2341;
      let m = Math.ceil(r / 18);
      for (let j = 0; j < m; j++) {
        let t = (j + 0.5) / m,
          x = p[0] + t * dx,
          z = p[1] + t * dz;
        if (epoch < zone(x, z) >> 2 || distanceFrom(x, z) > 66 || (r < 6 && rnd() < 0.6)) continue;
        for (let s of [-1, 1]) {
          let a = s * (0.38 + rnd() * 0.74),
            X = x + (a * dz) / r,
            Z = z - (a * dx) / r,
            b = (s * 0.49) / m;
          if (rnd() < 0.16)
            foot(X, Z, X, Z, atan2(-dz * s, -dx * s) + 0.55, (ix + j) % 9 == 3 && epoch >= 6 ? 4 : -1);
          else foot(X - dx * b, Z - dz * b, X + dx * b, Z + dz * b);
        }
      }
    }
  }
}
function locationAt(p, t) {
  if (p.agenda) return actDay(p, t);
  let { x, z, toX, toZ, len, dir, offset, speed } = p;
  if (p.job) return [x, z, dir, 0];
  if (!len) return [x, z, dir + 0.057 * sin(t + offset * 9), 0];
  if (env.weather == 2) speed *= 1.19;
  else if (env.weather === 3) speed *= 0.82;
  let l = (t * speed + (len + 0.72) * offset * 2) % (2 * len + 1.44),
    d = fraction(min(l, 2 * len + 0.72 - l) / len),
    step = PI * (fraction((l - len) / 0.72) + fraction((l - 2 * len - 0.72) / 0.72));
  return [
    x + (toX - x) * d,
    z + (toZ - z) * d,
    atan2(toX - x, toZ - z) + step,
    t * speed * 5.32 + offset * 25,
  ];
}
// Pechera que sigue la curva del torso: cada fila da altura, semiancho y fondo.
function shirtFront(rows, b, color) {
  for (let k = 1; k < rows.length; k++) {
    const [y0, x0, z0] = rows[k - 1],
      [y1, x1, z1] = rows[k];
    tr([-x0, y0 + b, z0], [x0, y0 + b, z0], [x1, y1 + b, z1], color, 62);
    tr([-x0, y0 + b, z0], [x1, y1 + b, z1], [-x1, y1 + b, z1], color, 62);
  }
}
function human(p, t, g, near, medium) {
  let { female: f, skin, shirt, col, hair, i } = p,
    N = near ? 12 : medium ? 8 : 5;
  const dress = attire(p);
  col = dress.coat;
  shirt = dress.linen;
  let skinTone = faceId(p);
  skin = skinTone == 4 ? 0x865640 : skinTone == 2 || skinTone === 3 ? 0xb88366 : 0xce9779;
  let monk = (p.role == 1 || (p.role == 4 && epoch >= 5 && epoch < 8)) && epoch < 8,
    old = epoch <= 6,
    mid = epoch >= 7 && epoch <= 12,
    skirt = monk || dress.hem !== null,
    coat = monk ? 0x705038 : col;
  let amount = p.lastFoot?.amount ?? (p.len ? 1 : 0),
    capture = capturedPose(g, 0),
    sweep = cos(g - 0.135) * amount,
    walk = !!p.len,
    stride = (1.34 + 0.1 * p.offset) * (1 - min(0.27, 0.63 * abs(p.slope))),
    hip = 0.899 + amount * capture[0],
    b = hip - 0.89 + 0.003 * sin(t * 3 + i),
    pant = dress.leg,
    hem = monk ? 0.112 : (dress.hem ?? 0.112),
    short = hem > 0.25;
  if (!skirt || medium || short)
    for (let s of [-1, 1]) {
      const {
        z: off,
        lift,
        roll,
        lateral: x,
        pole,
      } = capturedStep(g, s, stride, amount, 0, p.slope, capture);
      const up = lift + p.slope * off,
        foot = [x, 0.119 + up, off],
        thigh = [
          s * 0.09 + capture[1] * amount,
          hip + s * amount * capture[25],
          s * amount * capture[26],
        ],
        knee = hingePoint(thigh, foot, [pole, 0, 1], 0.401 + 0.012 * amount, 0.383 + 0.014 * amount);
      if (near && !skirt) trouserLeg(thigh, knee, foot, pant, 0.096, 0.056, 8);
      else {
        // Bajo una falda solo asoma la pantorrilla; con falda larga, el zapato.
        const thin = skirt ? 0.72 : 1;
        if (!skirt) beam(thigh, knee, 0.099, pant, N, 0.078);
        if (!skirt || short) beam(knee, foot, 0.079 * thin, pant, N, 0.051 * thin);
      }
      at(
        x,
        off,
        0,
        () => {
          const shoeStart = ptr;
          form(
            0,
            0,
            [
              [0.015 - 0.119, 0.073, 0.136, 0.047],
              [0.075 - 0.119, 0.074, 0.142, 0.051],
              [0.127 - 0.119, 0.064, 0.076],
              [0.176 - 0.119, 0.055, 0.064],
            ],
            0x362a23,
            N,
          );
          if (medium) rollShoe(shoeStart, roll - p.slope);
        },
        foot[1],
      );
    }
  if (skirt) {
    const apron = !monk && dress.apron;
    // Largo y vuelo de la falda: del tobillo en el XIX a la rodilla en 1956.
    const fall = (y) => hem + ((y - 0.112) * (1.044 - hem)) / (1.044 - 0.112),
      flare = short ? 0.66 : 1;
    if (!near && medium && !short)
      for (let k = 0; k < 6; k++) {
        let a = (k * ring) / 6,
          c = cos(a),
          s = sin(a);
        beam(
          [s * 0.31, 0.145 + b, c * 0.324 + 0.033 * sweep],
          [s * 0.17, 0.965 + b, c * 0.144],
          0.019,
          tone(coat, 0.6),
          5,
          0.012,
        );
      }
    const skirtStart = ptr;
    drape(
      0,
      0,
      [
        [fall(0.112) + b, 0.33 * flare, 0.338 * flare + 0.114 * amount, 0.043 * sweep, 0.012 * sweep],
        [fall(0.157) + b, 0.331 * flare, 0.337 * flare + 0.107 * amount, 0.044 * sweep, 0.012 * sweep],
        [fall(0.33) + b, 0.296 * (short ? 0.75 : 1), 0.298 * (short ? 0.74 : 1) + 0.084 * amount, 0.039 * sweep],
        [fall(0.53) + b, 0.261 * (short ? 0.86 : 1), 0.234 * (short ? 0.88 : 1) + 0.067 * amount, 0.019 * sweep],
        [0.83 + b, 0.219, 0.186],
        [0.94 + b, 0.199, 0.161],
        [1.044 + b, 0.157, 0.127],
      ],
      monk ? coat : tone(coat, 0.92),
      near ? 40 : N + 3,
      0.107,
    );
    // El delantal se corta sobre la misma falda. Copiamos la sección frontal
    // con sus pliegues y un margen mínimo para que no atraviese el tejido.
    if (apron && medium) {
      const end = ptr,
        m = transform;
      for (let j = skirtStart; j < end; j += 17) {
        const x = (arr[j] + arr[j + 5] + arr[j + 10]) / 3 - m[0],
          z = (arr[j + 2] + arr[j + 7] + arr[j + 12]) / 3 - m[1];
        const angle = atan2(x * m[2] - z * m[3], x * m[3] + z * m[2]);
        if (abs(angle) > 0.94) continue;
        const low = min(arr[j + 1], arr[j + 6], arr[j + 11]);
        if (low < m[4] + (max(0.32, hem + 0.05) + b) * m[5]) continue;
        const to = (ptr / 17) * 3,
          from = (j / 17) * 3;
        for (let k = 0; k < 3; k++) bends[to + k] = bends[from + k];
        for (let k = j; k < j + 15; k += 5) {
          arr[ptr++] = m[0] + (arr[k] - m[0]) * 1.038;
          arr[ptr++] = arr[k + 1];
          arr[ptr++] = m[1] + (arr[k + 2] - m[1]) * 1.038;
          arr[ptr++] = arr[k + 3];
          arr[ptr++] = arr[k + 4];
        }
        buf[ptr++] = shirt;
        buf[ptr++] = 62;
      }
    }
  }
  drape(
    0,
    0,
    [
      // Con falda, el cuerpo de la prenda termina bajo el cinturón.
      // Evita que la parte inferior de la chaqueta atraviese el delantal.
      ...(skirt
        ? [[0.985 + b, 0.143, 0.112]]
        : [
            [hip - (old ? 0.31 : dress.modern ? 0.05 : 0.15), old ? 0.236 : 0.2, old ? 0.19 : 0.157],
            [hip - 0.044, 0.193, 0.162],
            [hip + 0.03, 0.184, 0.146],
          ]),
      [1.036 + b, dress.straight ? 0.186 : f ? 0.15 : 0.173, dress.straight ? 0.143 : 0.131],
      [1.095 + b, dress.straight ? 0.189 : f ? 0.164 : 0.18, dress.straight ? 0.145 : 0.139],
      [1.126 + b, dress.straight ? 0.191 : f ? 0.158 : 0.174, dress.straight ? 0.146 : 0.132],
      [1.249 + b, 0.198, 0.148, 0.007],
      [1.311 + b, 0.218, 0.153, 0.008],
      [1.392 + b, 0.227, 0.115],
      [1.432 + b, 0.172, 0.095],
      [1.456 + b, 0.092, 0.084],
    ],
    tone(coat, 1.1),
    near ? 26 : N + 2,
    0.039,
  );
  if (dress.belted || monk)
    form(
    0,
    0,
    [
      [1.026 + b, 0.182, 0.148],
      [1.072 + b, 0.182, 0.147],
    ],
    monk ? 0xd9c38b : 0x49352c,
    N + 2,
  );
  if (dress.shawl && near && !monk) {
    kerchief(b, coat, shirt, old);
  } else if (old || dress.shawl || monk) {
    drape(
      0,
      0,
      [
        [1.35 + b, 0.262, 0.182],
        [1.41 + b, 0.238, 0.156],
        [1.459 + b, 0.137, 0.112],
        [1.49 + b, 0.078, 0.075],
      ],
      monk ? 0x563e32 : f ? shirt : tone(coat, 0.64),
      near ? 24 : N,
      0.039,
    );
    for (let s of [-1, 1])
      beam(
        [s * 0.139, 1.416 + b, 0.119],
        [s * 0.018, 1.335 + b, 0.156],
        0.025,
        monk ? 0x563e32 : shirt,
        7,
        0.021,
        62,
      );
  } else if (dress.modern) {
    // Cuello abierto sobre camiseta o camisa.
    shirtFront([
      [1.45, 0.064, 0.092],
      [1.412, 0.05, 0.112],
      [1.36, 0.027, 0.141],
      [1.3, 0.002, 0.167],
    ], b, shirt);
    for (const s of [-1, 1])
      {
        beam([s * 0.072, 1.452 + b, 0.078], [s * 0.042, 1.385 + b, 0.127], 0.014, tone(coat, 0.8), 6, 0.012, 62);
        beam([s * 0.042, 1.385 + b, 0.127], [s * 0.004, 1.295 + b, 0.166], 0.012, tone(coat, 0.8), 6, 0.008, 62);
      }
  } else if (mid) {
    shirtFront([
      [1.45, 0.07, 0.092],
      [1.392, 0.075, 0.122],
      [1.32, 0.054, 0.164],
      [1.249, 0.031, 0.161],
      [1.142, 0.002, 0.153],
    ], b, 0xe9ddd0);
    shirtFront([
      [1.428, 0.02, 0.108],
      [1.392, 0.013, 0.129],
      [1.32, 0.019, 0.169],
      [1.249, 0.02, 0.167],
      [1.19, 0.002, 0.162],
    ], b, 0x592f2d);
  }
  beam([0, 1.37 + b, 0], [0, 1.548 + b, 0.012], 0.059, skin, N);
  for (let s of [-1, 1]) {
    let swing = walk
        ? -s * sweep * 0.252
        : 0.025 * sin(t * 1.8 + p.offset * 8) + (!f && s == 1 ? 0.037 : 0),
      load = (!p.job && p.role < 2 && !walk && f && s == 1 && epoch < 12) || monk,
      arm = old && !monk ? shirt : coat,
      A = [
        s * 0.2,
        1.373 + b - 0.2 * s * capture[24] * amount,
        walk ? -0.2 * s * capture[2] * amount : 0,
      ],
      wave = 0,
      D = [
        s * (load ? 0.13 : 0.234),
        load ? 1.09 + b : 0.849 + b + abs(swing) * 0.24,
        load ? 0.24 : swing + 0.065,
      ];
    if (s < 0 && p.response != null && t > p.response && t < p.response + 1.6) {
      let u = t - p.response,
        c = tween(min(u, 1.6 - u) * 3);
      wave = c;
      D = [
        mixAt(D[0], -0.424 + 0.093 * sin(u * 13), c),
        mixAt(D[1], 1.711 + b, c),
        mixAt(D[2], 0.167, c),
      ];
    } else if (p.role >= 2) {
      D = townGesture(p, s, t, b);
    } else if (p.job || (s == 1 && walk && env.weather == 2 && epoch >= 8)) {
      if (p.job) D = working(s, t, b);
      else {
        umbrella(p);
        D = [0.175, 1.153, 0.14];
      }
    }
    const B = capturedArm(
      A,
      D,
      s,
      wave,
      capture,
      load || p.role >= 2 || p.job || (s == 1 && env.weather == 2 && epoch >= 8)
        ? 0
        : amount * (1 - wave),
    );
    const slim = epoch >= 10 ? 0.86 : 0.95;
    if (near) {
      sleeves(A, B, 0.084 * slim, 0.071 * slim, arm);
      sleeves(B, D, 0.073 * slim, 0.054 * slim, arm, true);
    } else {
      beam(A, B, 0.086, arm, N, 0.073);
      beam(B, D, 0.078, arm, N, 0.06);
    }
    if (near) {
      let cuff = D.map((a, i) => mixAt(a, B[i], 0.14));
      beam(cuff, D, 0.062 * slim, old ? shirt : tone(arm, 0.86), 12, 0.057 * slim, 62);
      if (!lit()) ball(A[0], A[1] - 0.027, A[2], 0.08, 0.079, 0.086, arm, 11);
    }
    if (near) handPose(B, D, s, skin, load || p.job || p.role >= 2, wave);
    else ball(D[0], D[1] - 0.044, D[2], 0.043, 0.069, 0.049, skin, N);
    if (load && !monk && epoch < 13) {
      form(
        0.195,
        0.256,
        [
          [0.696, 0.15, 0.128],
          [0.911, 0.21, 0.177],
          [0.946, 0.22, 0.186],
          [0.959, 0.19, 0.15],
          [0.86, 0.13, 0.11],
        ],
        0xc99759,
        10,
        17,
      );
      arch(0.195, 0.93, 0.256, 0.32, 0.153, 0.022, 0xb27f44, 0);
      for (let k = 0; k < 4; k++)
        ball(
          0.11 + 0.13 * (k % 2),
          0.939,
          0.199 + floor(k / 2) * 0.099,
          0.062,
          0.064,
          0.054,
          k % 2 ? 0xa0442a : 0xc08338,
          5,
        );
    }
  }
  if (near) {
    if (dress.modern && !monk) {
      // Cazadora con cremallera.
      const zip = [[0.86, 0.161], [0.93, 0.149], [1.036, 0.145], [1.126, 0.148], [1.249, 0.157], [1.3, 0.164]];
      for (let k = 1; k < zip.length; k++)
        beam([0, zip[k - 1][0] + b, zip[k - 1][1]], [0, zip[k][0] + b, zip[k][1]], 0.005, tone(coat, 0.6), 5);
    } else if (!f && !old) {
      for (let j = 0; j < 4; j++) ball(0, 1.056 + b + 0.065 * j, 0.143, 0.011, 0.011, 0.013, brass, 5);
      for (let s of [-1, 1]) {
        tr(
          [s * 0.12, 1.443 + b, 0.081],
          [s * 0.127, 1.36 + b, 0.149],
          [0, 1.16 + b, 0.16],
          tone(coat, 1.29),
        );
        beam([s * 0.089, 1.389 + b, 0.106], [s * 0.025, 1.33 + b, 0.155], 0.022, shirt, 6);
      }
    } else if (!monk && old && !dress.apron) {
      box(0, 1.023 + b, 0.145, 0.076, 0.067, 0.017, brass);
      box(0, 1.037 + b, 0.157, 0.054, 0.041, 0.013, 0x56352c);
      form(
        0.163,
        0.088,
        [
          [0.799 + b, 0.036],
          [0.86 + b, 0.098],
          [0.949 + b, 0.075],
          [1.031 + b, 0.038],
        ],
        0x684333,
        9,
      );
    }
    if (dress.pack) {
      box(0, 0.98 + b, -0.218, 0.3, 0.42, 0.15, tone(dress.leg, 0.9), 62);
      for (let s of [-1, 1])
        for (const [from, to] of [
          [[0.135, 1.43, -0.07], [0.145, 1.43, 0.06]],
          [[0.145, 1.43, 0.06], [0.142, 1.3, 0.128]],
          [[0.142, 1.3, 0.128], [0.15, 1.05, 0.105]],
        ])
          beam([s * from[0], from[1] + b, from[2]], [s * to[0], to[1] + b, to[2]], 0.02, tone(dress.leg, 0.62), 6, 0.02, 62);
    }
  }
  if (near) streetClothes(p, b, coat, old, mid, monk);
  if (!medium) {
    ball(0, 1.599 + b, 0.02, 0.1, 0.132, 0.107, skin, 7);
    ball(0, 1.692 + b, 0, 0.108, 0.073, 0.11, hair, 7);
    return;
  }
  at(
    0,
    0.01,
    (p.gaze || 0) + (walk ? 0.073 * sin(t * 1.33 + p.offset * 8) : 0.155 * sin(t * 0.92 + i)),
    () => {
      if (near) {
        detailedHead(p, t, f, old, mid, walk);
        return;
      }
      let [verts, ind] = heads[1];
      let face = verts.map(([x, y, z]) => [
        x * (f ? 0.953 : 0.93 + 0.06 * (i % 4)),
        y * (f ? 0.965 : 1),
        z * (1 + 0.018 * (i % 3)),
      ]);
      let beard = !f && i % 4 == 0 && epoch < 13;
      for (let tri of ind) {
        let [a, b, c] = tri.map((k) => face[k]),
          y = (a[1] + b[1] + c[1]) / 3,
          x = abs((a[0] + b[0] + c[0]) / 3),
          z = (a[2] + b[2] + c[2]) / 3;
        let clr =
          y > 0.182 && z < 0.058
            ? hair
            : beard && y < 0.025 + x * 0.53 && z < 0.107
              ? tone(hair, 1.27)
              : y < 0.06
                ? tone(skin, 0.94)
                : y > 0.097 && y < 0.133 && x > 0.012 && x < 0.061
                  ? tone(skin, 0.85)
                  : skin;
        tr(a, b, c, clr);
      }
      if (near) {
        for (let s of [-1, 1]) {
          let X = s * 0.033,
            H = f ? 0.111 : 0.116;
          ball(X, H, 0.094, 0.013, 0.0046, 0.005, 0xb99478, 8);
          ball(X, H, 0.1, 0.0044, 0.0042, 0.0027, 0x423629, 6);
          ball(X + 0.001, H + 0.002, 0.103, 0.0008, 0.0008, 0.0008, 0xf5ebd7, 5);
          ball(s * 0.011, 0.068, 0.107, 0.004, 0.002, 0.003, 0x704536, 5);
          ball(0.084 * s, 0.09, 0.006, 0.014, 0.024, 0.016, skin, 7);
          beam([s * 0.02, 0.132, 0.105], [s * 0.052, 0.131, 0.091], 0.0032, hair, 6);
          for (let j = 0; j < 5; j++)
            beam(
              [s * (0.038 + j * 0.01), 0.209, 0.067 - j * 0.009],
              [s * (0.062 + j * 0.006), 0.152, 0.077 - j * 0.016],
              0.009,
              tone(hair, 1 + 0.07 * j),
              5,
              0.004,
            );
        }
        if (beard)
          form(
            0,
            0.063,
            [
              [-0.033, 0.02, 0.031],
              [-0.005, 0.046, 0.048],
              [0.018, 0.052, 0.045],
            ],
            hair,
            11,
          );
        ball(0, 0.042, 0.101, 0.019, 0.0046, 0.005, 0xa54e43, 7);
      }
      for (let s of [-1, 1]) {
        if (!near) ball(0.034 * s, 0.117, 0.094, 0.011, 0.004, 0.006, 0x472d21, 6);
        if (!near) beam([s * 0.019, 0.139, 0.109], [s * 0.054, 0.14, 0.088], 0.0035, hair, 4);
      }
      beam([-0.021, 0.042, 0.101], [0.021, 0.042, 0.101], 0.004, 0x924939, 4);
      form(
        0,
        -0.013,
        [
          [0.045, 0.068, 0.041, -0.045],
          [0.1, 0.089, 0.059, -0.036],
          [0.16, 0.093, 0.092, -0.002],
          [0.199, 0.091, 0.115],
          [0.237, 0.066, 0.081],
          [0.25, 0],
        ],
        hair,
        12,
      );
      if (f) {
        ball(0, 0.121, -0.077, 0.091, 0.112, 0.085, hair, 9);
        if (epoch <= 10) {
          form(
            0,
            -0.008,
            [
              [0.153, 0.103, 0.096],
              [0.19, 0.108, 0.13],
              [0.239, 0.091, 0.128, -0.02],
              [0.257, 0],
            ],
            shirt,
            10,
          );
          ball(0, 0.134, -0.116, 0.104, 0.112, 0.079, shirt, 9);
        }
      } else if (old) {
        if (i % 3)
          form(
            0,
            0.008,
            [
              [0.161, 0.113, 0.124],
              [0.21, 0.117, 0.122],
              [0.285, 0.074, 0.061, 0, 0.038],
              [0.302, 0, 0, 0, 0.061],
            ],
            tone(col, 0.9),
            10,
          );
      } else if (dress.beret || dress.topper) {
        if (dress.topper)
          form(
            0,
            0,
            [
              [0.174, 0.175, 0.19],
              [0.187, 0.177, 0.19],
              [0.192, 0.111, 0.118],
              [0.312, 0.098, 0.105],
              [0.312, 0],
            ],
            0x292a2c,
            12,
          );
        else
          form(
            0,
            0,
            [
              [0.162, 0.097, 0.118],
              [0.19, 0.144, 0.158, 0.013],
              [0.221, 0.141, 0.161],
              [0.254, 0.096, 0.116],
              [0.262, 0],
            ],
            0x25272a,
            12,
          );
      }
    },
    1.492 + b,
  );
}
const closePedestrians = [];
function animate(cam, t) {
  closePedestrians.length = 0;
  let queue = [];
  for (let p of people) {
    if (p.agenda) {
      if (!isAwake(p)) continue;
    } else if (
      p.role >= 2 &&
      (env.hour < 7.7 || env.hour > (p.role == 2 || p.role == 3 ? 18.74 : 20.55))
    )
      continue;
    if (!p.agenda && !p.job && ((dusk > 0.66 && p.i % 4) || (env.weather == 3 && p.i % 3 == 0)))
      continue;
    let [x, z, a, g] = locationAt(p, t),
      D = hypot(x - cam.x, z - cam.z),
      view = (x - cam.x) * sin(cam.a) - (z - cam.z) * cos(cam.a);
    if (cam.actor && D < 13) [x, z] = giveWay(p, x, z, a, cam.actor, t);
    if (cam.actor) {
      let a = cam.actor,
        pd = hypot(a.x - x, a.z - z);
      // Nadie se pega a la cara de quien mira: los vecinos guardan algo más de un metro.
      if (!cam.body && !rideType && pd > 0.02 && pd < 2.6) {
        const room = hypot(pd, 1.25 * (1 - pd / 2.6) + 0.02) / pd,
          X = a.x + (x - a.x) * room,
          Z = a.z + (z - a.z) * room;
        if (!openAt(X, Z)) continue;
        x = X;
        z = Z;
        pd *= room;
      }
      if (rideType && pd < 5) {
        let u = (x - a.x) * sin(player.face) - (z - a.z) * cos(player.face),
          v = (x - a.x) * cos(player.face) + (z - a.z) * sin(player.face);
        let r = rideType == 2 ? 1.42 : 0.99;
        if (abs(v) < r && abs(u) < (rideType == 2 ? 4.7 : 2.6)) {
          let X = x + cos(player.face) * (Math.sign(v || 1) * r - v),
            Z = z + sin(player.face) * (Math.sign(v || 1) * r - v);
          if (!openAt(X, Z)) continue;
          x = X;
          z = Z;
        }
      } else if (pd < 0.51) continue;
      if (
        cam.body &&
        D < cam.distance + 0.25 &&
        view > 0 &&
        abs((x - cam.x) * cos(cam.a) + (z - cam.z) * sin(cam.a)) < 0.493 &&
        pd < cam.distance + 0.47
      )
        continue;
    }
    if (!p.job && hypot(x - centerPeople[0], z - centerPeople[1]) < 1.17) continue;
    if (D > 43 || D < 0.53 || view < -0.3 || view < D * 0.3) continue;
    queue.push({ x, z, a, g, p, D });
  }
  // Con tarjeta gráfica, la figura lejana se recalcula cada dos a cuatro imágenes y entre
  // medias solo se desplaza: se ve igual y deja libre el procesador.
  const spare = !inside && gpuReady() && !reduced,
    detail = spare ? (coarse ? 5 : 8) : 10.5;
  for (let { x, z, a, g, p, D } of queue.sort((a, b) => a.D - b.D).slice(0, coarse ? 14 : 22)) {
    if (ptr > 437000 * 17) break;
    p.slope = D < 15 ? inclineAt(x, z, sin(a), cos(a)) : 0;
    g = paceCitizen(p, x, z, t, g);
    const floorY = pavementAt(x, z);
    if (D < 19 && closePedestrians.length < 96) closePedestrians.push(x, floorY, z, 0.34);
    const lod = D < detail ? 2 : D < 19 ? 1 : 0,
      hold = p.held;
    if (
      spare &&
      hold &&
      hold.lod === lod &&
      hold.epoch === epoch &&
      hold.age < (D < 4 ? 0 : D < 9 ? 1 : D < 16 ? 2 : 3) &&
      hypot(hold.x - x, hold.z - z) < 0.3
    ) {
      hold.age++;
      const from = ptr,
        dx = x - hold.x,
        dy = floorY - hold.y,
        dz = z - hold.z;
      arr.set(hold.mesh, ptr);
      bends.set(hold.bends, (ptr / 17) * 3);
      ptr += hold.mesh.length;
      for (let i = from; i < ptr; i += 17) {
        arr[i] += dx;
        arr[i + 1] += dy;
        arr[i + 2] += dz;
        arr[i + 5] += dx;
        arr[i + 6] += dy;
        arr[i + 7] += dz;
        arr[i + 10] += dx;
        arr[i + 11] += dy;
        arr[i + 12] += dz;
      }
      continue;
    }
    const from = ptr;
    at(
      x,
      z,
      a + (p.job ? 0 : p.len ? 0.059 * cos(g) * p.lastFoot.amount : 0.018 * sin(t * 2 + p.i)),
      () => human(p, t, g, lod === 2 && ptr < 395000 * 17, lod > 0),
      floorY + 0.023,
      p.scale,
    );
    if (spare)
      p.held = {
        lod,
        epoch,
        x,
        y: floorY,
        z,
        age: hold ? 0 : p.i % 3,
        mesh: arr.slice(from, ptr),
        bends: bends.slice((from / 17) * 3, (ptr / 17) * 3),
      };
  }
  beyond(t);
  if (dusk > 0.47 || env.weather == 2 || env.weather == 3) return;
  let c = baseZ - 15;
  for (let j = 0; j < 9; j++) {
    let a = t * 0.22 + j * 0.31,
      d = 14 + j * 0.96,
      x = baseX + cos(a) * d,
      z = c + sin(a) * d;
    at(
      x,
      z,
      -a,
      () => {
        let b = 0.198 * sin(t * 7 + j);
        for (let s of [-1, 1]) tr([0, 0, -0.14], [0, 0, 0.21], [s * 0.39, b, -0.086], 0x292423);
      },
      grade(x, z) + 17 + j * 0.7,
    );
  }
}

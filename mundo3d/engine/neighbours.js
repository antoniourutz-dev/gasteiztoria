// Cada trayecto empieza y termina en un cruce y se mantiene al reconstruir la
// geometría cercana. Horas, oficios y personas son escenas de interpretación.
const errands = [
  ["Inés", "Lleva pan al barrio", 3, "Ane", "Vuelve de la compra", 3],
  ["Martín", "Entrega un encargo", 5, "Iker", "Reparte paquetes", 5],
  ["Catalina", "Trae la compra", 3, "Miren", "Hace la compra", 3],
  ["Pedro", "Entrega un fardo", 5, "Unai", "Lleva un envío", 5],
  ["Teresa", "Trae agua de la fuente", 7, "Nerea", "Fotografía la plaza", 8],
  ["Sancho", "Lleva agua a casa", 7, "Aitor", "Recorre las Escuelas", 8],
  ["María", "Trae fruta", 3, "Leire", "Hace la compra", 3],
  ["Diego", "Reparte mercancía", 5, "Jon", "Hace un reparto", 5],
  ["Juana", "Lleva la cesta", 3, "Irati", "Fotografía Santa María", 8],
];
function populateAlleys() {
  if (epoch < 3) return;
  for (const l of lanes) {
    if (epoch < l.first) continue;
    const i = l.index;
    let j = 0;
    for (const a of l.legs) {
      const length = a.end - a.start;
      if (length < 13) continue;
      const id = j++;
      if (distanceFrom(a.x, a.z) > 57 + length) continue;
      const modern = epoch >= 13,
        odd = id % 2;
      let [name, work, role] = errands[i].slice(modern ? 3 : 0);
      if (!modern && i === 4 && epoch < 7) work = "Lleva agua a casa";
      if (odd) {
        name = (
          modern
            ? ["Mikel", "Ainhoa", "Asier", "Maite", "Gorka", "Alba", "Ander", "Alaia", "Pablo"]
            : ["Andrés", "Ana", "Miguel", "Marina", "Tomás", "Isabel", "Juan", "Lucía", "Antón"]
        )[i];
        role = modern ? (i % 2 ? 3 : 8) : i % 2 ? 7 : 5;
        work = {
          3: "Trae la compra",
          5: "Lleva un encargo",
          7: "Trae agua",
          8: "Busca una vista de la ciudad",
        }[role];
      }
      const sex = (i + id) % 2 === 0;
      let segment;
      for (const offset of [odd ? -0.59 : 0.54, -0.48, 0.29, 0]) {
        const [x, z] = along(l, a.start + 1.9, offset),
          [toX, toZ] = along(l, a.end - 1.9, offset);
        const len = hypot(toX - x, toZ - z);
        let ok = true;
        for (let d = 0; d <= len + 0.34; d += 0.34) {
          const u = min(1, d / len);
          if (!openAt(mixAt(x, toX, u), mixAt(z, toZ, u))) {
            ok = false;
            break;
          }
        }
        if (ok) {
          segment = { x, z, toX, toZ, len };
          break;
        }
      }
      if (!segment) continue;
      const k = i * 7 + id;
      const agenda = [
        name,
        work,
        role,
        role,
        6,
        (modern ? 8 : 6.25) + 0.35 * (k % 5),
        (modern ? 21 : 19.1) + 0.26 * (k % 4),
      ];
      const p = {
        ...people[0],
        ...segment,
        i: 960 + k,
        job: false,
        female: sex,
        role: -1,
        agenda,
        road: l.title,
        offset: ((k * 47 + 17) % 101) / 101,
        scale: 0.951 + 0.021 * (k % 5),
        way: odd,
        col: [0x863b2c, 0x285454, 0x4c5d6e, 0x75624b, 0x905837, 0x5b453f][k % 6],
        shirt: [0xe3d8bd, 0xdbc0a0, 0xb6b8af][k % 3],
        pace:
          (modern ? 1.19 : 1.04) -
          0.51 * abs(inclineAt(segment.x, segment.z, a.dx, a.dz)) -
          (role === 7 ? 0.13 : 0),
      };
      people.push(p);
      social.push(p);
    }
  }
}
// Desplazamiento perpendicular al recorrido, limitado por las paredes.
function giveWay(p, x, z, a, actor, t) {
  const elapsed = clamp(t - (p.lastNear ?? t - 0.05), 0, 0.22);
  p.lastNear = t;
  const dx = actor.x - x,
    dz = actor.z - z,
    dist = hypot(dx, dz);
  const angle = lineAngle(a, atan2(dx, dz));
  const desired =
    abs(angle) < 1.76 && dist < 4.2 && p.role !== 4
      ? clamp(angle, -0.64, 0.64) * tween((4.2 - dist) / 1.8)
      : 0;
  p.gaze = mixAt(p.gaze || 0, desired, 1 - Math.exp(-5.4 * elapsed));
  if (!p.len || p.job || rideType) return [x, z];
  const lateral = dx * cos(a) - dz * sin(a);
  let pass = 0;
  if (dist < 2.5 && abs(lateral) < 0.93) {
    if (!p.side) p.side = abs(lateral) < 0.04 ? (p.i % 2 ? 1 : -1) : -Math.sign(lateral);
    pass = p.side * tween((2.5 - dist) / 1.6) * (0.92 - abs(lateral));
    if (!openAt(x + pass * cos(a), z - pass * sin(a))) {
      if (abs(lateral) < 0.18 && openAt(x - pass * cos(a), z + pass * sin(a))) pass = -pass;
      else pass = 0;
    }
  } else p.side = 0;
  p.shift = mixAt(p.shift || 0, pass, 1 - Math.exp(-7.3 * elapsed));
  const X = x + p.shift * cos(a),
    Z = z - p.shift * sin(a);
  return abs(p.shift) > 0.005 && openAt(X, Z) ? [X, Z] : [x, z];
}
function jugAndLens(role, s, b) {
  if (role === 7) {
    if (s > 0) {
      const c = 0xad6843;
      form(
        0,
        0.348,
        [
          [0.908 + b, 0.076, 0.073],
          [0.936 + b, 0.104, 0.104],
          [1.047 + b, 0.134, 0.131],
          [1.111 + b, 0.113, 0.11],
          [1.18 + b, 0.046, 0.048],
          [1.225 + b, 0.042, 0.044],
          [1.236 + b, 0.053, 0.056],
          [1.25 + b, 0.053, 0.056],
          [1.25 + b, 0.038, 0.041],
          [1.217 + b, 0.035, 0.038],
        ],
        c,
        19,
      );
      form(
        0,
        0.348,
        [
          [1.039 + b, 0.135, 0.133],
          [1.058 + b, 0.133, 0.131],
        ],
        0xf2cc91,
        19,
      );
      for (let j = 0; j < 10; j++) {
        const q = (n) => [
          0.061 + 0.11 * sin((n * PI) / 10),
          1.106 + b + 0.096 * cos((n * PI) / 10),
          0.348,
        ];
        beam(q(j), q(j + 1), 0.015, c, 7);
      }
    }
    return s > 0 ? [0.169, 1.103 + b, 0.346] : [-0.069, 0.921 + b, 0.35];
  }
  if (s > 0) {
    box(0, 1.168 + b, 0.326, 0.214, 0.13, 0.073, 0x252928);
    box(0, 1.286 + b, 0.326, 0.208, 0.017, 0.076, 0xa69b89);
    beam([0, 1.234 + b, 0.362], [0, 1.234 + b, 0.419], 0.052, 0x1d201f, 12);
    beam([0, 1.234 + b, 0.42], [0, 1.234 + b, 0.425], 0.039, 0x476367, 12);
    for (const j of [-1, 1])
      beam([j * 0.102, 1.431 + b, 0.11], [j * 0.099, 1.279 + b, 0.347], 0.006, 0x49332b, 5);
  }
  return [s * 0.11, 1.218 + b, 0.345];
}
function streetClothes(p, b, coat, old, mid, monk) {
  const k = p.i % 5,
    dress = attire(p);
  if (monk) return;
  if (old || mid) {
    const trim = k % 2 ? 0xa47643 : 0x805136;
    for (const s of [-1, 1])
      beam([s * 0.027, 1.041 + b, 0.151], [s * 0.027, 1.069 + b, 0.151], 0.005, 0xe1b16e, 5);
    for (let y of [1.041, 1.069])
      beam([-0.027, y + b, 0.151], [0.027, y + b, 0.151], 0.005, 0xe1b16e, 5);
    if (!p.female && old && k !== 1) {
      form(
        -0.134,
        0.115,
        [
          [0.893 + b, 0.038, 0.03],
          [0.916 + b, 0.073, 0.041],
          [1.018 + b, 0.067, 0.039],
          [1.046 + b, 0.041, 0.027],
        ],
        trim,
        10,
        20,
      );
      ball(-0.135, 0.986 + b, 0.155, 0.01, 0.012, 0.008, 0xe3c184, 6);
    }
    if (mid)
      for (let y of [1.16, 1.216, 1.272, 1.328])
        ball(0.05, y + b, 0.153, 0.008, 0.008, 0.005, 0xd1ad7c, 5);
  }
  const cold = env.weather >= 2;
  if (dress.modern ? cold && k < 3 : cold ? k < 2 : k === 3 && !p.female) {
    const toneScarf = [0x7a3f34, 0xa39a86, 0x34423f, 0x47535f, 0x6e5a3f][k];
    drape(
      0,
      0,
      [
        [1.365 + b, 0.159, 0.138],
        [1.388 + b, 0.176, 0.141],
        [1.418 + b, 0.149, 0.148],
        [1.438 + b, 0.158, 0.146],
        [1.481 + b, 0.109, 0.098],
      ],
      toneScarf,
      19,
      0.062,
    );
    drape(
      0,
      0,
      [
        [1.414 + b, 0.16, 0.152],
        [1.425 + b, 0.157, 0.151],
      ],
      tone(toneScarf, 1.32),
      19,
      0.05,
    );
    for (const j of [-1, 1]) {
      const h = 1.162 + 0.046 * j + b;
      quad(
        [j * 0.045 - 0.036, h, 0.17],
        [j * 0.045 + 0.035, h, 0.17],
        [0.084, 1.405 + b, 0.137],
        [0.016, 1.405 + b, 0.153],
        tone(toneScarf, j === 1 ? 1.17 : 0.83),
        62,
      );
    }
  }
}

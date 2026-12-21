const jobs = [
  ["Elvira", "Reparte la fruta", 3, 2, 6, 6.17, 19.5, 0xa34227],
  ["Lope", "Lleva un encargo", 5, 6, 4, 7.03, 20.78, 0x1f4743],
  ["María", "Hace la compra", 6, 3, 4, 8.52, 20.18, 0x2d455d],
  ["Esteban", "Lee al final de la jornada", 5, 4, 6, 9.12, 21.64, 0x6a4832],
];
function villagers() {
  social = [];
  let sites =
    epoch < 2 ? [0] : epoch < 4 ? [1] : epoch < 7 ? [2, 14, 9, 5, 11] : [6, 2, 9, 11, 14, 12, 13, 10];
  for (let id of sites) {
    let [title, n, start, end] = walks[id],
      dx = end[0] - start[0],
      dz = end[1] - start[1],
      l = hypot(dx, dz);
    if (distanceFrom(start[0], start[1]) > 76) continue;
    for (let j = 0; j < 4; j++) {
      let job = jobs[j],
        off = [0.82, -0.76, 1.366, -1.34][j],
        a = start[0] - (dz / l) * off,
        b = start[1] + (dx / l) * off;
      let free = [];
      for (let h = 0; h <= 24; h++) free.push(openAt(a + (dx * h) / 24, b + (dz * h) / 24));
      let run =
        free
          .map((x) => +x)
          .join("")
          .match(/1+/g)
          ?.sort((x, y) => y.length - x.length)[0] || "";
      if (run.length < 10) continue;
      let f =
          free
            .map((x) => +x)
            .join("")
            .indexOf(run) / 24,
        d = (run.length - 1) / 24;
      let p = {
        ...people[0],
        job: false,
        i: 700 + id * 4 + j,
        female: j % 2 == 0,
        x: a + dx * f,
        z: b + dz * f,
        toX: a + dx * (f + d),
        toZ: b + dz * (f + d),
        offset: j * 0.23,
        scale: [0.972, 1.025, 0.951, 0.998][j],
        col: job[7],
        role: -1,
        agenda: job,
        road: title,
        len: d * l,
        way: j % 2,
        pace: 0.9 + j * 0.102,
      };
      people.push(p);
      social.push(p);
    }
  }
  populateAlleys();
}
function isAwake(p) {
  return env.hour >= p.agenda[5] && env.hour < p.agenda[6];
}
function actDay(p, t) {
  let [name, work, a, b, c, am, pm] = p.agenda,
    h = env.hour,
    stage = h < am + 2 ? 0 : h < 13 ? 1 : h < 15 ? 2 : h < pm - 1.6 ? 3 : 4;
  let base = p.len0 ?? (p.len0 = p.len),
    speedFactor = env.weather === 2 ? 1.19 : env.weather === 3 ? 0.82 : 1,
    s = base / p.pace / speedFactor,
    pause = [4, 7, 24, 9, 5][stage],
    l = (t + p.offset * 19 + stage * 5.7) % (2 * (s + pause)),
    returning = l >= s + pause,
    v = l % (s + pause),
    wait = v >= s,
    f = min(1, v / s);
  if (returning !== !!p.way) f = 1 - f;
  let angle = atan2(p.toX - p.x, p.toZ - p.z) + (returning !== !!p.way ? PI : 0);
  p.len = wait ? 0 : base;
  p.role = wait ? [c, b, 6, b, c][stage] : stage == 2 || stage == 4 ? -1 : a;
  if (epoch < 5 && p.role === 4) p.role = 6;
  p.activity = !isAwake(p)
    ? "En casa"
    : wait
      ? {
          2: "Atiende el puesto",
          3: "Escoge la fruta",
          4: "Lee",
          5: "Entrega el encargo",
          6: "Conversa",
          7: "Descansa con el cántaro",
          8: "Encuadra una foto",
        }[p.role] || "Descansa"
      : stage == 4
        ? "Vuelve a casa"
        : stage == 2
          ? "Va a comer"
          : work;
  return [
    mixAt(p.x, p.toX, f),
    mixAt(p.z, p.toZ, f),
    angle + PI * tween((v - s) / pause),
    wait ? 0 : v * p.pace * speedFactor * 5.36,
  ];
}

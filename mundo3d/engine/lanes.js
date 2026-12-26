// Cada cantón se apoya en el relieve de la calle. Pendiente positiva al subir.
function inclineAt(x, z, dx, dz) {
  if (inside || annex()) return 0;
  return clamp(
    (grade(x + dx * 0.84, z + dz * 0.84) - grade(x - dx * 0.84, z - dz * 0.84)) / 1.68,
    -0.32,
    0.32,
  );
}
function alleyPosition(x = cam.x, z = cam.z) {
  return inside || annex() ? null : closestLane(x, z, epoch);
}
function laneVertex(l, d, off, lift) {
  const [x, z] = along(l, d, off);
  return [x, grade(x, z) + lift, z];
}
function crossing(l, from, to, offset, width, h, c, tex) {
  let last;
  for (let d = from; ; d += 1.35) {
    const u = min(d, to);
    const p = [laneVertex(l, u, offset - width / 2, h), laneVertex(l, u, offset + width / 2, h)];
    if (last) quad(last[0], last[1], p[1], p[0], c, tex, width / 1.7, 0.76);
    if (u === to) break;
    last = p;
  }
}
function soledadGate(l, d) {
  const [x, z, a] = along(l, d);
  atGrade(x, z, -a, () => {
    const stones = 0xd6b991;
    for (const s of [-1, 1]) {
      const x = s * 2.15;
      for (let i = 0; i < 9; i++)
        box(x, i * 0.398 - 0.43, 0, 0.884, 0.395, 1.27, tone(stones, 0.85 + 0.05 * cos(i * 4)), 9);
      box(x, 2.965, 0, 1.15, 0.22, 1.54, stones, 9);
      block(x, 0, 0.9, 1.18);
    }
    for (const z of [-0.638, 0.638]) arch(0, 3.167, z, 3.4, 1.6, 0.54, stones, 9, false, 0, 0, 26);
    for (let i = 0; i < 26; i++) {
      const p = (j, r, Z) => [
        (1.7 + r) * cos((j * PI) / 26),
        3.167 + (1.6 + r) * sin((j * PI) / 26),
        Z,
      ];
      for (const r of [0, 0.54])
        quad(
          p(i, r, -0.64),
          p(i, r, 0.64),
          p(i + 1, r, 0.64),
          p(i + 1, r, -0.64),
          tone(stones, r ? 0.93 : 0.72),
          9,
        );
    }
    box(0, 4.89, 0, 0.43, 0.57, 1.4, stones, 9);
    box(0, 5.4, 0, 0.155, 0.51, 0.126, iron);
    box(0, 5.65, 0, 0.48, 0.083, 0.12, iron);
    for (let s of [-1, 1]) {
      const atZ = s * 0.681;
      box(0, 5.07, atZ, 0.93, 0.125, 0.51, stones, 9);
      panel(0, 5.19, atZ, 0.75, 0.99, 0x423626);
      arch(0, 6.17, atZ, 0.76, 0.35, 0.105, stones, 9, false, 0x423626);
      box(0, 5.18, 0, 0.93, 1.02, 1.35, stones, 9);
      form(
        0,
        atZ + s * 0.071,
        [
          [5.2, 0.28, 0.118],
          [5.35, 0.21, 0.103],
          [5.95, 0.141, 0.097],
          [6.02, 0],
        ],
        0x675644,
        12,
      );
      ball(0, 6.06, atZ + s * 0.09, 0.109, 0.13, 0.097, 0xcba279, 8);
    }
  });
}
const belts = [
  [7, 28],
  [48, 65],
  [85, 101],
  [112, 130],
];
function onBelt(x, z) {
  if (epoch !== 15 || rideType || inside || annex()) return null;
  const h = closestLane(x, z, epoch, 2.1);
  if (h?.lane.index !== 0 || !belts.some(([a, b]) => h.d >= a && h.d < b)) return null;
  const [X, Z] = along(h.lane, h.d, 1.49);
  return hypot(x - X, z - Z) < 0.61 ? h : null;
}
function advanceBelt(dt) {
  if (still || player.air > 0 || guidedWalk() || story || (player.mode === 2 && reduced)) return 0;
  const h = onBelt(cam.x, cam.z);
  if (!h) return 0;
  const [x, z] = along(h.lane, h.d),
    [X, Z] = along(h.lane, h.d + dt * 0.72);
  if (!openAt(cam.x + X - x, cam.z + Z - z)) return 0;
  cam.x += X - x;
  cam.z += Z - z;
  return hypot(X - x, Z - z);
}
function coveredRamp(l, from, to) {
  // Cubierta interpretada. Se mantiene paso libre en el eje peatonal.
  crossing(l, from, to, 1.49, 1.54, 0.12, 0x535e5c, 0);
  for (let d = from; d < to; d += 0.44) {
    beam(laneVertex(l, d, 0.81, 0.149), laneVertex(l, d, 2.14, 0.149), 0.022, 0x9ca5a3, 4);
  }
  for (let d = from; d < to; d += 3.8) {
    let end = min(to, d + 3.8);
    for (let b of [0.74, 2.24]) {
      beam(laneVertex(l, d, b, 0.13), laneVertex(l, d, b, 2.95), 0.05, 0x616969, 7);
      for (let y of [0.33, 1.045, 2.91])
        beam(laneVertex(l, d, b, y), laneVertex(l, end, b, y), 0.052, 0x626e70, 6);
      const [x, z] = along(l, d, b);
      block(x, z, 0.12, 0.12);
    }
    for (let side of [-1, 1]) {
      let e = 1.49 + side * 0.93;
      quad(
        laneVertex(l, d, 1.49, 3.16),
        laneVertex(l, end, 1.49, 3.16),
        laneVertex(l, end, e, 2.94),
        laneVertex(l, d, e, 2.94),
        0x92b0b4,
        0,
      );
      beam(laneVertex(l, d, 1.49, 3.18), laneVertex(l, d, e, 2.97), 0.051, iron, 6);
    }
  }
}
function alleyScenery() {
  if (epoch < 3) return;
  for (const l of lanes) {
    if (epoch < l.first || !l.legs.some((a) => distanceFrom(a.x, a.z) < 112 + a.end - a.start))
      continue;
    const early = epoch < 9,
      narrow = l.key === "roque";
    const width = narrow ? 1.38 : early ? 1.92 : 3.74;
    for (let side of [-1, 1]) {
      crossing(
        l,
        1,
        l.length - 1,
        side * width * 0.5,
        early ? 0.14 : 0.24,
        0.049,
        early ? 0x8c785a : 0xbfb8ab,
        early ? 9 : 2,
      );
      if (!early && !narrow) crossing(l, 1, l.length - 1, side * 1.677, 0.096, 0.057, 0x71675d, 9);
    }
    if (!early && !narrow)
      for (let d = 5; d < l.length - 3; d += 15) {
        for (let j = 0; j < 7; j++) {
          const v = d + 0.056 * j;
          beam(laneVertex(l, v, -1.79, 0.075), laneVertex(l, v, -1.56, 0.075), 0.021, iron, 4);
        }
      }
    // Tramo escalonado en el extremo de Anorbín tras la obra de 1853.
    if (l.key === "anorbin" && epoch >= 9) {
      for (let d = 1; d < 12; d += 0.64) {
        const [x, z, a] = along(l, d);
        atGrade(x, z, -a, () => box(0, -0.116, 0, 3.07, 0.197, 0.648, 0xdbcfb4, 9));
      }
    }
    if (l.key === "soledad") {
      if (epoch === 7 || epoch === 8) soledadGate(l, 88);
      if (epoch === 15) for (let [f, t] of belts) coveredRamp(l, f, t);
    }
  }
}
let climbing = null,
  laneHere = null;
function stopClimb() {
  climbing = null;
}
function travelLane(index, year = epoch, auto = false, down = false) {
  const l = lanes[index];
  if (!l) return;
  let n = max(year, l.first),
    d = down ? l.length - 3 : 3;
  const [x, z, yaw] = along(l, d);
  locate([x, z, yaw + (down ? PI : 0), down ? -0.14 : 0.095], n);
  player.pitch = down ? -0.26 : 0.012;
  if (auto && hypot(x - cam.x, z - cam.z) < 0.25) climbing = { l, d, dir: down ? -1 : 1, beat: 0 };
  updateGuide();
  need = true;
}
export function visitLane(index) {
  travelLane(index, epoch);
}
// Bajada desde el globo o llegada por GPS: el punto transitable más próximo.
export function landAt({ x, z, a = cam.a }, when = epoch) {
  locate([x, z, a, 0.066], when);
  // Se mira hacia donde hay más calle por delante, lo más cerca posible del rumbo que se traía.
  let best = -1;
  for (let i = 0; i < 24; i++) {
    const q = a + (i * ring) / 24;
    let d = 0.6;
    while (d < 34 && openAt(cam.x + sin(q) * d, cam.z - cos(q) * d)) d += 0.8;
    const score = d + 8 * cos(q - a);
    if (score > best) {
      best = score;
      cam.a = player.face = q;
    }
  }
}
export const whereAmI = () => ({ x: cam.x, z: cam.z, a: cam.a });
export function visitPhoto(spot, when = epoch) {
  if (spot === "corcuera" || spot === "ochoa") {
    const house = spot === "corcuera";
    if (house) locate([-41.72, 200.24, 0.645, 0.24], when, "Casa de los Corcuera", [-36.44, 193.55]);
    else locate([-61.97, 81.92, -2.03, 0.095], 12, "Ochoa · Esquina aproximada", [-66.05, 83.80]);
    player.pitch = house ? 0.221 : 0.063;
  } else if (spot === "dato") locate([-23.5, 731.7, PI, 0.03], 9);
  else if (station(spot, epoch)) jump(spot);
}
function guideStep(dt) {
  const trip = climbing;
  const { l, d, dir } = trip;
  const gradeNow = inclineAt(cam.x, cam.z, sin(cam.a), -cos(cam.a));
  const next = clamp(d + dir * dt * (1.55 - 0.99 * max(0, gradeNow)), 2, l.length - 2);
  const [x, z] = along(l, next),
    [tx, tz] = along(l, next + 3 * dir);
  if (!openAt(x, z) || hypot(cam.x - x, cam.z - z) > 0.42) {
    stopClimb();
    note("El paso está ocupado. Puedes continuar a pie.");
    return 0;
  }
  const dist = actorStep(player, dt, x - cam.x, z - cam.z, gradeNow);
  cam.a += lineAngle(cam.a, atan2(tx - x, z - tz)) * (1 - Math.exp(-4.7 * dt));
  cam.x = x;
  cam.z = z;
  trip.d = next;
  const f = dir > 0 ? next / l.length : 1 - next / l.length;
  if (trip.beat === 0 && f > 0.22) {
    note("Entre dos cantones se organizaba una vecindad.", 5000);
    trip.beat++;
  }
  if (trip.beat === 1 && f > 0.58) {
    const words =
      epoch >= 13 && (l.key === "seminario" || l.key === "ana")
        ? "Sigo la cuesta hasta la parte alta. Desde aquí se ve cómo encajan las calles."
        : l.voice;
    note(words + "  ·  Relato de ficción", 6300);
    trip.beat++;
  }
  if (next <= 2 || next >= l.length - 2) {
    stopClimb();
    note("Fin del tramo · Continúa a tu aire o vuelve en sentido contrario.");
  }
  identify();
  return dist;
}
function laneHUD() {
  const el = $("laneAction"),
    available =
      !inside && !rideType && !annex() && route < 0 && !freeTour.active && !story && !guidedWalk();
  laneHere = available ? alleyPosition() : null;
  el.hidden = !laneHere;
  if (!laneHere) return;
  let { lane, d } = laneHere;
  el.textContent = climbing
    ? "Detener · " + Math.ceil(climbing.dir > 0 ? lane.length - d : d) + " m"
    : "Cantón · Historia y paseo";
}
function guidedWalk() {
  return document.body.classList.contains("guided");
}
function laneList() {
  modal(
    "La almendra · " + dates[epoch],
    "Los nueve cantones",
    '<p class="foot">Las calles siguen la curva del cerro. Los cantones las cruzan y comunican las vecindades. Los caños discurrían por detrás de las casas y recogían aguas usadas.</p><div class="agenda">' +
      lanes
        .map(
          (l) =>
            '<button data-canton="' +
            l.index +
            '"><span>' +
            Math.round(l.length) +
            " m · " +
            (l.index < 5 ? "Oeste" : "Este") +
            "</span>" +
            l.title +
            "<small>" +
            l.cross +
            "</small></button>",
        )
        .join("") +
      '</div><p class="foot">Nombres actuales. Los tramos transitables y las épocas de inicio son aproximaciones del modelo.</p>',
  );
  wd.querySelectorAll("[data-canton]").forEach(
    (b) => (b.onclick = () => laneDetails(lanes[+b.dataset.canton])),
  );
}
function laneDetails(l) {
  stopClimb();
  const n = max(epoch, l.first),
    diff = Math.round(grade(...l.points.at(-1)) - grade(...l.points[0]));
  modal(
    "Tramo de " +
      Math.round(l.length) +
      " m · " +
      (diff >= 0 ? "+" : "") +
      diff +
      " m de desnivel aprox.",
    l.title,
    '<div class="laneText"><strong>' +
      l.cross +
      "</strong><p>" +
      l.story +
      "</p><p>" +
      periodNote(l, n) +
      '</p><div class="openTabs">' +
      button("laneUp", "Subir · " + dates[n], true) +
      button("laneDown", "Bajar") +
      button("laneVisit", "Explorar a pie") +
      '</div><p class="foot">Las flechas, WASD o el mando interrumpen la marcha. Las escenas vecinales son recreaciones.</p><h3>De cantón a cantón</h3><p>El tramo de calle entre dos cantones formaba una vecindad. Al fondo de las parcelas, los caños recogían las aguas sucias. Tras la epidemia de 1878 se impulsaron obras de saneamiento.</p><div class="openTabs">' +
      button("laneMore", "Ver los nueve") +
      button("laneDay", "Vida del barrio") +
      '</div><p class="foot">' +
      sources
        .map(([t, h]) => '<a target="_blank" rel="noopener" href="' + h + '">' + t + " ↗</a>")
        .join(" · ") +
      "</p></div>",
  );
  click("laneUp", () => travelLane(l.index, n, true));
  click("laneDown", () => travelLane(l.index, n, true, true));
  click("laneVisit", () => travelLane(l.index, n));
  click("laneMore", laneList);
  click("laneDay", neighborhood);
}
click("laneAction", () => {
  if (climbing) {
    stopClimb();
    laneHUD();
  } else if (laneHere) laneDetails(laneHere.lane);
});

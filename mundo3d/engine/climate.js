let env = { hour: 18.47, weather: 0, strength: 0.84, auto: false, volume: 0.64 },
  sunHour = -12,
  bulbList = [],
  dusk = 0,
  bakePending = false;
function addLight(x, y, z, p = 1) {
  const m = transform;
  bulbList.push([m[0] + x * m[2] + z * m[3], m[4] + y * m[5], m[1] + z * m[2] - x * m[3], p]);
}
function setClimate(t, rebuild = false) {
  let { hour, weather, strength: i } = env;
  const q = ((hour - 7) * PI) / 13,
    visible = sin(q),
    H = max(0.26, visible * 1.52),
    xx = cos(q) / H,
    zz = (0.15 + 0.73 * visible) / H;
  let day = fraction((visible + 0.22) * 3.5),
    gold = fraction(1 - abs(visible - 0.09) * 1.69),
    cloud =
      weather === 0
        ? 0
        : weather === 1
          ? i * 0.88
          : weather === 2
            ? 0.55 + 0.44 * i
            : weather === 3
              ? 0.62 + 0.37 * i
              : 0.32 + i * 0.62;
  let r = weather === 2 ? 0.39 + 0.61 * i : 0,
    f = weather === 4 ? 0.18 + i * 0.9 : 0,
    s = weather === 3 ? 0.47 + i * 0.53 : 0;
  const changed = rebuild || abs(sunHour - hour) > 0.105;
  if (changed) sunHour = hour;
  const b = ((sunHour - 7) * PI) / 13,
    m = max(0.26, sin(b) * 1.52);
  dusk = 1 - day;
  // Con la tarjeta gráfica no hace falta calcular la luz de cada triángulo en el procesador.
  if (!inside && gpuReady()) {
    if (rebuild) bulbList.sort((a, b) => distanceFrom(a[0], a[2]) - distanceFrom(b[0], b[2]));
    bakePending = true;
    return;
  }
  const again = rebuild || bakePending;
  bakePending = false;
  engine.climate(
    cos(b) / m,
    (0.15 + 0.73 * sin(b)) / m,
    grade(baseX, baseZ),
    day,
    gold,
    cloud,
    r,
    s,
    f,
    fraction(visible * 6 + 0.08),
    t,
    1270 + hour * 4 + t * (weather == 2 ? 1.87 : 0.32),
  );
  if (changed || again) {
    engine.bake(solid, baseX, baseZ);
    if (again) {
      engine.lightSource(0, 0, 0, 0);
      bulbList.sort((a, b) => distanceFrom(a[0], a[2]) - distanceFrom(b[0], b[2]));
      for (let L of bulbList.slice(0, 188)) engine.lightSource(...L);
    }
  }
}
function precipitation(t) {
  if (env.weather == 2 || env.weather == 3) engine.weather(env.weather, t, 0.11 + 0.89 * env.strength);
}
function hanging(x, y, z, kind = 0) {
  at(x, z, 0, () => {
    let h = kind === 0 ? 0.34 : 0.24;
    beam([0, y + 0.61, 0], [0, y + 0.61, 0.89], 0.027, iron, 5);
    beam([0, y + 0.16, 0.04], [0, y + 0.61, 0.58], 0.026, iron, 4);
    beam([0, y + 0.6, 0.75], [0, y + 0.16, 0.75], 0.018, iron, 4);
    form(
      0,
      0.75,
      [
        [y - h * 0.56, 0.019],
        [y - h * 0.43, 0.115],
        [y + h * 0.43, 0.175],
      ],
      0xffd791,
      6,
      47,
    );
    form(
      0,
      0.75,
      [
        [y + 0.145, 0.21],
        [y + 0.276, 0.045],
        [y + 0.31, 0],
      ],
      iron,
      6,
    );
    for (let j = 0; j < 6; j++) {
      let a = (j * PI) / 3;
      beam(
        [0.12 * cos(a), y - h * 0.5, 0.75 + 0.12 * sin(a)],
        [0.18 * cos(a), y + 0.15, 0.75 + 0.18 * sin(a)],
        0.013,
        iron,
        3,
      );
    }
    addLight(0, y, 0.86, kind === 0 ? 1.64 : 0.94);
  });
}

// Paisaje sonoro sintetizado en el navegador: no usa grabaciones. Cada fuente tiene su lugar
// en la calle y se oye por el lado del que viene. Los oficios y animales son una interpretación.
let scape = null;
function soundscape() {
  if (scape || !audio) return scape;
  const out = audio.createGain();
  out.connect(mixBus);
  // Reverberación de calle: rebotes tempranos de las fachadas y una cola corta.
  const n = floor(audio.sampleRate * 1.3),
    ir = audio.createBuffer(2, n, audio.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const t = i / audio.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 5.2) * (t < 0.012 ? 0 : 0.55);
    }
    for (const [t, a] of [
      [0.017, 0.8],
      [0.026, -0.6],
      [0.041, 0.5],
      [0.063, -0.35],
    ])
      d[floor((t + ch * 0.003) * audio.sampleRate)] += a;
  }
  const hall = audio.createConvolver(),
    wet = audio.createGain();
  hall.buffer = ir;
  wet.gain.value = 0.18;
  hall.connect(wet);
  wet.connect(out);
  scape = { out, hall, wet, voices: [], rain: null, hum: null, next: {}, talk: null };
  babble();
  const loop = (type, freq, q, gain) => {
    const s = audio.createBufferSource(),
      f = audio.createBiquadFilter(),
      g = audio.createGain();
    s.buffer = amb;
    s.loop = true;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(0, Math.random() * 2);
    return { g, peak: gain };
  };
  scape.rain = loop("bandpass", 3600, 0.35, 0.16);
  scape.drips = loop("highpass", 6400, 0.5, 0.05);
  scape.hum = loop("lowpass", 105, 0.6, 0.62);
  scape.crickets = null;
  return scape;
}
// Murmullo de conversación: voces inventadas de sílabas sin palabras, calculadas fuera del hilo.
async function babble() {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline) return;
  const seconds = 9,
    off = new Offline(1, 22050 * seconds, 22050);
  const vowels = [
    [730, 1090],
    [530, 1840],
    [270, 2290],
    [570, 840],
    [300, 870],
  ];
  for (let v = 0; v < 5; v++) {
    const o = off.createOscillator(),
      f1 = off.createBiquadFilter(),
      f2 = off.createBiquadFilter(),
      g = off.createGain(),
      low = v % 2 ? 176 + v * 9 : 104 + v * 6;
    o.type = "sawtooth";
    f1.type = f2.type = "bandpass";
    f1.Q.value = 6;
    f2.Q.value = 9;
    g.gain.value = 0;
    let t = v * 1.7;
    while (t < seconds - 0.8) {
      // Una frase, y luego un silencio para escuchar.
      const syllables = 4 + floor(Math.random() * 9),
        pitch = low * (0.94 + Math.random() * 0.16);
      for (let k = 0; k < syllables && t < seconds - 0.4; k++) {
        const len = 0.11 + Math.random() * 0.1,
          [a, b] = pick([...vowels]);
        o.frequency.setTargetAtTime(pitch * (1.14 - (0.26 * k) / syllables + Math.random() * 0.07), t, 0.03);
        f1.frequency.setTargetAtTime(a * (v % 2 ? 1.12 : 1), t, 0.022);
        f2.frequency.setTargetAtTime(b * (v % 2 ? 1.12 : 1), t, 0.022);
        g.gain.setTargetAtTime(0.2 * (0.6 + Math.random() * 0.4), t, 0.016);
        g.gain.setTargetAtTime(0.012, t + len * 0.72, 0.022);
        t += len;
      }
      g.gain.setTargetAtTime(0, t, 0.03);
      t += 0.8 + Math.random() * 2.4;
    }
    o.connect(f1);
    o.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(off.destination);
    o.start();
  }
  try {
    const buffer = await off.startRendering();
    for (let i = 0; i < 3; i++) {
      const s = audio.createBufferSource(),
        g = audio.createGain(),
        p = placed(0, 1.5, 0, 2.2);
      s.buffer = buffer;
      s.loop = true;
      s.playbackRate.value = 0.95 + i * 0.055;
      g.gain.value = 0;
      s.connect(g);
      g.connect(p);
      s.start(0, i * 2.7);
      scape.voices.push({ g, p });
    }
  } catch {}
}
function placed(x, y, z, near = 3) {
  const p = audio.createPanner();
  p.panningModel = coarse ? "equalpower" : "HRTF";
  p.distanceModel = "inverse";
  p.refDistance = near;
  p.rolloffFactor = 1.25;
  movePanner(p, x, y, z);
  p.connect(scape.out);
  p.connect(scape.hall);
  return p;
}
function movePanner(p, x, y, z) {
  if (p.positionX) {
    const t = audio.currentTime;
    p.positionX.setTargetAtTime(x, t, 0.05);
    p.positionY.setTargetAtTime(y, t, 0.05);
    p.positionZ.setTargetAtTime(z, t, 0.05);
  } else p.setPosition(x, y, z);
}
// Golpe de ruido filtrado: pasos, cascos, aleteos, agua.
function thud(to, t, type, freq, q, len, gain, sweep = 1) {
  const s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = amb;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(max(30, freq * sweep), t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + min(0.008, len * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f);
  f.connect(g);
  g.connect(to);
  s.start(t, Math.random() * 2);
  s.stop(t + len + 0.02);
}
function pipe(to, t, from, till, len, gain, shape = "sine") {
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.type = shape;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(till, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + min(0.02, len * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(to);
  o.start(t);
  o.stop(t + len + 0.02);
}
// Campana con sus parciales: zumbido, prima, tercera menor, quinta y nominal.
function towerBell(to, t, f, gain) {
  for (const [q, a, len] of [
    [0.5, 0.55, 7],
    [1, 0.8, 5.5],
    [1.19, 0.65, 4.4],
    [1.5, 0.3, 3.2],
    [2, 0.75, 2.8],
    [2.52, 0.3, 1.7],
    [3.01, 0.25, 1.2],
    [4.1, 0.16, 0.7],
  ]) {
    pipe(to, t, f * q, f * q * 0.999, len, gain * a);
    pipe(to, t, f * q * 1.0022, f * q * 1.001, len * 0.9, gain * a * 0.4);
  }
  thud(to, t, "bandpass", f * 5, 2, 0.05, gain * 0.7);
}
function step() {
  if (!sound || !audio) return;
  soundscape();
  const t = audio.currentTime,
    to = scape.out,
    k = 0.85 + Math.random() * 0.3,
    run = 1 + player.run * 0.5;
  const field = !inside && !annex() && wild(cam.x, cam.z);
  if (!inside && env.weather === 3) {
    thud(to, t, "bandpass", 2300 * k, 0.9, 0.17, 0.1 * run, 0.45);
    thud(to, t + 0.05, "highpass", 4200, 0.6, 0.1, 0.03);
    return;
  }
  if (field) {
    thud(to, t, "bandpass", 2900 * k, 0.7, 0.16, 0.036 * run, 0.6);
    thud(to, t, "lowpass", 210, 0.8, 0.09, 0.12 * run);
  } else if (!inside && epoch < 2) {
    thud(to, t, "lowpass", 420 * k, 0.8, 0.12, 0.17 * run, 0.5);
    thud(to, t + 0.03, "bandpass", 1500 * k, 0.8, 0.07, 0.03);
  } else {
    // Tacón y punta sobre la piedra.
    thud(to, t, "bandpass", 1350 * k, 1.6, 0.045, 0.1 * run, 0.7);
    thud(to, t, "lowpass", 185, 0.9, 0.07, 0.2 * run);
    thud(to, t + 0.075 / run, "bandpass", 2300 * k, 1.1, 0.05, 0.038 * run, 0.8);
  }
  if (!inside && env.weather === 2) thud(to, t + 0.02, "bandpass", 3100 * k, 0.8, 0.13, 0.045 * run, 1.6);
}
function hearing() {
  const l = audio.listener,
    y = grade(cam.x, cam.z) + 1.64,
    fx = sin(cam.a),
    fz = -cos(cam.a);
  if (l.positionX) {
    const t = audio.currentTime;
    for (const [k, v] of [
      ["positionX", cam.x],
      ["positionY", y],
      ["positionZ", cam.z],
      ["forwardX", fx],
      ["forwardZ", fz],
    ])
      l[k].setTargetAtTime(v, t, 0.04);
  } else {
    l.setPosition(cam.x, y, cam.z);
    l.setOrientation(fx, 0, fz, 0, 1, 0);
  }
}
let listened = 0;
function nature(dt, dist) {
  if (!sound || !audio) return;
  if (onBelt(cam.x, cam.z) && player.pace < 0.1) dist = 0;
  distance += dist;
  if (distance - prevFoot > 0.75 + 0.61 * player.run) {
    prevFoot = distance;
    step();
  }
  soundscape();
  hearing();
  const t = audio.currentTime,
    next = scape.next;
  const due = (key, low, high, first = 0.5) => {
    if (next[key] === undefined) next[key] = t + (low + Math.random() * (high - low)) * first;
    if (t < next[key]) return false;
    next[key] = t + low + Math.random() * (high - low);
    return true;
  };
  const day = env.hour > 6.6 && env.hour < 20.6,
    calm = env.weather < 2 || env.weather === 4,
    around = (r, y = 8) => {
      const a = Math.random() * ring;
      return placed(cam.x + sin(a) * r, grade(cam.x, cam.z) + y, cam.z + cos(a) * r, 5);
    };
  if (t - listened > 0.45) {
    listened = t;
    const wet = env.weather === 2 ? 0.35 + 0.65 * env.strength : 0;
    scape.rain.g.gain.setTargetAtTime(scape.rain.peak * wet, t, 0.6);
    scape.drips.g.gain.setTargetAtTime(scape.drips.peak * wet, t, 0.6);
    // Rumor del tráfico: apenas unos coches en 1956, constante desde los setenta.
    const traffic = epoch < 12 ? 0 : epoch === 12 ? 0.16 : epoch === 15 ? 0.34 : 0.55;
    scape.hum.g.gain.setTargetAtTime(scape.hum.peak * traffic * (day ? 1 : 0.4), t, 1.2);
    // Cuantas más fachadas cerca, más responde la calle.
    let walls = 0;
    for (let i = 0; i < 8; i++)
      for (const r of [3, 7])
        if (!openAt(cam.x + sin((i * PI) / 4) * r, cam.z + cos((i * PI) / 4) * r)) {
          walls++;
          break;
        }
    scape.wet.gain.setTargetAtTime((0.05 + walls * 0.035) * (env.weather === 3 ? 0.35 : 1), t, 0.7);
    // Las voces siguen a la gente que está más cerca.
    const near = [];
    for (const p of people) {
      if (p.agenda && !isAwake(p)) continue;
      const [x, z] = locationAt(p, tm),
        d = hypot(x - cam.x, z - cam.z);
      if (d < 26) near.push([d, x, z]);
    }
    near.sort((a, b) => a[0] - b[0]);
    scape.voices.forEach((v, i) => {
      const spot = near[[0, 3, 7][i]];
      v.g.gain.setTargetAtTime(spot && day ? 0.5 * min(1, near.length / 5) : 0, t, 0.8);
      if (spot) movePanner(v.p, spot[1], grade(spot[1], spot[2]) + 1.5, spot[2]);
    });
  }
  if (day && calm) {
    // Gorriones en las cornisas; vencejos en grupo sobre los tejados del casco.
    if (due("sparrow", 3, 9)) {
      const p = around(9 + Math.random() * 9);
      for (let i = 0, n = 2 + floor(Math.random() * 5); i < n; i++)
        pipe(p, t + i * (0.13 + Math.random() * 0.07), 3600 + Math.random() * 900, 2700 + Math.random() * 500, 0.055, 0.05);
    }
    if (epoch >= 2 && env.weather < 2 && due("swift", 11, 27)) {
      const p = around(24, 17);
      for (let i = 0; i < 4; i++) {
        const f = 5200 + Math.random() * 1300;
        pipe(p, t + i * 0.17, f, f * 0.86, 0.42 + Math.random() * 0.3, 0.035, "triangle");
      }
    }
  }
  if (epoch < 7 && day) {
    if (due("hen", 6, 17)) {
      const p = placed(18, grade(18, -137) + 0.3, -137, 4);
      for (let i = 0; i < 4; i++) pipe(p, t + i * 0.21, 620 + 140 * (i === 3), 430, 0.1 + 0.16 * (i === 3), 0.11, "triangle");
    }
    if (env.hour < 9.5 && due("rooster", 24, 50, 0.3)) {
      const p = around(30, 2);
      for (const [a, f, g, len] of [
        [0, 640, 760, 0.16],
        [0.22, 700, 830, 0.16],
        [0.44, 830, 980, 0.3],
        [0.76, 960, 520, 0.75],
      ])
        pipe(p, t + a, f, g, len, 0.2, "sawtooth");
    }
  }
  // Caballería por las calles empedradas hasta entrado el siglo XX.
  if (epoch >= 3 && epoch <= 11 && day && due("hoof", 26, 60)) {
    const a = Math.random() * ring,
      side = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < 22; i++) {
      const u = i / 21 - 0.5,
        p = i % 4 ? null : placed(cam.x + sin(a) * 17 + cos(a) * u * 44 * side, grade(cam.x, cam.z), cam.z + cos(a) * 17 - sin(a) * u * 44 * side, 4);
      if (p) scape.cart = p;
      const at0 = t + i * 0.19 + (i % 2) * 0.035;
      thud(scape.cart, at0, "bandpass", 880 + (i % 2) * 260, 4, 0.05, 0.42);
      thud(scape.cart, at0, "lowpass", 160, 1, 0.07, 0.4);
      if (epoch >= 5) thud(scape.cart, at0 + 0.05, "lowpass", 240, 0.7, 0.2, 0.12);
    }
  }
  if (epoch >= 12 && due("car", epoch === 12 ? 28 : 13, epoch === 12 ? 70 : 34)) {
    const p = around(46, 1);
    thud(p, t, "bandpass", 240, 0.8, 3.6, 0.9, 0.55);
    if (epoch < 14) pipe(p, t, 74, 52, 3.2, 0.24, "sawtooth");
  }
  if (epoch >= 13 && day && due("bike", 34, 80)) {
    const p = around(9, 1);
    for (const d of [0, 0.13, 0.42, 0.55]) pipe(p, t + d, 2350, 2340, 0.5, 0.05);
  }
  if (!day && calm) {
    // Autillo en los tejados y grillos donde hay hierba.
    if (due("owl", 3.1, 3.7, 1)) {
      scape.owl ??= around(26, 12);
      pipe(scape.owl, t, 1330, 1240, 0.24, 0.12);
    }
    if (epoch < 4 && due("cricket", 0.5, 0.9))
      for (let i = 0; i < 3; i++) thud(scape.out, t + i * 0.045, "bandpass", 4500, 32, 0.034, 0.16);
  }
  // Las horas suenan desde la torre más próxima.
  if (epoch >= 2 && env.hour >= 6 && env.hour < 22 && due("bell", 55, 130, 0.12)) {
    const tower = Object.values(churchT).sort(
        (a, b) => hypot(a[0] - cam.x, a[1] - cam.z) - hypot(b[0] - cam.x, b[1] - cam.z),
      )[0],
      p = placed(tower[0], grade(tower[0], tower[1]) + 24, tower[1], 22);
    const strikes = min(4, ((floor(env.hour) + 11) % 12) + 1);
    for (let i = 0; i < strikes; i++) towerBell(p, t + i * 2.3, 262, 0.2);
  }
}
let anvilAt = 0;
function worldSound(t) {
  if (inside || !audio || !sound || still || !centerPeople || dusk > 0.78) return;
  if (!scape || t < anvilAt || t - anvilAt > 60) {
    if (t - anvilAt > 60) anvilAt = t;
    return;
  }
  const [x, z] = centerPeople,
    d = hypot(cam.x - x, cam.z - z);
  if (d > 55) return;
  const j = audio.currentTime,
    p = placed(x, grade(x, z) + 1, z, 3.2);
  if ([2, 4, 5].includes(epoch)) {
    // Cantero y cuchillero: dos golpes y un descanso.
    for (const [q, a] of [
      [0, 1],
      [0.42, 0.7],
      [0.84, 1],
    ]) {
      pipe(p, j + q, epoch === 2 ? 1480 : 2650, epoch === 2 ? 1420 : 2630, epoch === 2 ? 0.07 : 0.6, 0.16 * a);
      pipe(p, j + q, epoch === 2 ? 3100 : 4180, epoch === 2 ? 2900 : 4160, epoch === 2 ? 0.05 : 0.4, 0.07 * a);
      thud(p, j + q, "bandpass", 1900, 1.4, 0.05, 0.4 * a);
    }
    anvilAt = t + 1.5 + ((t * 7.3) % 1) * 2.4;
  } else if (epoch === 0 || epoch === 6 || epoch === 11) {
    for (const q of [0, 0.24, 0.52]) {
      thud(p, j + q, "bandpass", 640, 2, 0.08, 0.5);
      thud(p, j + q, "lowpass", 220, 1, 0.09, 0.4);
    }
    anvilAt = t + 2 + ((t * 5.7) % 1) * 3;
  } else if (epoch === 13) {
    for (let k = 0; k < 11; k++) thud(p, j + k * 0.052, "bandpass", 3600, 6, 0.02, 0.22);
    anvilAt = t + 3 + ((t * 3.1) % 1) * 5;
  } else anvilAt = t + 5;
}

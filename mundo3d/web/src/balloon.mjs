// Vuelo en globo por el atlas 3D. El motor (laboratorio3d/web/globo.mjs) dibuja; aquí están el viento,
// el quemador, los mandos y los textos. Es un mirador: no afirma que hubiera globos en esas épocas.
import { atlasToWalk, walkToAtlas } from "./geo.mjs";
const { min, max, sin, cos, hypot, abs, PI, exp, floor } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
const quiet = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");
const HOME = walkToAtlas(40, 20);
const TOWERS = { "catedral-vieja": 62, "san-pedro": 58, "san-miguel": 54, "san-vicente": 52, "catedral-nueva": 48 };
const HEIGHT = { "catedral-vieja": 60, "san-pedro": 54, "san-miguel": 50, "san-vicente": 48, "convento-san-francisco-restos": 20, muralla: 14, estacion: 18, "catedral-nueva": 40 };
const paths = {
  flame: "M12 22c4 0 7-2.7 7-6.6 0-5-4.5-6.4-4-12.4-4 1.6-6 5-5.6 8.2C8 10.5 7.7 9.3 8 8c-2 2-3 4.6-3 7.3C5 19.3 8 22 12 22Z",
  down: "M12 4v15m-6-6 6 6 6-6",
  foot: "M13 4a1.5 1.5 0 1 0 .01 0M6 13l1-4 5-2 3 4 4 1m-7-5-2 7 5 2 1 5m-6-7-2 4-4 3",
  view: "M12 3a6 6 0 0 1 6 6c0 3.5-3 5-4 8h-4c-1-3-4-4.5-4-8a6 6 0 0 1 6-6ZM10 20h4v2h-4z",
  sound: "M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5",
  close: "M5 5l14 14M19 5 5 19",
};
const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';

export function installBalloon(atlas, { land }) {
  const { $ } = atlas,
    stage = $("stage"),
    tr = (es, eu) => (atlas.lang === "eu" ? eu : es);
  const box = document.createElement("section");
  box.id = "balloon";
  box.hidden = true;
  box.innerHTML = `<div id="gLook"></div><div id="gNames"></div>
 <div id="gTitle"><b></b><span></span></div>
 <div id="gCard" aria-hidden="true"><b></b><span></span></div>
 <div id="gTop"><button id="gView"></button><button id="gSound"></button><button id="gExit"></button></div>
 <button id="gLand"></button><p id="gHint" role="status"></p>
 <div id="gPad" aria-hidden="true"><i></i></div>
 <div id="gLift"><button id="gFire"></button><button id="gVent"></button></div>`;
  stage.append(box);
  const el = (id) => box.querySelector("#" + id);
  const state = { on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -0.3, flame: 0, sway: 0, roll: 0, turn: 0, outside: false, rise: 0, t: 0 };
  const view = { ojo: [0, 0, 0], mira: [0, 0], pixeles: 2e6, fov: 60, radio: 500 };
  const flight = { x: 0, z: 0, span: 900, tilt: 0.6, angle: 0, vuelo: view };
  const keys = new Set();
  let fire = false,
    vent = false,
    pad = [0, 0],
    last = 0,
    raf = 0,
    idle = 0,
    era = -1,
    names = [],
    pace = { scale: 1, mean: 16, wait: 0 },
    hintID;
  const ground = (x, z) => atlas.motor.height(x, z);
  const over = () => state.y - ground(state.x, state.z);

  // Sonido: viento, quemador y campanas lejanas, sintetizados.
  let audio, out, wind, roar, noise, bellAt = 0;
  let wanted = true;
  try {
    wanted = localStorage.getItem("gt-sound-v1") !== "0";
  } catch {}
  function sound(on) {
    if (on && !audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = new Ctx();
      out = audio.createGain();
      out.gain.value = 0;
      out.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const layer = (type, freq, q) => {
        const s = audio.createBufferSource(),
          fl = audio.createBiquadFilter(),
          g = audio.createGain();
        s.buffer = noise;
        s.loop = true;
        fl.type = type;
        fl.frequency.value = freq;
        fl.Q.value = q;
        g.gain.value = 0;
        s.connect(fl);
        fl.connect(g);
        g.connect(out);
        s.start(0, Math.random() * 2);
        return { g, f: fl };
      };
      wind = layer("bandpass", 260, 0.6);
      roar = layer("lowpass", 620, 0.8);
    }
    if (!audio) return;
    audio.resume();
    out.gain.setTargetAtTime(on ? 0.9 : 0, audio.currentTime, 0.4);
    el("gSound").innerHTML = svg(on ? paths.sound : paths.mute);
    el("gSound").setAttribute("aria-pressed", String(on));
  }
  function bell(pan, gain) {
    const t = audio.currentTime,
      p = audio.createStereoPanner();
    p.pan.value = clamp(pan, -0.9, 0.9);
    p.connect(out);
    for (let k = 0; k < 3; k++)
      for (const [q, a, len] of [
        [0.5, 0.5, 6],
        [1, 0.8, 5],
        [1.19, 0.6, 4],
        [2, 0.6, 2.4],
        [3.01, 0.2, 1],
      ]) {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          at = t + k * 2.2;
        o.frequency.value = 247 * q;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(gain * a, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        o.connect(g);
        g.connect(p);
        o.start(at);
        o.stop(at + len);
      }
  }
  function listen(t) {
    if (!audio || !wanted) return;
    const now = audio.currentTime;
    wind.g.gain.setTargetAtTime(0.05 + min(0.16, hypot(state.vx, state.vz, state.vy) * 0.006), now, 0.5);
    wind.f.frequency.setTargetAtTime(230 + 90 * sin(t * 0.37) + hypot(state.vx, state.vz) * 9, now, 0.6);
    roar.g.gain.setTargetAtTime(state.flame * 0.5, now, 0.06);
    if (t > bellAt) {
      bellAt = t + 45 + Math.random() * 60;
      const [, x, z] = window.G3D_PLACES["catedral-vieja"],
        d = hypot(x - state.x, z - state.z),
        side = sin(Math.atan2(x - state.x, state.z - z) - state.yaw);
      if (atlas.year > 1 && d < 1600) bell(side, 0.07 / (1 + d / 260));
    }
  }

  function texts() {
    const say = (id, title, icon, long) => {
      const b = el(id);
      b.innerHTML = svg(paths[icon]) + (long ? "<span>" + title + "</span>" : "");
      b.title = title;
      b.setAttribute("aria-label", title);
    };
    box.setAttribute("aria-label", tr("Vuelo en globo", "Globo-hegaldia"));
    say("gFire", tr("Quemador: subir", "Erregailua: igo"), "flame");
    say("gVent", tr("Válvula: bajar", "Balbula: jaitsi"), "down");
    say("gLand", tr("Bajar aquí a pie", "Jaitsi hemen oinez"), "foot", true);
    say("gView", state.outside ? tr("Volver a la barquilla", "Itzuli saskira") : tr("Ver el globo", "Ikusi globoa"), "view", true);
    say("gSound", tr("Sonido", "Soinua"), wanted ? "sound" : "mute");
    say("gExit", tr("Salir del globo", "Irten globotik"), "close");
    $("fly").lastElementChild.textContent = tr("En globo", "Globoan");
    $("fly").title = tr("Sobrevolar la ciudad en globo", "Hiria globoz hegan ikusi");
    era = -1;
  }
  function hint(text, ms = 7000) {
    clearTimeout(hintID);
    el("gHint").textContent = text;
    el("gHint").classList.toggle("on", !!text);
    if (text) hintID = setTimeout(() => el("gHint").classList.remove("on"), ms);
  }
  function title() {
    era = atlas.year;
    const [date, name] = atlas.eraText(era);
    el("gTitle").querySelector("b").textContent = date;
    const card = el("gCard");
    card.children[0].textContent = date;
    card.children[1].textContent = name;
    card.classList.remove("on");
    void card.offsetWidth;
    card.classList.add("on");
    names.forEach((n) => n.b.remove());
    names = atlas.places(era).map(({ id, x, z, name }) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => atlas.place(id);
      el("gNames").append(b);
      return { b, x, z, h: HEIGHT[id] || 6 };
    });
  }
  function label() {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      used = [];
    names
      .map((n) => ({ n, d: hypot(n.x - state.x, n.z - state.z) }))
      .sort((a, b) => a.d - b.d)
      .forEach(({ n, d }) => {
        const [x, y, z] = atlas.motor.project(flight, w, h, n.x, n.z, n.h);
        const show = z < 1 && x > 50 && x < w - 50 && y > 70 && y < h - 120 && d < 4600 && !used.some(([a, b]) => abs(a - x) < 118 && abs(b - y) < 36);
        n.b.style.visibility = show ? "visible" : "hidden";
        if (!show) return;
        used.push([x, y]);
        n.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
        n.b.style.opacity = clamp(1.25 - d / 4200, 0.45, 1);
      });
  }

  function step(dt) {
    const s = state,
      hit = (...k) => k.some((q) => keys.has(q));
    s.t += dt;
    const fwd = +hit("KeyW", "ArrowUp") - +hit("KeyS", "ArrowDown") - pad[1],
      side = +hit("KeyD") - +hit("KeyA") + pad[0],
      turn = +hit("ArrowRight") - +hit("ArrowLeft");
    if (turn) s.yaw += turn * dt * 0.75;
    const up = fire || hit("Space", "KeyE", "PageUp") || s.rise > 0,
      sink = vent || hit("KeyQ", "KeyC", "PageDown");
    if (up || sink || fwd || side || turn) idle = 0;
    else idle += dt;
    s.rise = max(0, s.rise - dt);
    if (sink) s.rise = 0;
    // El quemador da un tirón cada poco para mantener la altura, como en un vuelo real.
    const puff = !sink && s.t % 23 > 21.4;
    s.flame += ((up || puff ? 1 : 0) - s.flame) * (1 - exp(-dt * (up || puff ? 9 : 5)));
    const h = over(),
      brisk = clamp(0.75 + h / 260, 0.8, 3.4);
    let lift = up ? 6.2 * brisk : sink ? -5.4 * brisk : 0;
    const floorY = 46,
      ceiling = 1900;
    if (lift < 0) lift *= clamp((h - floorY) / 40, 0, 1);
    if (lift > 0) lift *= clamp((ceiling - h) / 160, 0, 1);
    if (h < floorY) lift = max(lift, (floorY - h) * 0.9);
    s.vy += (lift - s.vy) * (1 - exp(-dt * 0.95));
    // Viento propio de la escena: rodea el casco y devuelve el globo si se aleja.
    const X = s.x - HOME[0],
      Z = s.z - HOME[1],
      r = max(1, hypot(X, Z)),
      reach = clamp(360 + h * 0.55, 380, 1200),
      pull = clamp((r - reach) / 500, -0.8, 1.3),
      breeze = 2.1 + min(3.2, h / 260);
    let wx = ((-Z / r) * 1 - (X / r) * pull) * breeze,
      wz = ((X / r) * 1 - (Z / r) * pull) * breeze;
    if (fwd || side) {
      const k = 15 * brisk;
      wx = wx * 0.3 + (sin(s.yaw) * fwd + cos(s.yaw) * side) * k;
      wz = wz * 0.3 + (-cos(s.yaw) * fwd + sin(s.yaw) * side) * k;
    }
    // Las torres se rodean.
    if (h < 95)
      for (const id in TOWERS) {
        const [, tx, tz] = window.G3D_PLACES[id],
          d = hypot(s.x - tx, s.z - tz);
        if (d < 52 && h < TOWERS[id] + 24) {
          wx += ((s.x - tx) / max(d, 1)) * (52 - d) * 0.9;
          wz += ((s.z - tz) / max(d, 1)) * (52 - d) * 0.9;
        }
      }
    const ease = 1 - exp(-dt * 0.8),
      ax = (wx - s.vx) * ease,
      az = (wz - s.vz) * ease;
    s.vx += ax;
    s.vz += az;
    s.x = clamp(s.x + s.vx * dt, -5200, 5200);
    s.z = clamp(s.z + s.vz * dt, -5200, 5200);
    s.y = max(s.y + s.vy * dt, ground(s.x, s.z) + 20);
    // La barquilla cuelga: se retrasa con cada empujón y vuelve despacio.
    const calm = quiet.matches ? 0 : 1;
    s.sway += (clamp(az / max(dt, 0.004), -6, 6) * 0.012 - s.sway) * (1 - exp(-dt * 1.6));
    s.roll += (clamp(-ax / max(dt, 0.004), -6, 6) * 0.012 - s.roll) * (1 - exp(-dt * 1.6));
    s.turn += dt * 0.011;
    const phone = stage.clientWidth < stage.clientHeight;
    const pitch = clamp(s.pitch, -1.5, 1.25);
    Object.assign(view, {
      x: s.x,
      y: s.y,
      z: s.z,
      t: s.t,
      giro: s.yaw + calm * sin(s.t * 0.31) * 0.004,
      alza: pitch + calm * sin(s.t * 0.53) * 0.003,
      cabeceo: calm * (s.sway + sin(s.t * 0.7) * 0.007),
      balanceo: calm * (s.roll + sin(s.t * 0.61 + 1) * 0.007),
      giroNave: -s.turn,
      llama: s.flame,
      fuera: s.outside,
      fov: phone ? 74 : 58,
    });
    const dx = sin(s.yaw) * cos(pitch),
      dy = sin(pitch),
      dz = -cos(s.yaw) * cos(pitch);
    if (s.outside) {
      const back = phone ? 78 : 58;
      view.ojo = [s.x - dx * back, max(s.y + 11 - dy * back, ground(s.x - dx * back, s.z - dz * back) + 14), s.z - dz * back];
    } else view.ojo = [s.x, s.y, s.z];
    // Sombra y detalle, donde se mira: el corte de la mirada con el suelo, sin pasar de cierta distancia.
    const reachG = min(h * 1.9 + 160, dy < -0.05 ? h / -dy : 1e9),
      q = hypot(dx, dz) || 1,
      far = reachG * (dy < -0.05 ? q : 1);
    view.mira = [s.x + (dx / q) * far * (dy < -1.2 ? 0.2 : 0.8), s.z + (dz / q) * far * (dy < -1.2 ? 0.2 : 0.8)];
    view.radio = 240 * 2 ** (Math.round(Math.log2(clamp(h * 2.3, 300, 2600) / 240) * 2) / 2);
    Object.assign(flight, { x: view.mira[0], z: view.mira[1], span: clamp(h * 3.2, 500, 5200), angle: -s.yaw });
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const ms = now - last;
    if (document.hidden || document.querySelector("dialog[open]")) {
      last = now;
      return;
    }
    if (idle > 90 && ms < 45) return;
    last = now;
    if (ms < 300 && !navigator.webdriver) {
      pace.mean += (ms - pace.mean) * 0.06;
      if (now > pace.wait) {
        if (pace.mean > 25 && pace.scale > 0.45) {
          pace.scale *= pace.mean > 40 ? 0.72 : 0.86;
          pace.wait = now + 1600;
          pace.mean = 18;
        } else if (pace.mean < 18 && pace.scale < 1) {
          pace.scale = min(1, pace.scale * 1.08);
          pace.wait = now + 6000;
        }
      }
    }
    view.pixeles = (touch.matches ? 1.25e6 : 2.6e6) * pace.scale ** 2;
    step(min(0.1, ms / 1000));
    atlas.paint();
    if (atlas.year !== era) title();
    label();
    listen(state.t);
    const wind8 = ["N", "NE", "E", "SE", "S", tr("SO", "HM"), tr("O", "M"), tr("NO", "IM")];
    if (floor(now / 250) !== floor((now - ms) / 250)) {
      const towards = ((Math.atan2(state.vx, -state.vz) / PI) * 4 + 8.5) % 8 | 0;
      el("gTitle").querySelector("span").textContent =
        Math.round(over()) + tr(" m sobre el suelo · hacia el ", " m lurretik gora · norabidea: ") + wind8[towards];
    }
  }

  // Si nadie ha tocado la hora, se vuela con la luz baja de la tarde, que da relieve a los tejados.
  function golden() {
    if ($("reloj").value !== "690") return;
    $("reloj").value = 1080;
    $("reloj").dispatchEvent(new Event("input"));
  }
  function enter(from) {
    if (state.on || !atlas.motor) return;
    atlas.stop();
    if (atlas.split) atlas.comparison(false);
    window.dispatchEvent(new Event("gt-balloon"));
    const c = from || atlas.cam,
      near = hypot(c.x, c.z) < 4000;
    Object.assign(state, { on: true, x: near ? c.x : HOME[0], z: near ? c.z : HOME[1], vx: 0, vy: 0, vz: 0, flame: 0, sway: 0, roll: 0, outside: false, rise: 0 });
    if (!from) {
      // Desde el encuadre del atlas se sale algo hacia fuera, para tener delante lo que se estaba mirando.
      const back = clamp(c.span * 0.42, 150, 620);
      state.x += sin(c.angle) * back;
      state.z += cos(c.angle) * back;
      state.yaw = -c.angle;
    } else state.yaw = hypot(HOME[0] - c.x, HOME[1] - c.z) > 60 ? Math.atan2(HOME[0] - c.x, c.z - HOME[1]) : (from.a ?? 0);
    state.pitch = -0.32;
    // La barquilla ofrece su lado largo a lo que se viene a ver.
    state.turn = state.yaw + 0.12;
    golden();
    state.y = ground(state.x, state.z) + (quiet.matches ? 190 : 72);
    state.rise = quiet.matches ? 0 : 7.5;
    idle = 0;
    document.body.classList.add("ballooning");
    box.hidden = false;
    texts();
    atlas.fly(flight);
    const q = new URLSearchParams(location.search);
    q.set("modo", "globo");
    history.replaceState(null, "", "?" + q);
    last = performance.now();
    raf = requestAnimationFrame(frame);
    if (wanted && navigator.userActivation?.hasBeenActive) sound(true);
    hint(
      touch.matches
        ? tr("Desliza para mirar. La llama sube, la flecha baja y el mando izquierdo te lleva.", "Irristatu begiratzeko. Garrak igotzen du, geziak jaisten du eta ezkerreko aginteak eramaten zaitu.")
        : tr("Arrastra para mirar · WASD para desplazarte · Espacio sube · Q baja", "Arrastatu begiratzeko · WASD mugitzeko · Zuriune-barrak igotzen du · Q teklak jaisten du"),
      9000,
    );
    el("gLook").focus?.();
  }
  function leave() {
    if (!state.on) return;
    state.on = false;
    cancelAnimationFrame(raf);
    keys.clear();
    fire = vent = false;
    pad = [0, 0];
    sound(false);
    if (audio) audio.suspend();
    box.hidden = true;
    document.body.classList.remove("ballooning");
    atlas.fly(null);
    const q = new URLSearchParams(location.search);
    q.delete("modo");
    history.replaceState(null, "", "?" + q);
    atlas.frame({ x: clamp(state.x, -3900, 3900), z: clamp(state.z, -3700, 3700), span: clamp(over() * 3, 420, 2600), angle: -state.yaw, tilt: 0.6 });
  }

  // Mirada con ratón o dedo.
  const look = el("gLook");
  look.tabIndex = 0;
  let drag = null;
  look.onpointerdown = (e) => {
    look.setPointerCapture(e.pointerId);
    drag = [e.pointerId, e.clientX, e.clientY];
    if (wanted) sound(true);
  };
  look.onpointermove = (e) => {
    if (!drag || drag[0] !== e.pointerId) return;
    const k = 1.55 / min(stage.clientWidth, stage.clientHeight * 1.3);
    state.yaw -= (e.clientX - drag[1]) * k;
    state.pitch = clamp(state.pitch + (e.clientY - drag[2]) * k, -1.5, 1.25);
    drag = [e.pointerId, e.clientX, e.clientY];
    idle = 0;
  };
  look.onpointerup = look.onpointercancel = () => (drag = null);
  look.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      state.y = clamp(state.y - e.deltaY * 0.0012 * max(60, over()), ground(state.x, state.z) + 46, 2400);
      idle = 0;
    },
    { passive: false },
  );
  const holdButton = (id, set) => {
    const b = el(id);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      set(true);
      if (wanted) sound(true);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => set(false);
    b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => ["Enter", "Space"].includes(e.code) && set(true);
    b.onkeyup = b.onblur = () => set(false);
  };
  holdButton("gFire", (v) => (fire = v));
  holdButton("gVent", (v) => (vent = v));
  const stick = el("gPad");
  let thumb = null;
  stick.onpointerdown = (e) => {
    thumb = e.pointerId;
    stick.setPointerCapture(thumb);
    stick.onpointermove(e);
  };
  stick.onpointermove = (e) => {
    if (e.pointerId !== thumb) return;
    const b = stick.getBoundingClientRect(),
      R = b.width / 2,
      x = (e.clientX - b.left - R) / R,
      y = (e.clientY - b.top - R) / R,
      n = max(1, hypot(x, y));
    pad = [x / n, y / n];
    stick.firstChild.style.transform = `translate(${pad[0] * R * 0.6}px,${pad[1] * R * 0.6}px)`;
  };
  stick.onpointerup = stick.onpointercancel = () => {
    thumb = null;
    pad = [0, 0];
    stick.firstChild.style.transform = "";
  };
  el("gExit").onclick = () => {
    leave();
    $("fly").focus({ preventScroll: true });
  };
  el("gSound").onclick = () => {
    wanted = !wanted;
    try {
      localStorage.setItem("gt-sound-v1", wanted ? "1" : "0");
    } catch {}
    sound(wanted);
  };
  el("gView").onclick = () => {
    state.outside = !state.outside;
    if (state.outside) state.pitch = clamp(state.pitch, -0.5, 0.2);
    texts();
    title();
  };
  el("gLand").onclick = () => {
    const [x, z] = atlasToWalk(state.x, state.z),
      a = state.yaw;
    land({ x, z, a }).then((ok) => {
      if (ok) leave();
      else hint(tr("Aquí debajo no hay calles recreadas a pie. Acércate al Casco Viejo o al Ensanche.", "Hemen azpian ez dago oinez ibiltzeko kalerik. Hurbildu Alde Zaharrera edo Zabalgunera."));
    });
  };
  // Los atajos del atlas no actúan durante el vuelo.
  window.addEventListener(
    "keydown",
    (e) => {
      if (!state.on || document.querySelector("dialog[open]") || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
      const used = /^(Key[WASDQEC]|Arrow(Up|Down|Left|Right)|Space|PageUp|PageDown)$/;
      if (e.code === "Space" && e.target.tagName === "BUTTON") return;
      if (used.test(e.code)) {
        keys.add(e.code);
        if (wanted) sound(true);
      } else if (e.code === "BracketLeft" || e.code === "BracketRight") atlas.change(atlas.year + (e.code === "BracketLeft" ? -1 : 1));
      else if (e.code === "Escape") el("gExit").click();
      else if (e.code === "KeyV") el("gView").click();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), true);
  window.addEventListener("blur", () => {
    keys.clear();
    fire = vent = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (!audio || !state.on) return;
    if (document.hidden) audio.suspend();
    else if (wanted) audio.resume();
  });
  window.addEventListener("gt-lang", texts);
  texts();
  atlas.landBalloon = leave;
  if (new URLSearchParams(location.search).has("prueba")) window.GLOBO = { state, step };
  return { enter, leave, state, get active() { return state.on; } };
}

const personIcon = glyph("M5 21c0-5 2-7 7-7s7 2 7 7M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z");
const viewGlyphs = [
  glyph(
    "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 18c0-3 1-4 4-4s4 1 4 4M14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  ),
  glyph("M4 20v-1a6 6 0 0 1 12 0v1M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 3h5v5M21 15v5h-3"),
  glyph("M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"),
];
const markerIcon = glyph("M6 22V3M6 4c6-4 7 4 15 0v10c-7 4-10-4-15 0");
const runIcon = glyph("M16 3a1.8 1.8 0 1 1-.01 0M5 10l4-3 5 1-3 6 5 2-1 5M14 8l2 4h5M11 14l-4 5H2");
const jumpIcon = glyph("M12 16V3m-6 6 6-6 6 6M4 17v4h16v-4");
const hideGlyph = glyph("M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M7 12q5-7 10 0-5 7-10 0Z");
let compact = false,
  fastToggle = false,
  wardrobe = false,
  waypoint = null,
  viewHold = null,
  lockStarting = false,
  backTime = 0;
function gameLabels() {
  const idx = player.mode,
    v = views[idx],
    next = views[(idx + 1) % 3];
  $("viewKey").innerHTML = viewGlyphs[idx] + "<span>" + v + "</span><kbd>V</kbd>";
  $("viewKey").ariaLabel = $("viewKey").title =
    v + " · Siguiente vista, " + next.toLowerCase() + " (V)";
  $("roleKey").innerHTML = personIcon + "<span>Personaje</span>";
  $("roleKey").title = $("roleKey").ariaLabel = "Personalizar a " + travellers[player.persona] + " (C)";
  $("dash").setAttribute("aria-pressed", String(fastToggle));
  cvs.ariaLabel = v + ". Usa WASD o las flechas para caminar y arrastra para girar.";
  walk.dataset.view = idx;
}
function modeSwitch(to = (player.mode + 1) % 3) {
  wander();
  if (!ready) return;
  holdFrame();
  setMode(to, cam);
  gameLabels();
  need = true;
  lastAction = 0;
  viewHold = null;
  backTime = 0;
  note(
    views[to] +
      (to === 0
        ? " · Arrastra para girar alrededor del personaje"
        : to === 1
          ? " · Q cambia de lado"
          : ""),
    2200,
  );
  cvs.focus({ preventScroll: true });
}
function turnBack(smooth = true) {
  viewHold = null;
  if (smooth && !reduced) {
    backTime = 0.59;
    return;
  }
  backTime = 0;
  if (player.mode !== 2) cam.a = player.face;
  player.pitch = player.mode === 1 ? -0.083 : -0.173;
  cam.p = 0.066;
  cam.zoom = player.range = 1;
  need = true;
}
function toggleHUD() {
  compact = !compact;
  walk.classList.toggle("cinema", compact);
  hint.hidden = true;
  $("wNote").hidden = true;
  $("hideHUD").title = $("hideHUD").ariaLabel = compact
    ? "Mostrar controles (H)"
    : "Ocultar controles (H)";
  $("hideHUD").setAttribute("aria-pressed", String(compact));
  weatherShow(false);
  cvs.focus({ preventScroll: true });
  need = true;
}
function performJump() {
  if (rideType) {
    speedNow = 0;
    return;
  }
  if (!ready) return;
  action();
  if (jumpUp()) {
    need = true;
    lastAction = performance.now();
    if (sound) step();
  }
}
function waveHello() {
  if (rideType) {
    note("Baja con I para saludar a los vecinos.");
    return;
  }
  if (!ready) return;
  action();
  player.wave = 1.89;
  if (player.mode === 2) {
    player.wave = 0;
    note("Para ver el saludo, cambia a tercera persona con V.", 2200);
    return;
  }
  let hit = null,
    d0 = 5.1;
  for (let p of people) {
    let [x, z] = locationAt(p, tm),
      d = hypot(x - cam.x, z - cam.z);
    if (
      p.role < 0 &&
      d < d0 &&
      d > 0.55 &&
      (x - cam.x) * sin(player.face) - (z - cam.z) * cos(player.face) > d * 0.11 &&
      dusk < 0.6
    ) {
      hit = p;
      d0 = d;
    }
  }
  if (hit != null) hit.response = tm + 0.32;
}
function clearMark() {
  waypoint = null;
  $("direction").hidden = true;
  lastMap = 0;
}
function markHere(q) {
  waypoint = q.slice(0, 2);
  stopTour();
  wd.close();
  lastMap = 0;
  updateDirection();
  need = true;
  cvs.focus({ preventScroll: true });
  if (waypoint) note("Destino marcado · La flecha indica la dirección en línea recta.", 3200);
}
function updateDirection() {
  if (!waypoint) return;
  let dx = waypoint[0] - cam.x,
    dz = waypoint[1] - cam.z,
    d = hypot(dx, dz);
  if (d < 3.6) {
    clearMark();
    note("Has llegado al punto marcado.");
    if (sound) bell(523, 0.033);
    return;
  }
  $("direction").hidden = false;
  $("distanceText").textContent = Math.round(d) + " m";
  $("bearingArrow").style.transform = "rotate(" + (atan2(dx, -dz) - cam.a) + "rad)";
}
function lockMouse() {
  if (document.pointerLockElement === cvs) {
    releaseMouse();
    return;
  }
  if (!cvs.requestPointerLock || lockStarting) {
    note("Puedes controlar la cámara arrastrando la escena.");
    return;
  }
  lockStarting = true;
  cvs.focus({ preventScroll: true });
  try {
    const task = cvs.requestPointerLock();
    if (task?.catch) task.catch(lockFallback);
  } catch {
    lockFallback();
  }
}
function lockFallback() {
  lockStarting = false;
  note("Usa el ratón manteniendo pulsado para girar la cámara.", 3200);
}
function releaseMouse() {
  if (document.pointerLockElement === cvs) document.exitPointerLock();
}
document.addEventListener("pointerlockerror", lockFallback);
document.addEventListener("pointerlockchange", () => {
  let active = document.pointerLockElement === cvs;
  lockStarting = false;
  walk.classList.toggle("locked", active);
  drag = null;
  if (active) note("Ratón libre para mirar · Esc para volver a usar los botones", 3000);
  else reset();
});
document.addEventListener("mousemove", (e) => {
  if (walk.hidden || wd.open || document.pointerLockElement !== cvs || (!e.movementX && !e.movementY))
    return;
  backTime = 0;
  action();
  cam.a += e.movementX * 0.00285;
  if (player.mode === 2) cam.p = clamp(cam.p - e.movementY * 0.00248, -1.08, 1.27);
  else player.pitch = clamp(player.pitch - e.movementY * 0.00237, -1.12, 0.96);
});
function closeLook() {
  if (!wardrobe) return;
  wardrobe = false;
  wd.classList.remove("looks");
  build(epoch, cam);
  player.boom = null;
  last = performance.now();
  need = true;
  gameLabels();
}
function styleScene(az, faceOnly = false, motion = 0, t = 0.2) {
  let el = $("rolePhoto"),
    w = el.width,
    h = el.height;
  ptr = 0;
  transform = [0, 0, 1, 0, 0, 1];
  blocks = [];
  bulbList = [];
  let saved = { ...player };
  const run = motion === 2 ? 1 : 0,
    walking = motion === 1 || motion === 2;
  const phase = walking ? ((t * (run ? 4.25 : 1.55) * ring) / strideLength(run, 0)) % ring : 0;
  Object.assign(player, {
    twist: 0,
    run,
    pace: walking ? 1 : 0,
    air: 0,
    impact: 0,
    vel: 0,
    wave: motion === 3 ? max(0, 1.9 - (t % 3.2)) : 0,
    phase,
  });
  // Neutral studio, with a solid backdrop and a lit stone floor.
  floorQ(0, 0, -0.01, 65, 65, 0x787981, 2);
  panel(0, -1, -2.14, 25, 11, 0x455b60, 0);
  form(
    0,
    0,
    [
      [0.001, 0.72],
      [0.028, 0.727],
      [0.029, 0],
    ],
    0xbcb8ad,
    42,
    9,
  );
  let baseCount = ptr / 17;
  engine.climate(-0.51, 1.26, 0, 1, 0.13, 0.57, 0, 0, 0, 1, 0, 1300);
  engine.lightSource(0, 0, 0, 0);
  engine.bake(baseCount, 0, 0);
  try {
    at(0, 0, az, () => costume(t, { x: 0, z: 0, preview: true }), 0.039);
  } finally {
    Object.assign(player, saved);
  }
  wakeClassic();
  engine.draw(
    ptr / 17,
    w,
    h,
    0,
    faceOnly ? 1.619 : 1.027,
    faceOnly ? 0.752 : motion ? 2.87 : 2.53,
    1,
    0,
    1,
    0,
    h * 1.104,
    1,
  );
  el.getContext("2d").putImageData(
    new ImageData(new Uint8ClampedArray(mem, engine.buffer(), w * h * 4), w, h),
    0,
    0,
  );
}
function character() {
  if (!ready || wd.open) return;
  releaseMouse();
  stopTour();
  let old = { ...player },
    ang = -0.29,
    head = false,
    motion = 0,
    clock = 0.2,
    frame = 0,
    lastPaint = 0;
  modal(
    "Vitoria-Gasteiz · " + dates[epoch],
    "Tu personaje",
    '<div class="dress"><div><canvas id="rolePhoto" width="636" height="867" aria-label="Personaje en tres dimensiones. Arrastra para girar."></canvas><div class="turns">' +
      button("turnLeft", "↶") +
      button("closer", "Ver rostro") +
      button("turnRight", "↷") +
      '</div><div class="turns previewMoves" role="group" aria-label="Probar una animación">' +
      ["Parar", "Andar", "Correr", "Saludar"].map((name, k) => button("pose" + k, name)).join("") +
      '</div><p class="foot">Marcha y carrera · Captura de movimiento del CMU Graphics Lab</p></div><div class="tailor">' +
      '<h3>Protagonista</h3><div id="facesGrid">' +
      travellers.map((x, j) => '<button data-hero="' + j + '">' + x + "</button>").join("") +
      '</div><h3>Vestuario</h3><p class="foot">' +
      playerCostume(epoch) +
      ' · <span id="fabricName"></span></p><div id="swatches">' +
      colors
        .map(
          ([name, color, accent], j) =>
            '<button data-dye="' +
            j +
            '" aria-label="' +
            name +
            '" title="' +
            name +
            '" style="--color:#' +
            color.toString(16).padStart(6, "0") +
            ";--accent:#" +
            accent.toString(16).padStart(6, "0") +
            '"></button>',
        )
        .join("") +
      '</div><h3>Punto de vista</h3><div id="viewOptions">' +
      views
        .map((v, j) => '<button data-view-mode="' + j + '">' + viewGlyphs[j] + v + "</button>")
        .join("") +
      '</div><p class="foot">El atuendo se adapta a la época que visites. Los personajes son ficticios.</p><div class="wrap">' +
      button("goPlay", "Volver a la calle", true) +
      button("undoHero", "Deshacer") +
      "</div></div></div>",
  );
  wardrobe = true;
  wd.classList.add("looks");
  const el = $("rolePhoto");
  let start = null;
  function repaint() {
    $("fabricName").textContent = colors[player.palette][0];
    for (let k of ["hero", "dye", "view-mode"])
      wd.querySelectorAll("[data-" + k + "]").forEach((b, j) => {
        b.setAttribute(
          "aria-pressed",
          String(j === (k === "hero" ? player.persona : k === "dye" ? player.palette : player.mode)),
        );
      });
    styleScene(ang, head, motion, clock);
  }
  function demo(now) {
    if (!wardrobe || !wd.open || !el.isConnected || !motion) return;
    if (!document.hidden && now - lastPaint > 41) {
      clock += min(0.085, (now - lastPaint) * 0.001);
      lastPaint = now;
      styleScene(ang, head, motion, clock);
    }
    frame = requestAnimationFrame(demo);
  }
  function showPose(k) {
    cancelAnimationFrame(frame);
    motion = k;
    clock = k === 3 ? 0.6 : 0.18;
    lastPaint = performance.now();
    for (let i = 0; i < 4; i++) $("pose" + i).setAttribute("aria-pressed", String(k === i));
    repaint();
    if (k) frame = requestAnimationFrame(demo);
  }
  for (let i = 0; i < 4; i++) click("pose" + i, () => showPose(i));
  wd.querySelectorAll("[data-hero]").forEach(
    (b, j) =>
      (b.onclick = () => {
        player.persona = j;
        repaint();
      }),
  );
  wd.querySelectorAll("[data-dye]").forEach(
    (b, j) =>
      (b.onclick = () => {
        player.palette = j;
        repaint();
      }),
  );
  wd.querySelectorAll("[data-view-mode]").forEach(
    (b, j) =>
      (b.onclick = () => {
        setMode(j, cam);
        repaint();
      }),
  );
  el.onpointerdown = (e) => {
    start = [ang, e.clientX];
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (start) {
      ang = start[0] + ((e.clientX - start[1]) * 5) / el.clientWidth;
      styleScene(ang, head, motion, clock);
    }
  };
  el.onlostpointercapture = el.onpointercancel = el.onpointerup = () => (start = null);
  $("turnLeft").ariaLabel = "Girar a la izquierda";
  $("turnRight").ariaLabel = "Girar a la derecha";
  click("turnLeft", () => {
    ang -= PI * 0.333;
    repaint();
  });
  click("turnRight", () => {
    ang += PI * 0.333;
    repaint();
  });
  click("closer", () => {
    head = !head;
    $("closer").textContent = head ? "Cuerpo entero" : "Ver rostro";
    repaint();
  });
  click("undoHero", () => {
    Object.assign(player, old);
    ang = -0.29;
    head = false;
    $("closer").textContent = "Ver rostro";
    showPose(0);
  });
  click("goPlay", () => {
    wd.close();
    cvs.focus({ preventScroll: true });
  });
  showPose(0);
}
let padFlags = 0;
function gamepadInput(dt) {
  let axis = [0, 0, 0, 0, 0],
    g;
  try {
    g = Array.from(navigator.getGamepads?.() || []).find((q) => q && q.mapping === "standard");
  } catch {}
  if (!g) {
    padFlags = 0;
    return axis;
  }
  const val = (x) => (abs(x) < 0.16 ? 0 : (Math.sign(x) * (abs(x) - 0.16)) / 0.84),
    is = (k) => !!g.buttons[k]?.pressed;
  let f = +is(0) + 2 * is(3) + 4 * is(2) + 8 * is(1) + 16 * is(9) + 32 * is(5);
  let taps = f & ~padFlags;
  padFlags = f;
  if (taps & 1) performJump();
  if (taps & 2) modeSwitch();
  if (taps & 4) waveHello();
  if (taps & 8) turnBack();
  if (taps & 16) toggleHUD();
  if (taps & 32) player.side *= -1;
  return [val(g.axes[0]), -val(g.axes[1]), val(g.axes[2]), -val(g.axes[3]), is(7) || is(10)];
}
$("dash").innerHTML = runIcon;
$("hop").innerHTML = jumpIcon;
$("hideHUD").innerHTML = hideGlyph;
click("viewKey", () => modeSwitch());
click("roleKey", character);
click("hideHUD", toggleHUD);
click("direction", clearMark);
click("dash", () => {
  fastToggle = !fastToggle;
  gameLabels();
  cvs.focus({ preventScroll: true });
});
$("hop").onpointerdown = (e) => {
  e.preventDefault();
  performJump();
};
$("hop").onclick = (e) => {
  if (e.detail === 0) performJump();
};
gameLabels();

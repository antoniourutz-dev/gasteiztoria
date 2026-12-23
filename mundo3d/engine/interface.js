const walk = $("walk"),
  cvs = $("street"),
  ctx = cvs.getContext("2d", { alpha: false }),
  wd = $("wd"),
  hint = $("wHint"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const glyph = (s) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + s + '"/></svg>';
const volume = glyph("M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14"),
  mute = glyph("M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"),
  chat = glyph(
    "M20.5 11c0-4-3-7.5-8.5-7.5s-9 3.4-9 8c0 3 1.5 4.7 3 5.7L5 21l5-2c6 1 10.5-3 10.5-8ZM8 10h8m-8 3h5",
  ),
  cameraI = glyph("M2 7h5l1-3h8l1 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0");
const walker = glyph(
  "M13 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0Zm1 3-5 3-2 4m7-7-2 7-5 7m7-14 3 5h4m-9 2 4 2 1 5",
);
const keys = new Set(),
  dateRange = $("wSlider"),
  coarse = matchMedia("(pointer:coarse)").matches;
let cam = position([48.72, 312.26, -0.34, 0.13]),
  spot = 6,
  route = -1,
  pause = -1,
  elapsed = 0,
  tm = 1.2,
  last = 0,
  painted = 0,
  lastAction = 0,
  noteID,
  drag,
  joy,
  joyX = 0,
  joyY = 0,
  ready = false,
  still = false,
  need = true,
  wasAir = false,
  prevFoot = 0,
  distance = 0,
  hiRes = false,
  flash = false,
  slideID,
  setting = false,
  realYear = 10,
  sound = false,
  audio,
  mixBus,
  amb,
  voice;
const programme = [
  [0, 0],
  [1, 2],
  [2, 5],
  [3, 6],
  [4, 6],
  [5, 6],
  [6, 10],
  [2, 10],
  [7, 10],
  [8, 15],
];
const guideText = [
  "En el cerro, las casas de madera se agrupan alrededor del camino.",
  "La muralla ya protegía la villa cuando recibió su fuero.",
  "Vitoria recibe el título de ciudad. En la ladera se oyen los talleres.",
  "Busca el cordón de piedra que rodea uno de los dos arcos.",
  "Fíjate en los grandes contrafuertes de la iglesia de San Francisco.",
  "El claustro que estás recorriendo desapareció en 1930.",
  "Mira el quiosco de la plaza. Hay una postal en el archivo.",
  "Felisa guarda una manzana bajo el mostrador para su hija.",
  "Recuerda los ventanales del mercado. En unos segundos cambiará la plaza.",
  "Estás en el mismo sitio. El mercado desapareció en 1975.",
];
const cutYear = (n) => (n <= 9 ? n : n == 10 ? 9 : n - 1);
const fromYear = (n) => (n <= 9 ? n : n + 1);
function note(msg, ms = 3600) {
  hint.hidden = true;
  let el = $("wNote");
  el.hidden = false;
  el.textContent = msg;
  clearTimeout(noteID);
  noteID = setTimeout(() => (el.hidden = true), ms);
}
function modal(kicker, h, body) {
  stopClimb();
  freeTour.pause();
  weatherShow(false);
  releaseMouse();
  closeLook();
  restoreStudio();
  reset();
  $("wContent").innerHTML = '<div class="over">' + kicker + "</div><h2>" + h + "</h2>" + body;
  if (!wd.open) wd.showModal();
  wd.scrollTop = 0;
  hint.hidden = true;
  $("wNote").hidden = true;
}
function button(id, label, strong = false) {
  return '<button class="chip ' + (strong ? "strong" : "") + '" id="' + id + '">' + label + "</button>";
}
function goBar() {
  $("wGo").innerHTML =
    (route < 0 && pause < 0 ? ear : icon(route < 0 ? "play" : "pause")) +
    "<span>" +
    (route >= 0 ? "Pausar" : pause >= 0 ? "Continuar" : podcastText("Pódcast", "Podcastak")) +
    "</span>";
  $("wGo").ariaLabel = $("wGo").title = $("wGo").textContent;
  $("wSkip").hidden = route < 0 && pause < 0;
  if (epoch != null)
    $("wLabel").textContent =
      (route >= 0
        ? "Parada " + (route + 1) + " de 10"
        : pause >= 0
          ? "Paseo en pausa"
          : "Recreación histórica") +
      "  ·  " +
      dates[epoch];
}
function sync(n = epoch) {
  lifeUI(n);
  $("wPlace").textContent = nameOf(spot, n);
  $("wYear").textContent = dates[n];
  dateRange.value = n;
  dateRange.setAttribute("aria-valuetext", dates[n]);
  $("wProgress").style.width = (n / 15) * 100 + "%";
  [...$("wTicks").children].forEach((el, i) => {
    el.className =
      (i < n ? "passed " : i == n ? "chosen " : "") +
      (abs(n - i) == 1 && i != 15 && i != 0 ? "neighbor" : "");
    el.setAttribute("aria-current", n === i ? "step" : "false");
  });
  $("wPrev").disabled = n === 0;
  $("wNext").disabled = n === 15;
  $("wStory").innerHTML = chat + "<span>" + stories[n][0] + "</span>";
  $("wStory").ariaLabel = $("wStory").title = "Conocer a " + stories[n][0];
  $("wRecord").innerHTML = cameraI + "<span>Archivo</span>";
  goBar();
  if (inside) {
    $("wPlace").textContent = rooms[inside][0];
    $("wLabel").textContent = "Interior interpretado · " + dates[n];
    $("wStory").innerHTML = chat + "<span>La estancia</span>";
    $("wStory").ariaLabel = $("wStory").title = "Sobre esta estancia";
  }
}
function holdFrame() {
  if (!ready || reduced || walk.hidden) return;
  let e = $("ghost");
  e.width = cvs.width;
  e.height = cvs.height;
  e.getContext("2d").drawImage(cvs, 0, 0);
  flash = true;
}
function stopTour() {
  stopClimb();
  freeTour.exit();
  if (route >= 0 || pause >= 0) $("wNote").hidden = true;
  route = pause = -1;
  goBar();
}
function setEra(n, i = -1, guide = false) {
  if (!ready) return;
  clearTravel();
  clearTimeout(slideID);
  setting = false;
  n = clamp(n, 0, 15);
  hint.hidden = true;
  $("wNote").hidden = true;
  if (!guide) stopTour();
  holdFrame();
  let old = epoch;
  if (annex() && n !== old && i < 0) i = n < 2 ? 0 : n < 7 ? 1 : 6;
  selectedHome = null;
  lastMap = 0;
  if (i >= 0) {
    spot = i;
    cam = position(walks[i][2]);
  }
  if (n != old || distanceFrom(cam.x, cam.z) > 13.5) {
    build(n, cam);
    realYear = n;
    tm = 1.22;
  }
  if (i < 0) {
    spot = -1;
    identify();
  }
  if (!safe(cam) && i < 0)
    note("Hay un obstáculo en esta época. Te he situado en el paso más cercano.");
  if (i < 0 && n != old) {
    if (spot === 7 || spot === 8) {
      if (n >= 14) spot = 8;
      else spot = 7;
      if (n == 13 || (n >= 14 && old <= 12)) note("El antiguo mercado se derribó en 1975.");
    }
    if ((spot === 4 || spot === 5) && n > 10 && old <= 10) note("El convento desapareció en 1930.");
    if (spot === 3 && n < 6) spot = 2;
  }
  if (guide) {
    elapsed = 0;
    note(guideText[route], 6400);
  }
  if (!guide && n != old && i < 0 && $("wNote").hidden)
    note(n == 10 ? "1911 · La ciudad del mercado" : dates[n] + " · " + eras[cutYear(n)][1], 2500);
  if (!guide && i < 0 && n < 5 && spot === 5) spot = 4;
  if (!guide && n < 4 && hypot(cam.x - 18, cam.z + 134) > 66)
    note("Conservas tu posición. Pulsa el botón bajo el mapa para visitar el núcleo habitado.", 4600);
  spawnAt(cam, i >= 0);
  if (guide) player.pitch = -0.142;
  sync();
  updateGuide();
  reset();
  need = true;
  last = performance.now();
  lastAction = 0;
  if (sound) bell(n < 2 ? 587 : 392, 0.018);
}
function jump(i, strict = false) {
  if (wd.open) wd.close();
  let n = strict ? walks[i][1] : choose(i, epoch);
  setEra(n, i);
  cvs.focus({ preventScroll: true });
}
function beginTour(r = 0) {
  if (r >= programme.length) {
    stopTour();
    note("Fin del paseo. Ya puedes caminar libremente por la plaza.");
    return;
  }
  route = r;
  pause = -1;
  let [i, n] = programme[r];
  setEra(n, i, true);
}
function tourButton() {
  if (route >= 0) {
    pause = route;
    route = -1;
    goBar();
    need = true;
    $("wNote").hidden = true;
  } else if (pause >= 0) {
    route = pause;
    pause = -1;
    goBar();
  } else bookMenu();
  cvs.focus({ preventScroll: true });
}
function moveEra(d) {
  setEra(+dateRange.value + d);
}
function aerial() {
  const here = alleyPosition();
  if (story) endListen(true);
  if (inside) leaveHall();
  if (wd.open) wd.close();
  releaseMouse();
  reset();
  stopTour();
  wasAir = true;
  walk.hidden = true;
  $("stage").inert = false;
  $("stage").style.visibility = "visible";
  if (window.GT.split) comparison(false);
  resetAtlas();
  change(cutYear(epoch));
  if (here && !guidedWalk())
    window.dispatchEvent(new CustomEvent("gt-return-canton", { detail: here.lane.index }));
  $("airNote")?.remove();
  if (epoch == 10) {
    let b = document.createElement("span");
    b.id = "airNote";
    b.textContent = "Para el paseo de 1911 se muestra el plano aéreo de 1888.";
    $("stage").appendChild(b);
    setTimeout(() => b.remove(), 4500);
  }
  if (!document.body.classList.contains("guided")) $("walkBack").focus({ preventScroll: true });
  if (audio) audio.suspend();
}
function walking() {
  if (!ready) return;
  stop();
  $("stage").inert = true;
  $("stage").style.visibility = "hidden";
  walk.hidden = false;
  if (window.GT.year !== cutYear(realYear)) setEra(fromYear(window.GT.year));
  else sync();
  if (sound && audio && !document.body.classList.contains("guided")) audio.resume();
  need = true;
  cvs.focus({ preventScroll: true });
}
function toneAt(f, t, len, v, fall = 1, shape = "sine") {
  if (!audio || !sound) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.type = shape;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * fall, t + len);
  g.gain.setValueAtTime(0.00001, t);
  g.gain.linearRampToValueAtTime(v, t + min(len * 0.3, 0.03));
  g.gain.exponentialRampToValueAtTime(0.00001, t + len);
  o.connect(g);
  g.connect(mixBus);
  o.start(t);
  o.stop(t + len);
}
function bell(f = 330, v = 0.05) {
  if (!sound || !audio) return;
  [1, 2.01, 2.404, 3, 4.14, 5.25].forEach((q, i) => {
    toneAt(f * q, audio.currentTime, 5.7 / (1 + i * 0.24), v / (1 + i * 0.85));
    toneAt(f * q * 1.003, audio.currentTime + 0.19, 5.4 / (1 + i * 0.21), (v * 0.29) / (1 + i));
  });
}

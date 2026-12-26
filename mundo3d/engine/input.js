function readAtCenter() {
  if (front != null && front >= 0) {
    property(front);
    return true;
  }
  return false;
}
function clickView(e) {
  if (document.body.classList.contains("guided")) return;
  if (inside) {
    roomInfo();
    return;
  }
  let v = sight || cam,
    w = innerWidth,
    h = innerHeight,
    k = max(w * 0.64, h * 0.84) * (v.zoom || 1),
    p = people[0],
    x = p.x - v.x,
    z = p.z - v.z;
  let front = x * sin(v.a) - z * cos(v.a),
    side = x * cos(v.a) + z * sin(v.a),
    dy = grade(p.x, p.z) + 1.16 - grade(v.x, v.z) - v.y;
  let depth = front * cos(v.p) + dy * sin(v.p),
    px = w * 0.5 + (k * side) / depth,
    py = h * 0.5 + (k * (front * sin(v.p) - dy * cos(v.p))) / depth;
  if (
    front > 0 &&
    front < 15 &&
    abs(e.clientX - px) < max(27, (0.55 * k) / depth) &&
    abs(e.clientY - py) < max(36, k / depth)
  ) {
    resident();
    return;
  }
  if (route >= 0) return;
  let angle = v.a + Math.atan((e.clientX - w * 0.5) / k),
    S = sin(angle),
    C = cos(angle);
  for (let d = 0.24; d < 32; d += 0.3) {
    let X = v.x + S * d,
      Z = v.z - C * d,
      b = polys.find((b) => contains(b, X, Z, 0.03));
    if (!b) continue;
    let links = geo.U.map((r, j) => (r.i == b.i ? [hypot(r.q[0] - X, r.q[1] - Z), j] : null))
      .filter(Boolean)
      .sort((a, b) => a[0] - b[0]);
    if (links.length) {
      property(links[0][1]);
      return;
    }
    if (b.y !== undefined) note((b.y ? "Edificio de " + b.y + ". " : "") + "Planta y año del catastro, altura medida.", 2600);
    else note((b.name ? b.name + " · " : "") + "Sin ficha asociada. Volumen interpretado.", 2600);
    return;
  }
  if (!readAtCenter()) note("Pulsa el mapa para elegir un destino.", 2000);
}
cvs.oncontextmenu = (e) => e.preventDefault();
cvs.onpointerdown = (e) => {
  if (!ready || drag || document.pointerLockElement === cvs) return;
  backTime = 0;
  cvs.focus({ preventScroll: true });
  cvs.setPointerCapture(e.pointerId);
  let straight =
    player.mode !== 2 && (player.pace > 0.32 || keys.has("KeyW") || e.button === 2) ? cam.a : null;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    a: cam.a,
    p: player.mode === 2 ? cam.p : player.pitch,
    m: false,
    straight,
    button: e.button,
  };
};
cvs.onpointermove = (e) => {
  if (!drag || drag.id != e.pointerId) return;
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.m && abs(dx) + abs(dy) < 4) return;
  drag.m = true;
  action();
  let k =
    (player.mode === 2 ? 1.86 : 3.64) / max(innerWidth * 0.79, innerHeight * 0.63) / (cam.zoom || 1);
  cam.a = drag.a - dx * k;
  if (player.mode === 2) cam.p = clamp(drag.p + dy * k, -1.08, 1.27);
  else player.pitch = clamp(drag.p + dy * k * 0.64, -1.12, 0.96);
};
cvs.onpointerup = (e) => {
  if (drag?.id != e.pointerId) return;
  let prev = drag;
  drag = null;
  if (!prev.m && prev.button === 0) {
    // Con los mandos ocultos, el primer toque los devuelve.
    if (calm) reveal();
    else clickView(e);
  }
  if (prev.m && prev.straight != null && player.pace > 0.32 && player.mode !== 2) {
    viewHold = prev.straight;
    backTime = 0.59;
  }
};
cvs.onpointercancel = cvs.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
cvs.onwheel = (e) => {
  if (!ready) return;
  e.preventDefault();
  action();
  if (player.mode === 2) cam.zoom = clamp((cam.zoom || 1) * Math.exp(-e.deltaY * 0.001), 0.79, 1.84);
  else
    player.range = clamp(
      player.range * Math.exp(e.deltaY * 0.00088),
      player.mode === 1 ? 0.79 : 0.69,
      1.56,
    );
};
let pad = $("wJoy");
pad.onpointerdown = (e) => {
  action();
  freeTour.exit();
  joy = e.pointerId;
  pad.setPointerCapture(joy);
  pad.onpointermove(e);
};
pad.onpointermove = (e) => {
  if (e.pointerId !== joy) return;
  let r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2,
    d = max(1, hypot(x, y) / (r.width * 0.335));
  joyX = x / d / (r.width * 0.335);
  joyY = -y / d / (r.width * 0.335);
  $("wNub").style.transform = "translate(" + x / d + "px," + y / d + "px)";
};
pad.onpointerup = pad.onpointercancel = () => {
  joy = null;
  joyX = joyY = 0;
  $("wNub").style.transform = "none";
};
document.addEventListener("keydown", (e) => {
  if (
    document.body.classList.contains("guided") &&
    ![
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "KeyV",
      "ShiftLeft",
      "ShiftRight",
      "ArrowUp",
      "ArrowLeft",
      "ArrowRight",
      "ArrowDown",
    ].includes(e.code)
  )
    return;
  if (walk.hidden || wd.open || !ready || e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.code == "Escape" && !meteo.hidden) {
    e.preventDefault();
    weatherShow(false);
    cvs.focus();
    return;
  }
  if (freeTour.active && e.code === "Escape") {
    freeTour.exit();
    return;
  }
  if (e.code == "KeyT" && !e.repeat) {
    weatherShow(meteo.hidden);
    return;
  }
  if (meteo.contains(e.target) && e.target.tagName === "INPUT") return;
  if (
    e.target === $("lpTime") &&
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.code)
  )
    return;
  if (
    e.target === dateRange &&
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.code)
  )
    return;
  if (
    [
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ShiftLeft",
      "ShiftRight",
    ].includes(e.code)
  ) {
    action();
    keys.add(e.code);
    e.preventDefault();
  }
  if (e.repeat) return;
  if (rideType && e.code == "Space") {
    keys.add(e.code);
    e.preventDefault();
    return;
  }
  if (e.code == "Space" && (e.target.tagName != "BUTTON" || keys.size || player.pace > 0.1)) {
    e.preventDefault();
    performJump();
  }
  if (e.code == "KeyV") modeSwitch();
  if (e.code == "KeyQ") {
    player.side *= -1;
    need = true;
    lastAction = performance.now();
  }
  if (e.code == "KeyR") {
    action();
    turnBack();
  }
  if (e.code == "KeyC") character();
  if (e.code == "KeyL") lockMouse();
  if (e.code == "KeyH") toggleHUD();
  if (e.code == "KeyG") waveHello();
  if (e.code == "KeyY") freeTour.menu();
  if (e.code == "KeyP") {
    if (freeTour.active) {
      freeTour.toggle();
      return;
    }
    if (route >= 0 || pause >= 0) tourButton();
    else listenHere();
  }
  if (e.code == "KeyN") bookMenu();
  if (e.code == "KeyI") stepThrough();
  if (e.code == "KeyB") explore();
  if (e.code == "KeyJ") saddle(1);
  if (e.code == "KeyK") saddle(2);
  if (e.code == "KeyU") neighborhood();
  if (e.code == "KeyM") selectPlace();
  if (e.code == "KeyF") readBuilding();
  if (e.code == "KeyE") resident();
  if (e.code == "Escape") {
    if (inside) {
      leaveHall();
      return;
    }
    if (escorted) wander();
    stopTour();
    reset();
    if (compact) toggleHUD();
    reveal();
    turnBack(false);
  }
  if (e.code == "BracketLeft") moveEra(-1);
  if (e.code == "BracketRight") moveEra(1);
});
document.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", reset);
window.addEventListener("resize", () => {
  need = true;
});
document.addEventListener("visibilitychange", () => {
  reset();
  if (audio && sound) {
    if (walk.hidden || document.hidden) audio.suspend();
    else audio.resume();
  }
});
wd.onclose = () => {
  closeLook();
  restoreStudio();
  if (voice && window.speechSynthesis) {
    speechSynthesis.cancel();
    voice = null;
  }
  need = true;
};
wd.onclick = (e) => {
  if (e.target === wd) {
    let r = wd.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      wd.close();
  }
};
click("wClose", () => wd.close());
click("wHelp", help);
click("wPlace", selectPlace);
click("wRecord", () => archiveWalk());
click("wMap", selectPlace);
click("wAir", aerial);
click("wFly", () => window.dispatchEvent(new Event("gt-fly")));
click("wGo", tourButton);
click("wSound", () => soundToggle());
click("wStory", resident);
click("wNext", () => moveEra(1));
click("wPrev", () => moveEra(-1));
click("wSkip", () => beginTour(max(route, pause) + 1));

click("wExpand", () => $("full").click());
$("wExpand").hidden = !document.fullscreenEnabled;
$("wSound").innerHTML = mute;

dates.forEach((v, i) => {
  let b = document.createElement("button");
  b.textContent = v;
  b.tabIndex = -1;
  b.title = "Viajar a " + v;
  b.setAttribute("aria-label", b.title);
  b.onclick = () => setEra(i);
  b.style.left = (i / 15) * 100 + "%";
  $("wTicks").appendChild(b);
});
dateRange.oninput = () => {
  let n = +dateRange.value;
  clearTimeout(slideID);
  stopTour();
  setting = true;
  sync(n);
  slideID = setTimeout(() => setEra(n), 110);
};
dateRange.onchange = () => {
  if (setting) setEra(+dateRange.value);
};
hint.innerHTML =
  coarse || innerWidth < 700
    ? "Pulsa Mundo abierto para montar o entrar"
    : icon("move") + " WASD para caminar · Y para freetours · N para escuchar";

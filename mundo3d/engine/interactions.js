function stationNear() {
  let d = 99,
    key = 0;
  for (let j = 1; j < rooms.length; j++) {
    let [title, sub, start, end, where] = rooms[j];
    if (epoch < start || epoch > end) continue;
    let p = ride(where, 0.6),
      dist = hypot(cam.x - p.x, cam.z - p.z);
    if (dist < d && dist < (where == 6 ? 37 : where == 9 ? 17 : where == 5 ? 18 : 9)) {
      d = dist;
      key = j;
    }
  }
  return key;
}
function rail() {
  let lab = inside
    ? "Interiores"
    : rideType == 1
      ? "A caballo"
      : rideType == 2
        ? "Carruaje"
        : "Mundo abierto";
  if ($("roam").dataset.label !== lab) {
    $("roam").dataset.label = lab;
    $("roam").innerHTML = trIcon + lab + "  ›";
  }
  let k = stationNear();
  enterIndex = k;
  let name = inside
    ? "Salir a la calle"
    : rideType
      ? "Bajar"
      : hitched() && hypot(parked.x - cam.x, parked.z - cam.z) < 5
        ? parked.kind == 1
          ? "Montar"
          : "Subir al carruaje"
        : k
          ? "Entrar · " + rooms[k][0]
          : "";
  let p = $("portal");
  p.hidden = !name;
  if (name !== p.textContent) p.textContent = name;
  p.title = name + " (I)";
}
function stepThrough() {
  if (inside) leaveHall();
  else if (rideType) offHorse();
  else if (hitched() && hypot(parked.x - cam.x, parked.z - cam.z) < 5) saddle(parked.kind);
  else if (enterIndex > 0) enterHall(enterIndex);
  else explore();
}
function clearTravel() {
  stopClimb();
  freeTour.exit();
  if (!turningPage) wander();
  if (inside) leaveHall(false);
  parked = null;
  rideType = 0;
  speedNow = 0;
  axle = 0;
  walk.classList.remove("riding");
}
function enterHall(i, auto = false) {
  if (wd.open) wd.close();
  releaseMouse();
  reset();
  stopTour();
  clearMark();
  if (!auto) wander();
  if (inside) leaveHall(false);
  let room = rooms[i],
    where = room[4];
  if (stationNear() != i) {
    let n = epoch < room[2] || epoch > room[3] ? clamp(walks[where][1], room[2], room[3]) : epoch;
    setEra(n, where);
  }
  holdFrame();
  rideType = 0;
  speedNow = 0;
  parked = null;
  home = { cam: { ...cam }, spot, mode: player.mode, head: player.face };
  inside = i;
  cam = position([0, 2.38, 0, i == 1 ? 0.2 : 0.027]);
  spot = -1;
  walk.classList.add("room");
  walk.classList.remove("riding");
  roomBuild();
  spawnAt(cam);
  setMode(2, cam);
  cam.p = i == 1 ? 0.233 : 0.012;
  gameLabels();
  sync();
  updateGuide();
  need = true;
  last = performance.now();
  cvs.focus();
  if (!auto) note("Interior interpretado · " + room[1] + " · I para salir", 3900);
}
function leaveHall(repaint = true) {
  if (!inside) return;
  if (repaint) {
    wander();
    holdFrame();
    reset();
  }
  inside = 0;
  walk.classList.remove("room");
  cam = home.cam;
  spot = home.spot;
  player.mode = home.mode;
  home = null;
  gameLabels();
  baseX = -1000;
  spawnAt(cam);
  if (!repaint) return;
  build(epoch, cam);
  safe(cam);
  sync();
  updateGuide();
  need = true;
  last = performance.now();
  cvs.focus();
}
function roomInfo() {
  if (!inside) return;
  let r = rooms[inside];
  modal(
    "Interior interpretado  /  " + dates[epoch],
    r[0],
    '<div class="panels"><h3>' +
      r[1] +
      "</h3><p>" +
      r[6] +
      '</p><p class="foot">La planta, los muebles y las personas de esta estancia son una interpretación artística. Las referencias de las fachadas se consultan desde la calle.</p><div class="openTabs">' +
      button("inListen", "▶ Escuchar aquí", true) +
      button("inAll", "Otras estancias") +
      button("stepOut", "Volver a la calle") +
      "</div></div>",
  );
  click("inListen", () => playBook(r[5], 0, false));
  click("inAll", explore);
  click("stepOut", () => {
    wd.close();
    leaveHall();
  });
}
function offHorse() {
  if (!rideType) return;
  wander();
  let state = { x: cam.x, z: cam.z, a: player.face, kind: rideType };
  let s = sin(state.a),
    c = cos(state.a),
    b = rideType == 1 ? 1.19 : 1.55;
  for (let [side, z] of [
    [b, 0],
    [-b, 0],
    [0, -2.16],
    [0, rideType == 1 ? 2 : 4.7],
  ]) {
    let x = cam.x + c * side + z * s,
      Z = cam.z + s * side - z * c;
    if (openAt(x, Z)) {
      cam.x = x;
      cam.z = Z;
      break;
    }
  }
  parked = state;
  speedNow = 0;
  rideType = 0;
  reset();
  cam.a = state.a;
  spawnAt(cam);
  walk.classList.remove("riding");
  sync();
  updateGuide();
  need = true;
  cvs.focus();
}
function saddle(k) {
  if (wd.open) wd.close();
  releaseMouse();
  wander();
  if (inside) leaveHall();
  stopTour();
  reset();
  if (k == 0 || k == rideType) {
    offHorse();
    return;
  }
  let origin = { ...cam },
    pt = null;
  if (
    hitched() &&
    parked.kind === k &&
    hypot(cam.x - parked.x, cam.z - parked.z) < 6 &&
    canDrive(parked.x, parked.z, parked.a, k)
  )
    pt = parked;
  for (let r = 0; !pt && r < 5; r += 0.76)
    for (let f = 0; !pt && f < (r ? 10 : 1); f++) {
      let X = cam.x + r * cos((f * ring) / 10),
        Z = cam.z + r * sin((f * ring) / 10);
      for (let turn of [0, 0.28, -0.28, 0.6, -0.6, 1, -1, 1.52, -1.52, PI]) {
        let a = cam.a + turn;
        if (canDrive(X, Z, a, k)) {
          pt = { x: X, z: Z, a };
          break;
        }
      }
    }
  if (!pt) {
    modal(
      "Falta espacio",
      "Busca un paso más ancho",
      "<p>Aquí no cabe el " +
        (k == 2 ? "carruaje" : "caballo") +
        ". Puedes probar en otra calle o salir desde la plaza en 1911.</p>" +
        button("wider", "Ir a Plaza Nueva", true),
    );
    click("wider", () => {
      locate([49, 310, 0, 0.12], 10);
      saddle(k);
    });
    return;
  }
  holdFrame();
  rideType = k;
  walk.classList.add("riding");
  speedNow = 0;
  parked = null;
  axle = 0;
  Object.assign(cam, { x: pt.x, z: pt.z, a: pt.a });
  spawnAt(cam);
  player.pitch = k == 2 ? -0.193 : -0.15;
  if (player.mode == 2) setMode(0, cam);
  gameLabels();
  identify();
  sync();
  updateGuide();
  last = performance.now();
  need = true;
  cvs.focus();
  note(
    coarse
      ? "Mando para dirigir · Pulsa Bajar para continuar a pie"
      : "W y S · Avanzar y retroceder    A y D · Girar    Espacio · Frenar",
    3400,
  );
}
function explore() {
  let highlights = rooms
    .slice(1)
    .map(
      (r, j) =>
        '<button class="roomBtn" data-door="' +
        (j + 1) +
        '"><img alt="" src="' +
        roomsArt[j] +
        '"><span>' +
        r[0] +
        "<small>" +
        r[1] +
        " · " +
        dates[r[2]] +
        " – " +
        dates[r[3]] +
        "</small></span></button>",
    )
    .join("");
  modal(
    "Vitoria-Gasteiz  /  " + dates[epoch],
    "Mundo abierto",
    '<div class="panels"><div class="album">' +
      [1, 2]
        .map(
          (k, i) =>
            '<button data-ride="' +
            k +
            '" class="roomBtn"><img src="' +
            roomsArt[6 + i] +
            '" alt=""><span>' +
            (k == 1 ? "Montar a caballo" : "Conducir el carruaje") +
            "<small>" +
            (rideType == k
              ? "Bajar y seguir a pie"
              : k == 1
                ? "Paso y galope · J"
                : "Avance y marcha atrás · K") +
            "</small></span></button>",
        )
        .join("") +
      '</div><p class="foot">W y S para avanzar o retroceder, A y D para girar, Mayús para acelerar y Espacio para frenar. Pulsa I para bajar. Los dos transportes están disponibles en todas las épocas como opción de juego.</p><div class="openTabs">' +
      button("wLivre", "A pie") +
      button("travelMusic", podcastText("Pódcast", "Podcastak"), true) +
      button("neighbors", "Vida del barrio") +
      button("shortTour", "Paseo breve") +
      button("riseUp", say("Subir en globo", "Igo globora")) +
      '</div><h3>Interiores visitables</h3><div class="album">' +
      highlights +
      '</div><p class="foot">Accede desde la calle con I o elige una estancia. Si aún no existe en tu época, viajarás a una fecha compatible. Son escenas interpretadas. Haz clic dentro para descubrir su historia.</p></div>',
  );
  wd.querySelectorAll("[data-ride]").forEach((x) => (x.onclick = () => saddle(+x.dataset.ride)));
  wd.querySelectorAll("[data-door]").forEach((x) => (x.onclick = () => enterHall(+x.dataset.door)));
  click("wLivre", () => {
    wd.close();
    freeTour.exit();
    wander();
    if (inside) leaveHall();
    if (rideType) offHorse();
  });
  click("riseUp", () => window.dispatchEvent(new Event("gt-fly")));
  click("neighbors", neighborhood);
  click("travelMusic", bookMenu);
  click("shortTour", () => {
    wd.close();
    endListen();
    beginTour();
  });
}
function neighborhood() {
  if (inside) leaveHall();
  const distTo = (p) => {
    const [x, z] = actDay(p, tm);
    return hypot(cam.x - x, cam.z - z);
  };
  let local = social
    .map((p) => ({ p, d: distTo(p) }))
    .filter(({ d }) => d < 35)
    .sort((a, b) => a.d - b.d)
    .map(({ p }) => p);
  local = local.filter((p, j) => local.findIndex((q) => q.agenda === p.agenda) == j);
  let content = local
    .map((p, j) => {
      let A = p.agenda;
      actDay(p, tm);
      return (
        '<button data-neighbor="' +
        j +
        '"><span>' +
        fmtTime(A[5]) +
        " – " +
        fmtTime(A[6]) +
        "</span>" +
        A[0] +
        " · " +
        p.activity +
        "<small>" +
        p.road +
        " · " +
        (isAwake(p) ? "Acercarse" : "Visitar al comenzar el día") +
        "</small></button>"
      );
    })
    .join("");
  modal(
    "Vida del barrio   /   " + fmtTime(env.hour),
    "Un día en la ciudad",
    '<div class="panels"><p class="foot">Cada personaje tiene un horario. La lluvia acelera los recados y, al anochecer, los vecinos se retiran. Los nombres y las rutinas son ficticios.</p><div class="openTabs">' +
      button("clockGo", env.auto ? "Pausar el día" : "Ver pasar el día", true) +
      button("clockSet", "Elegir la hora") +
      button("tradeGo", daily[epoch]) +
      '</div><div class="agenda">' +
      (content || "<p>Acércate a una de las calles principales para conocer a sus vecinos.</p>") +
      "</div>" +
      button("marketGo", "Ir al barrio más cercano") +
      "</div>",
  );
  click("clockGo", () => {
    wd.close();
    env.auto = !env.auto;
    if (env.auto) still = false;
    weatherUI(true);
    need = true;
  });
  click("clockSet", () => {
    wd.close();
    weatherShow(true);
  });
  click("tradeGo", meetLife);
  click("marketGo", () => {
    jump(epoch < 2 ? 0 : epoch < 4 ? 1 : epoch < 7 ? 2 : 6);
    neighborhood();
  });
  wd.querySelectorAll("[data-neighbor]").forEach(
    (x) =>
      (x.onclick = () => {
        let p = local[+x.dataset.neighbor];
        if (!isAwake(p)) setHour((p.agenda[5] + 0.05) * 60);
        let t = tm,
          [X, Z, a] = actDay(p, t);
        locate(
          [X + 2.56 * sin(a + 0.37), Z + 2.56 * cos(a + 0.37), -a - 0.37, 0.02],
          epoch,
          p.agenda[0] + " · " + p.activity,
          [X, Z],
        );
        tm = t;
      }),
  );
}
click("roam", explore);
click("portal", stepThrough);

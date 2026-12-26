// Ventana al pasado: cámara, GPS, brújula y giroscopio del móvil sobre el paseo a pie.
// Todo se calcula en el teléfono. La posición y la imagen no se envían a ningún sitio.
import { gpsToWalk, gridTurn } from "./geo.mjs";
import { kaleak } from "./kaleak.mjs";
const { min, max, sin, cos, hypot, abs, PI, atan2, asin, round, tan } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
const RAD = PI / 180;
const turnTo = (a, b) => atan2(sin(b - a), cos(b - a));
const paths = {
  close: "M5 5l14 14M19 5 5 19",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  plan: "M12 22S4.5 15 4.5 9A7.5 7.5 0 0 1 19.5 9C19.5 15 12 22 12 22ZM12 6a3 3 0 1 0 .01 0",
  sun: "M12 8a4 4 0 1 0 .01 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  shot: "M2 7h5l1-3h8l1 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  level: "M3 12h18M12 3v18M6 9l-3 3 3 3m12-6 3 3-3 3",
};
const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
const QR = "M0 0h7v1H0M10 0h1v1H10M12 0h3v1H12M17 0h2v1H17M22 0h7v1H22M0 1h1v1H0M6 1h1v1H6M8 1h1v1H8M10 1h1v1H10M12 1h1v1H12M22 1h1v1H22M28 1h1v1H28M0 2h1v1H0M2 2h3v1H2M6 2h1v1H6M8 2h1v1H8M10 2h1v1H10M14 2h3v1H14M19 2h2v1H19M22 2h1v1H22M24 2h3v1H24M28 2h1v1H28M0 3h1v1H0M2 3h3v1H2M6 3h1v1H6M8 3h1v1H8M10 3h1v1H10M13 3h1v1H13M17 3h1v1H17M22 3h1v1H22M24 3h3v1H24M28 3h1v1H28M0 4h1v1H0M2 4h3v1H2M6 4h1v1H6M9 4h1v1H9M11 4h1v1H11M13 4h1v1H13M16 4h1v1H16M19 4h2v1H19M22 4h1v1H22M24 4h3v1H24M28 4h1v1H28M0 5h1v1H0M6 5h1v1H6M10 5h1v1H10M12 5h3v1H12M17 5h2v1H17M22 5h1v1H22M28 5h1v1H28M0 6h7v1H0M8 6h1v1H8M10 6h1v1H10M12 6h1v1H12M14 6h1v1H14M16 6h1v1H16M18 6h1v1H18M20 6h1v1H20M22 6h7v1H22M8 7h2v1H8M12 7h1v1H12M15 7h2v1H15M18 7h3v1H18M0 8h1v1H0M6 8h1v1H6M8 8h2v1H8M11 8h4v1H11M17 8h1v1H17M19 8h1v1H19M21 8h2v1H21M25 8h3v1H25M2 9h1v1H2M5 9h1v1H5M8 9h1v1H8M12 9h1v1H12M14 9h2v1H14M18 9h3v1H18M23 9h2v1H23M26 9h2v1H26M1 10h1v1H1M6 10h1v1H6M8 10h2v1H8M11 10h2v1H11M15 10h4v1H15M20 10h1v1H20M24 10h1v1H24M2 11h1v1H2M7 11h3v1H7M14 11h1v1H14M16 11h1v1H16M21 11h1v1H21M23 11h3v1H23M1 12h1v1H1M6 12h1v1H6M8 12h2v1H8M13 12h4v1H13M19 12h2v1H19M22 12h1v1H22M28 12h1v1H28M1 13h3v1H1M5 13h1v1H5M8 13h2v1H8M12 13h1v1H12M15 13h2v1H15M18 13h3v1H18M22 13h3v1H22M27 13h2v1H27M1 14h2v1H1M6 14h3v1H6M12 14h1v1H12M15 14h1v1H15M20 14h4v1H20M25 14h2v1H25M0 15h1v1H0M3 15h1v1H3M5 15h1v1H5M9 15h3v1H9M14 15h2v1H14M20 15h3v1H20M24 15h1v1H24M26 15h1v1H26M28 15h1v1H28M0 16h1v1H0M3 16h2v1H3M6 16h1v1H6M8 16h1v1H8M10 16h1v1H10M15 16h3v1H15M19 16h1v1H19M23 16h1v1H23M25 16h2v1H25M0 17h1v1H0M3 17h2v1H3M11 17h1v1H11M13 17h1v1H13M15 17h10v1H15M26 17h3v1H26M0 18h7v1H0M8 18h2v1H8M11 18h2v1H11M15 18h1v1H15M17 18h1v1H17M19 18h3v1H19M24 18h2v1H24M28 18h1v1H28M0 19h1v1H0M3 19h2v1H3M7 19h1v1H7M10 19h2v1H10M13 19h1v1H13M15 19h2v1H15M18 19h2v1H18M22 19h1v1H22M24 19h1v1H24M0 20h1v1H0M6 20h1v1H6M8 20h3v1H8M14 20h1v1H14M17 20h2v1H17M20 20h5v1H20M26 20h3v1H26M8 21h1v1H8M10 21h1v1H10M14 21h7v1H14M24 21h2v1H24M0 22h7v1H0M9 22h1v1H9M12 22h1v1H12M15 22h1v1H15M17 22h1v1H17M19 22h2v1H19M22 22h1v1H22M24 22h3v1H24M0 23h1v1H0M6 23h1v1H6M9 23h2v1H9M12 23h1v1H12M14 23h1v1H14M18 23h3v1H18M24 23h1v1H24M27 23h2v1H27M0 24h1v1H0M2 24h3v1H2M6 24h1v1H6M10 24h1v1H10M13 24h3v1H13M19 24h7v1H19M28 24h1v1H28M0 25h1v1H0M2 25h3v1H2M6 25h1v1H6M10 25h1v1H10M12 25h5v1H12M18 25h4v1H18M25 25h2v1H25M28 25h1v1H28M0 26h1v1H0M2 26h3v1H2M6 26h1v1H6M9 26h2v1H9M14 26h2v1H14M18 26h3v1H18M22 26h6v1H22M0 27h1v1H0M6 27h1v1H6M11 27h1v1H11M13 27h1v1H13M16 27h1v1H16M21 27h3v1H21M25 27h2v1H25M28 27h1v1H28M0 28h7v1H0M8 28h2v1H8M11 28h1v1H11M13 28h1v1H13M15 28h3v1H15M19 28h1v1H19M21 28h1v1H21M23 28h2v1H23M26 28h1v1H26";
// Calles con vistas para probarla lejos de Vitoria, en metros del paseo.
const SPOTS = [
  ["Plaza de Santa María", 18.45, -132, 3.04],
  ["Calle Cuchillería", 176.18, 122, -0.206],
  ["Plaza Nueva", 48.7, 312, -0.34],
];

// Orientación de la cámara trasera a partir de los ángulos del navegador (Z-X'-Y'') y del giro de la pantalla.
// Devuelve rumbo desde el norte, inclinación y ladeo, los tres en radianes.
export function attitude(alpha, beta, gamma, screen = 0) {
  const a = alpha * RAD,
    b = beta * RAD,
    g = gamma * RAD,
    s = screen * RAD;
  const cA = cos(a), sA = sin(a), cB = cos(b), sB = sin(b), cG = cos(g), sG = sin(g);
  const M = [
    [cA * cG - sA * sB * sG, -cB * sA, cG * sA * sB + cA * sG],
    [cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB],
    [-cB * sG, sB, cB * cG],
  ];
  const look = M.map((r) => -r[2]),
    top = M.map((r) => r[0] * sin(s) + r[1] * cos(s));
  const yaw = atan2(look[0], look[1]),
    pitch = asin(clamp(look[2], -1, 1));
  const right = [cos(yaw), -sin(yaw), 0],
    up = [-sin(yaw) * sin(pitch), -cos(yaw) * sin(pitch), cos(pitch)];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return { yaw, pitch, roll: atan2(dot(top, right), dot(top, up)), nose: atan2(M[0][1], M[1][1]), flat: hypot(M[0][1], M[1][1]) };
}

export function installWindow(atlas, { open, close }) {
  const { $ } = atlas,
    tr = (es, eu) => (atlas.lang === "eu" ? eu : es),
    phone = matchMedia("(pointer: coarse)");
  const intro = document.createElement("dialog");
  intro.id = "lensIntro";
  document.body.append(intro);
  const video = document.createElement("video");
  video.id = "lensVideo";
  video.muted = video.playsInline = true;
  video.setAttribute("playsinline", "");
  const box = document.createElement("section");
  box.id = "lens";
  box.hidden = true;
  box.innerHTML = `<div id="lTouch"></div>
 <div id="lHead"><div><b></b><span role="status"></span></div><button id="lClose"></button></div>
 <p id="lTip" role="status"></p>
 <div id="lSide"><button id="lPlace"></button><button id="lSun"></button><button id="lShot"></button></div>
 <div id="lFoot"><div id="lEra"><button id="lPrev"></button><output></output><button id="lNext"></button></div>
 <label id="lMix"><span></span><input type="range" min="0" max="100" value="100"><b></b></label></div>
 <div id="lPlan" hidden><canvas width="640" height="640"></canvas><p></p><div><button id="lGps"></button><button id="lHere"></button></div></div>`;
  $("walk").prepend(video);
  $("walk").append(box);
  const el = (id) => box.querySelector("#" + id),
    head = el("lHead").querySelector("b"),
    info = el("lHead").querySelector("span"),
    era = el("lEra").querySelector("output"),
    mix = el("lMix").querySelector("input");
  const S = { on: false, engine: null, heading: null, relative: 0, compass: false, sensor: false, yaw: 0, pitch: 0, focal: 0, fov: 65, fix: null, gps: false, far: 0, real: true, stream: null, lock: null, watch: 0, demo: false };
  try {
    S.fov = clamp(+localStorage.getItem("gt-lens-fov") || 65, 40, 95);
  } catch {}
  let tipID, plan = null, raf = 0;

  function tip(text, ms = 6500) {
    clearTimeout(tipID);
    el("lTip").textContent = text;
    el("lTip").classList.toggle("on", !!text);
    if (text && ms) tipID = setTimeout(() => el("lTip").classList.remove("on"), ms);
  }
  function label(id, title, icon) {
    const b = el(id);
    b.title = title;
    b.setAttribute("aria-label", title);
    b.innerHTML = svg(paths[icon]);
  }
  function texts() {
    label("lClose", tr("Cerrar la ventana", "Itxi leihoa"), "close");
    label("lPlace", tr("Colocarme en el plano", "Kokatu planoan"), "plan");
    label("lSun", tr("Cambiar la luz", "Aldatu argia"), "sun");
    label("lShot", tr("Guardar una foto", "Gorde argazkia"), "shot");
    label("lPrev", tr("Época anterior", "Aurreko garaia"), "prev");
    label("lNext", tr("Época siguiente", "Hurrengo garaia"), "next");
    el("lMix").querySelector("span").textContent = tr("Hoy", "Gaur");
    mix.setAttribute("aria-label", tr("Mezcla entre la cámara y la época", "Kameraren eta garaiaren arteko nahasketa"));
    box.setAttribute("aria-label", tr("Ventana al pasado", "Iraganerako leihoa"));
    el("lGps").textContent = tr("Usar el GPS", "Erabili GPSa");
    el("lHere").textContent = tr("Estoy aquí", "Hemen nago");
    el("lPlan").querySelector("p").textContent = tr("Mueve el plano hasta que la marca quede donde estás.", "Mugitu planoa marka zauden lekuan gelditu arte.");
  }
  function presentation() {
    const direct = location.origin.replace(/^https?:\/\//, "") + "/ventana";
    intro.innerHTML =
      '<button class="close tool" id="liX" aria-label="' + tr("Cerrar", "Itxi") + '">' + svg(paths.close) + "</button>" +
      "<h2>" + tr("Ventana al pasado", "Iraganerako leihoa") + "</h2><p>" +
      tr("Levanta el móvil en una calle del Casco Viejo y mira la misma calle en la época que elijas. Un mando mezcla lo que ve la cámara con la ciudad recreada.", "Altxatu mugikorra Alde Zaharreko kale batean eta ikusi kale bera nahi duzun garaian. Aginte batek kamerak ikusten duena eta hiri berreraikia nahasten ditu.") +
      "</p>" +
      (phone.matches
        ? "<ul><li>" + tr("Usa la cámara, la ubicación y la brújula. Nada sale de tu teléfono.", "Kamera, kokapena eta iparrorratza erabiltzen ditu. Ezer ez da zure telefonotik ateratzen.") +
          "</li><li>" + tr("El GPS se equivoca unos metros y la brújula unos grados. Si no encaja, arrastra la escena con el dedo.", "GPSak metro batzuk huts egiten du, eta iparrorratzak gradu batzuk. Ez badator bat, arrastatu eszena hatzarekin.") +
          "</li><li>" + tr("Párate para mirar y vigila el tráfico.", "Gelditu begiratzeko eta kontuz trafikoarekin.") + "</li></ul>" +
          '<div class="liRow"><button id="liGo" class="primary">' + tr("Estoy en Vitoria", "Gasteizen nago") + '</button><button id="liDemo">' + tr("Probar desde otro sitio", "Beste toki batetik probatu") + "</button></div>"
        : '<div class="liPc"><svg viewBox="-2 -2 33 33" role="img" aria-label="' + direct + '"><path d="' + QR + '"/></svg><div><p>' +
          tr("Funciona en el móvil. Apunta la cámara a este código o abre ", "Mugikorrean dabil. Bideratu kamera kode honetara edo ireki ") + "<b>" + direct + "</b></p>" +
          '<button id="liDemo">' + tr("Probar aquí con el ratón", "Probatu hemen saguarekin") + "</button></div></div>");
    intro.querySelector("#liX").onclick = () => intro.close();
    intro.querySelector("#liDemo").onclick = () => begin(true);
    if (intro.querySelector("#liGo")) intro.querySelector("#liGo").onclick = () => begin(false);
    if (!intro.open) intro.showModal();
  }

  // Brújula. Android da el rumbo absoluto; iOS, un giro relativo y el rumbo aparte.
  function orient(e) {
    if (!S.on || e.alpha == null || e.beta == null) return;
    const angle = screen.orientation?.angle ?? window.orientation ?? 0,
      q = attitude(e.alpha, e.beta, e.gamma, angle);
    if (typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0) {
      // Solo con el móvil algo tumbado el rumbo del borde superior es fiable.
      if (q.flat > 0.3 && q.pitch < 0) {
        const off = turnTo(q.nose, e.webkitCompassHeading * RAD);
        S.relative += turnTo(S.relative, off) * (S.compass ? 0.04 : 1);
        S.compass = true;
      }
    } else if (e.absolute || e.type === "deviceorientationabsolute") S.compass = true;
    S.sensor = true;
    S.heading = q.yaw + S.relative + (S.grid || 0);
    S.last = q;
    aim();
  }
  function aim() {
    if (!S.engine) return;
    if (S.sensor) S.engine.aimLens({ a: S.heading + S.yaw, p: clamp(S.last.pitch + S.pitch, -1.45, 1.45), roll: S.last.roll });
    else S.engine.aimLens({ a: S.yaw, p: S.pitch, roll: 0 });
  }
  // La imagen de la cámara cubre la pantalla recortada: su distancia focal, en píxeles de pantalla.
  function lensFocal() {
    const W = innerWidth, H = innerHeight;
    if (video.videoWidth) {
      const k = max(W / video.videoWidth, H / video.videoHeight);
      S.focal = (max(video.videoWidth, video.videoHeight) * k) / 2 / tan((S.fov * RAD) / 2);
    } else S.focal = max(W, H) / 2 / tan((S.fov * RAD) / 2);
    S.engine?.aimLens({ focal: S.focal });
  }
  function locate(p) {
    const { latitude, longitude, accuracy } = p.coords,
      [x, z] = gpsToWalk(latitude, longitude),
      now = performance.now();
    S.grid = -gridTurn(latitude, longitude);
    S.accuracy = accuracy;
    if (!S.fix || hypot(x - S.fix.x, z - S.fix.z) > 60 + accuracy) S.fix = { x, z, v: accuracy ** 2, t: now };
    else {
      // Media ponderada: una lectura mala pesa poco y al andar pesa más la última.
      const f = S.fix;
      f.v += ((now - f.t) / 1000) * 1.6;
      const k = f.v / (f.v + accuracy ** 2);
      f.x += (x - f.x) * k;
      f.z += (z - f.z) * k;
      f.v *= 1 - k;
      f.t = now;
    }
    if (S.gps && S.engine) settle();
  }
  function settle() {
    const spot = S.engine.lensSpot(S.fix.x, S.fix.z, S.accuracy);
    if (!spot.within) {
      S.far = hypot(S.fix.x - 60, S.fix.z);
      if (!S.demo) {
        S.demo = true;
        S.gps = false;
        here(SPOTS[0]);
        tip(
          tr("Estás a ", "") + (S.far > 1500 ? round(S.far / 1000) + " km" : round(S.far) + " m") +
            tr(" de las calles recreadas. Te he puesto en la plaza de Santa María para que la pruebes.", "-ra zaude berreraikitako kaleetatik. Santa Maria plazan jarri zaitut, proba dezazun."),
          11000,
        );
      }
      return;
    }
    S.engine.aimLens({ x: spot.x, z: spot.z });
    S.street = spot.name;
  }
  function here([name, x, z, a]) {
    const spot = S.engine.lensSpot(x, z, 4);
    S.engine.aimLens({ x: spot.x, z: spot.z });
    S.street = name;
    if (a != null && !S.sensor) S.yaw = a;
    aim();
  }
  const street = () => S.street && tr(S.street, kaleak[S.street] || S.street);
  function status() {
    if (!S.on) return;
    raf = setTimeout(status, 500);
    const e = S.engine?.lensYear();
    if (!e) return;
    era.textContent = e.year;
    el("lMix").querySelector("b").textContent = e.year;
    el("lPrev").disabled = e.first;
    el("lNext").disabled = e.last;
    head.textContent = street() || tr(e.place, "Vitoria-Gasteiz");
    info.textContent = S.gps
      ? S.fix
        ? "GPS ±" + round(S.accuracy) + " m" + (S.compass ? "" : tr(" · sin brújula, arrastra para orientar", " · iparrorratzik gabe, arrastatu"))
        : tr("Buscando el GPS…", "GPSa bilatzen…")
      : S.placed
        ? tr("Colocado a mano", "Eskuz kokatua")
        : tr("Modo de prueba", "Proba modua");
  }

  async function begin(demo) {
    intro.close();
    Object.assign(S, { on: true, demo, gps: !demo, placed: false, fix: null, compass: false, sensor: false, relative: 0, yaw: 0, pitch: 0, street: "" });
    // iOS solo pregunta dentro del gesto: primero la orientación, después lo demás.
    let allowed = true;
    try {
      const ask = window.DeviceOrientationEvent?.requestPermission;
      if (ask) allowed = (await ask.call(window.DeviceOrientationEvent)) === "granted";
    } catch {
      allowed = false;
    }
    S.denied = !allowed;
    if (phone.matches) {
      window.addEventListener("ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation", orient);
    }
    const camera = phone.matches || !demo
      ? navigator.mediaDevices?.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
          .then(async (stream) => {
            if (!S.on) return stream.getTracks().forEach((t) => t.stop());
            S.stream = stream;
            video.srcObject = stream;
            await video.play().catch(() => {});
            lensFocal();
          })
          .catch(() => (S.blocked = true))
      : null;
    if (!demo && navigator.geolocation)
      S.watch = navigator.geolocation.watchPosition(locate, () => S.on && !S.fix && tip(tr("No llega la ubicación. Actívala en los ajustes o colócate en el plano.", "Kokapena ez da iristen. Aktibatu ezarpenetan edo kokatu planoan."), 9000), { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
    navigator.wakeLock?.request("screen").then((l) => (S.lock = l)).catch(() => {});
    texts();
    try {
      const first = SPOTS[0];
      S.engine = await open({ x: first[1], z: first[2], a: first[3] });
    } catch (e) {
      console.error(e);
      leave();
      return;
    }
    if (!S.engine || !S.on) return leave();
    S.engine.openLens();
    document.body.classList.add("lensing");
    box.hidden = false;
    S.real = !demo;
    S.engine.lensLight(S.real ? new Date() : null);
    here(SPOTS[0]);
    if (S.fix && S.gps) settle();
    lensFocal();
    await camera;
    video.hidden = !S.stream;
    blend(S.stream ? 0 : 100);
    if (S.stream) reveal();
    const q = new URLSearchParams(location.search);
    q.set("modo", "ventana");
    history.replaceState(null, "", "?" + q);
    status();
    if (demo)
      tip(
        S.stream || S.sensor
          ? tr("Gira sobre ti para mirar alrededor. Las calles de prueba están en el plano.", "Biratu ingurura begiratzeko. Probako kaleak planoan daude.")
          : tr("Arrastra para mirar alrededor. En la calle, el móvil lo hace solo.", "Arrastatu ingurura begiratzeko. Kalean, mugikorrak berak egiten du."),
      );
    else if (S.denied && !S.sensor) tip(tr("Sin permiso de movimiento, arrastra la escena para orientarla.", "Mugimenduaren baimenik gabe, arrastatu eszena orientatzeko."), 9000);
    else if (S.blocked) tip(tr("Sin permiso de cámara se ve solo la época. El plano y la brújula funcionan igual.", "Kameraren baimenik gabe garaia bakarrik ikusten da. Planoa eta iparrorratza berdin dabiltza."), 9000);
    else tip(tr("Si no encaja con la calle, arrastra la escena con el dedo. Con dos dedos ajustas el tamaño.", "Ez badator bat kalearekin, arrastatu eszena hatzarekin. Bi hatzekin tamaina doitzen da."), 9000);
  }
  function blend(v) {
    mix.value = v;
    S.engine?.aimLens({ blend: v / 100 });
    box.style.setProperty("--mix", v + "%");
  }
  // La primera vez, la época aparece poco a poco sobre la calle de hoy.
  function reveal() {
    const start = performance.now();
    let last = 0;
    const go = (now) => {
      if (!S.on || +mix.value !== last) return;
      last = round(clamp((now - start - 1400) / 3200, 0, 1) * 100);
      blend(last);
      if (last < 100) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  function leave(back = true) {
    if (!S.on) return;
    S.on = false;
    clearTimeout(raf);
    window.removeEventListener("deviceorientationabsolute", orient);
    window.removeEventListener("deviceorientation", orient);
    S.stream?.getTracks().forEach((t) => t.stop());
    S.stream = video.srcObject = null;
    S.lock?.release().catch(() => {});
    S.lock = null;
    if (S.watch) navigator.geolocation.clearWatch(S.watch);
    S.watch = 0;
    S.engine?.closeLens();
    box.hidden = true;
    el("lPlan").hidden = true;
    document.body.classList.remove("lensing");
    const q = new URLSearchParams(location.search);
    q.delete("modo");
    history.replaceState(null, "", "?" + q);
    if (back) close();
  }

  // Un dedo corrige el rumbo; dos, el tamaño de la escena respecto a la cámara.
  const pad = el("lTouch"),
    fingers = new Map();
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return b ? hypot(a[0] - b[0], a[1] - b[1]) : 0;
  };
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  pad.onpointermove = (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const before = spread();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) {
      const k = 1 / (S.focal || 700);
      S.yaw -= (e.clientX - old[0]) * k;
      S.pitch = clamp(S.pitch + (e.clientY - old[1]) * k, S.sensor ? -0.35 : -1.2, S.sensor ? 0.35 : 1.2);
      aim();
    } else if (before) {
      S.fov = clamp(S.fov * (before / max(spread(), 1)), 40, 95);
      lensFocal();
      try {
        localStorage.setItem("gt-lens-fov", S.fov.toFixed(1));
      } catch {}
    }
  };
  pad.onpointerup = pad.onpointercancel = (e) => fingers.delete(e.pointerId);

  mix.oninput = () => blend(+mix.value);
  el("lClose").onclick = () => leave();
  const travel = (d) => {
    S.engine.lensYear(d);
    clearTimeout(raf);
    status();
  };
  el("lPrev").onclick = () => travel(-1);
  el("lNext").onclick = () => travel(1);
  el("lSun").onclick = () => {
    S.real = !S.real;
    S.engine.lensLight(S.real ? new Date() : null);
    tip(S.real ? tr("Luz de este momento", "Une honetako argia") : tr("Luz de tarde", "Arratsaldeko argia"), 2200);
  };
  el("lShot").onclick = async () => {
    const past = S.engine.lensFrame(),
      c = document.createElement("canvas"),
      k = max(1, min(2, 1600 / max(innerWidth, innerHeight))),
      W = (c.width = round(innerWidth * k)),
      H = (c.height = round(innerHeight * k)),
      x = c.getContext("2d");
    if (S.stream) {
      const f = max(W / video.videoWidth, H / video.videoHeight),
        w = video.videoWidth * f,
        h = video.videoHeight * f;
      x.drawImage(video, (W - w) / 2, (H - h) / 2, w, h);
    }
    x.globalAlpha = S.stream ? mix.value / 100 : 1;
    x.drawImage(past, 0, 0, W, H);
    x.globalAlpha = 1;
    const size = round(min(W, H) * 0.034);
    x.fillStyle = "#0b1719b3";
    x.fillRect(0, H - size * 2.4, W, size * 2.4);
    x.fillStyle = "#fffaf0";
    x.font = "600 " + size + "px sans-serif";
    x.fillText((street() || "Vitoria-Gasteiz") + " · " + era.textContent + " · " + tr("recreación de Gasteiztoria", "Gasteiztoriaren berreraikuntza"), size, H - size * 0.85, W - 2 * size);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9)),
      file = new File([blob], "gasteiztoria-" + era.textContent.replace(/\W+/g, "") + ".jpg", { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };

  // Plano para colocarse a mano: la marca queda fija en el centro y se mueve el plano.
  const sheet = el("lPlan"),
    canvas = sheet.querySelector("canvas");
  function drawPlan() {
    S.engine.lensPlan(canvas, plan.x, plan.z, plan.s, [plan.x, plan.z]);
    const x = canvas.getContext("2d"),
      m = canvas.width / 2,
      look = S.engine.whereAmI().a - PI / 2;
    x.save();
    x.translate(m, m);
    x.rotate(look);
    x.fillStyle = "#c2512f40";
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, 105, -0.5, 0.5);
    x.fill();
    x.beginPath();
    x.arc(0, 0, 17, 0, 2 * PI);
    x.fillStyle = "#fffaf0";
    x.fill();
    x.beginPath();
    x.arc(0, 0, 12, 0, 2 * PI);
    x.fillStyle = "#c2512f";
    x.fill();
    x.restore();
  }
  el("lPlace").onclick = () => {
    if (!sheet.hidden) return (sheet.hidden = true);
    const now = S.engine.whereAmI();
    plan = { x: now.x, z: now.z, s: 3.4 };
    sheet.hidden = false;
    el("lGps").hidden = !S.fix || S.far > 0;
    drawPlan();
  };
  let hold = null;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    hold = [e.clientX, e.clientY];
  };
  canvas.onpointermove = (e) => {
    if (!hold) return;
    const k = canvas.width / canvas.clientWidth / plan.s;
    plan.x = clamp(plan.x - (e.clientX - hold[0]) * k, -270, 455);
    plan.z = clamp(plan.z - (e.clientY - hold[1]) * k, -450, 432);
    hold = [e.clientX, e.clientY];
    drawPlan();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (hold = null);
  el("lHere").onclick = () => {
    const spot = S.engine.lensSpot(plan.x, plan.z, 0);
    S.engine.aimLens({ x: spot.x, z: spot.z });
    Object.assign(S, { gps: false, placed: true, street: spot.name });
    sheet.hidden = true;
  };
  el("lGps").onclick = () => {
    Object.assign(S, { gps: true, placed: false });
    settle();
    sheet.hidden = true;
  };
  window.addEventListener("resize", () => S.on && lensFocal());
  window.addEventListener("gt-lang", () => {
    texts();
    name();
  });
  window.addEventListener("keydown", (e) => {
    if (!S.on) return;
    if (e.key === "Escape") leave();
    e.stopImmediatePropagation();
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (!S.on || document.hidden) return;
    video.play().catch(() => {});
    navigator.wakeLock?.request("screen").then((l) => (S.lock = l)).catch(() => {});
  });
  const name = () => {
    $("past").lastElementChild.textContent = tr("Ventana al pasado", "Iraganerako leihoa");
  };
  name();
  texts();
  $("past").onclick = presentation;
  return { presentation, begin, leave, orient, locate, state: S };
}

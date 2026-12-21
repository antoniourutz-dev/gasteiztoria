import { installDiscovery } from "./src/discover.mjs";
import { voiceURL } from "./src/voice.mjs";
const atlas = window.GT,
  { $, icon, clamp } = atlas;
const tr = (es, eu) => (atlas.lang === "eu" ? eu : es);
const small = matchMedia("(prefers-reduced-motion: reduce)");
const walk = $("walk"),
  person = $("gtPerson"),
  line = $("gtPath"),
  seek = $("gtSeek"),
  guide = $("gtGuide");
const onStreet = () => !walk.hidden;
const guided = () => !guide.hidden;
const audio = new Audio();
audio.preload = "auto";
const number = (n) => String(n).padStart(2, "0");
const stamp = (n) => Math.floor(n / 60) + ":" + number(Math.floor(n) % 60);
let engine,
  pending,
  route,
  items,
  step = 0,
  phase = "",
  rev = 0,
  paused = false,
  loading = false,
  journey,
  noticeID,
  wantsStreet = false,
  request = 0;
function label(id, title, im) {
  const el = $(id);
  el.setAttribute("aria-label", title);
  el.title = title;
  if (im) el.innerHTML = icon(im);
}
function fold(value, focus = false) {
  $("miniExpand").setAttribute("aria-expanded", String(!value));
  $("gtPanel").hidden = value;
  $("gtMini").hidden = !value;
  if (focus) $(value ? "miniExpand" : "gtFold").focus({ preventScroll: true });
}
$("miniExpand").onclick = () => fold(false, true);
$("gtFold").onclick = () => fold(true, true);
for (const [part, control] of [
  ["Play", "Play"],
  ["Mode", "Foot"],
  ["Next", "Next"],
  ["Exit", "Exit"],
])
  $("mini" + part).onclick = () => $("gt" + control).click();
function translate() {
  const home = tr("← Inicio", "← Hasiera");
  $("homeText").textContent = home + " · Gasteiztoria";
  $("guideHome").textContent = home;
  for (const id of ["wHome", "guideHome"]) {
    $(id).href = "/?lang=" + atlas.lang;
    label(id, tr("Volver al inicio de Gasteiztoria", "Itzuli Gasteiztoriaren hasierara"));
  }
  label("gtFold", tr("Minimizar el reproductor", "Minimizatu erreproduzigailua"));
  label(
    "miniExpand",
    tr("Ampliar el reproductor y ver las paradas", "Zabaldu erreproduzigailua eta ikusi geldialdiak"),
  );
  label("miniExit", tr("Salir del recorrido", "Ibilbidetik irten"), "x");
  $("walkBack").lastElementChild.textContent = tr("A pie", "Oinez");
  label("walkBack", tr("Recorrer la ciudad a pie", "Hiria oinez ezagutu"));
  label("almendra", tr("Freetour · La almendra, 10 paradas", "Freetour · Almendra, 10 geldialdi"));
  $("wAir").querySelector("span").textContent = tr("Mapa 3D", "3D mapa");
  $("modes3d").ariaLabel = tr("Explorar la ciudad", "Hiria ezagutu");
  label("gtExit", tr("Salir del recorrido", "Ibilbidetik irten"), "x");
  label("gtClose", tr("Cerrar", "Itxi"));
  label("gtDismiss", tr("Cerrar", "Itxi"));
  $("gtKicker").title = tr("Ver todas las paradas", "Geldialdi guztiak ikusi");
  label("gtBack", tr("Parada anterior", "Aurreko geldialdia"), "prev");
  label("gtNext", tr("Parada siguiente", "Hurrengo geldialdia"), "next");
  label("gtSeek", tr("Avance del audio", "Audioaren aurrerapena"));
  $("gtScript").textContent = tr("Leer", "Irakurri");
  label("gtScript", tr("Leer la narración", "Kontakizuna irakurri"));
}
function notice(msg, delay = 0) {
  clearTimeout(noticeID);
  $("gtNotice").hidden = !msg;
  $("gtNotice").textContent = msg;
  if (delay) noticeID = setTimeout(() => notice(""), delay);
}
function message(s = "") {
  if (s) fold(false);
  $("gtMessage").hidden = !s;
  $("gtMessage").textContent = s;
}
function toAir() {
  ++request;
  notice("");
  if (onStreet()) {
    engine.endApproach();
    engine.aerial();
  }
}
async function toStreet(stop, lane = null) {
  discovery.close();
  const id = ++request;
  atlas.stop();
  if (atlas.split) atlas.comparison(false);
  notice(tr("Abriendo las calles…", "Kaleak irekitzen…"));
  try {
    engine = await (pending ??= import("./world.mjs"));
    if (request !== id) return;
    engine.enter(stop);
    if (lane?.spot != null) engine.visitPhoto(lane.spot);
    else if (lane !== null) engine.visitLane(lane);
    if (stop && guided()) display();
    if (stop) engine.pauseApproach(paused);
    notice("");
    if (guided()) {
      $("gtFoot").textContent = tr("Mapa 3D", "3D mapa");
      person.hidden = true;
    }
  } catch (e) {
    if (request !== id) return;
    console.error(e);
    wantsStreet = false;
    notice(
      tr(
        "No se pudo abrir la vista a pie. Recarga para reintentar.",
        "Ezin izan da oinezko ikuspegia ireki. Kargatu berriro.",
      ),
      6000,
    );
  }
}
function pathOf(p) {
  return "almendra/" + p.audio.split("/").pop();
}
function start() {
  if (!items || guided()) return;
  discovery.close();
  if (onStreet()) {
    engine.startGuide();
    engine.endApproach();
  }
  atlas.stop();
  if (atlas.split) atlas.comparison(false);
  document.body.classList.add("guided");
  guide.hidden = false;
  $("stage").inert = true;
  fold(true, true);
  wantsStreet = onStreet();
  select(0);
}
function finish() {
  ++rev;
  ++request;
  if (journey) cancelAnimationFrame(journey.raf);
  journey = null;
  phase = "";
  notice("");
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  if ($("gtRead").open) $("gtRead").close();
  if ($("gtList").open) $("gtList").close();
  document.body.classList.remove("guided");
  guide.hidden = true;
  if (onStreet()) {
    engine.endApproach();
    engine.restoreSound();
    $("street").focus({ preventScroll: true });
    return;
  }
  $("stage").inert = false;
  atlas.fit();
  atlas.refresh();
  $("almendra").focus({ preventScroll: true });
}
function focus(x, z, span, angle, quick = false, tilt = 0.656) {
  atlas.frame(
    {
      x,
      z,
      span: span * Math.min(1, (innerWidth / innerHeight) * 1.52),
      angle,
      tilt,
      px: 0.5,
      py: innerHeight < 480 ? 0.34 : 0.438,
    },
    quick,
  );
}
function mark(x, z, end) {
  const [px, py] = atlas.project(x, z);
  person.style.left = px + "px";
  person.style.top = py + "px";
  line.style.display = end ? "" : "none";
  if (end) {
    let [u, v] = atlas.project(end.x, end.z);
    for (let p of line.children) p.setAttribute("d", "M" + px + " " + py + " L" + u + " " + v);
  }
}
// Filas del guía en data/guia.webp por parada del guion, de la aldea a hoy.
const markerRows = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7];
function dressMarker(index) {
  person.style.setProperty("--uniform", (100 * markerRows[index]) / 7 + "%");
}
function atStop() {
  const p = items[step];
  focus(p.x, p.z, p.cam, -0.71);
  person.hidden = onStreet();
  mark(p.x, p.z);
}
function intro() {
  const f = clamp(audio.currentTime / (audio.duration || items[0].duracion_s), 0, 1);
  const n = 14 - Math.min(14, Math.floor(f * 15));
  if (atlas.year !== n) atlas.change(n, false);
  $("gtYear").textContent = atlas.eras[n][0];
  const u = small.matches ? 1 - n / 14 : f * f * (3 - 2 * f);
  focus(
    -8.2 * u,
    -193.3 * u,
    1580 - 1298 * u,
    -0.37 - 0.34 * u,
    !paused && !audio.paused && !small.matches,
    0.78 - 0.124 * u,
  );
}
let flight = 0;
function drift(now) {
  if (step || phase !== "audio" || onStreet() || paused || audio.paused || small.matches) return;
  if (now - flight > 45) {
    intro();
    flight = now;
  }
  introFrame = requestAnimationFrame(drift);
}
let introFrame;
audio.onplaying = () => {
  cancelAnimationFrame(introFrame);
  if (!step) introFrame = requestAnimationFrame(drift);
};
function display() {
  const p = items[step],
    moving = phase === "moving",
    done = phase === "done",
    closing = phase === "closing";
  const status = done
    ? tr("Fin del recorrido", "Ibilbidearen amaiera")
    : closing
      ? tr("Panorámica", "Panoramika")
      : moving
        ? tr("En camino", "Bidean")
        : step
          ? tr("Parada", "Geldialdia") + " " + number(step) + " / 10"
          : tr("Presentación", "Aurkezpena");
  $("gtKicker").textContent =
    "Freetour  ·  " + status + (step ? "  ·  " + p.era : "  ·  12:57") + "  ·  ES";
  $("gtTitle").textContent =
    done || closing ? "Vitoria-Gasteiz" : step ? p.nombre : "La almendra · De Gasteiz a ciudad";
  $("gtYear").textContent = p.era || (onStreet() ? items[1].era : atlas.eras[atlas.year][0]);
  $("gtBack").disabled = !step;
  $("gtNext").disabled = closing || done;
  $("gtFoot").hidden = moving || closing;
  $("gtFoot").textContent = onStreet() ? tr("Mapa 3D", "3D mapa") : tr("A pie", "Oinez");
  $("gtScript").disabled = moving || closing;
  seek.disabled = phase !== "audio" || loading;
  for (const [j, b] of [...$("gtStops").children].entries()) {
    b.setAttribute("aria-current", j === step ? "step" : "false");
    b.classList.toggle("passed", j < step || done);
  }
  if (!moving) {
    dressMarker(step);
    person.classList.remove("leftward");
  }
  person.classList.toggle("moving", moving && !paused);
  label(
    "gtPlay",
    done
      ? tr("Repetir recorrido", "Errepikatu")
      : paused
        ? tr("Reanudar", "Jarraitu")
        : tr("Pausa", "Eten"),
    done || paused ? "play" : "pause",
  );
  label(
    "gtNext",
    step === 10
      ? onStreet()
        ? tr("Terminar el recorrido", "Ibilbidea amaitu")
        : tr("Ver panorámica final", "Azken panoramika ikusi")
      : tr("Parada siguiente", "Hurrengo geldialdia"),
  );
  label("miniPlay", $("gtPlay").title, done || paused ? "play" : "pause");
  label("miniMode", onStreet() ? tr("Mapa 3D", "3D mapa") : tr("A pie", "Oinez"));
  $("miniMode").innerHTML = onStreet() ? icon("layers") : $("walkBack").querySelector("svg").outerHTML;
  $("miniMode").hidden = $("gtFoot").hidden;
  label("miniNext", moving ? tr("Llegar ahora", "Iritsi orain") : $("gtNext").title, "next");
  $("miniNext").disabled = $("gtNext").disabled;
  $("miniLabel").textContent = step
    ? status +
      (onStreet() && (step === 8 || step === 9) ? tr(" · Recreación", " · Berreraikuntza") : "")
    : "Freetour · " + status;
  $("miniTitle").textContent = $("gtTitle").textContent;
  if (onStreet() && (step === 8 || step === 9))
    $("gtKicker").textContent += " · " + tr("Recreación", "Berreraikuntza");
}
function progress(t, d) {
  if (!(d > 0)) d = 1;
  $("miniPlay").style.setProperty("--listened", Math.min(100, (t / d) * 100) + "%");
  seek.max = d;
  seek.value = t;
  seek.style.setProperty("--progress", Math.round((100 * t) / d) + "%");
  $("gtTime").textContent = stamp(t) + " / " + stamp(d);
}
function problem() {
  if (!guided() || phase !== "audio") return;
  paused = true;
  loading = false;
  phase = "error";
  $("gtTime").textContent = "—";
  display();
  message(
    tr(
      "No se ha podido cargar el audio. Pulsa ▶ para reintentar o abre el texto.",
      "Ezin izan da audioa kargatu. Sakatu ▶ berriro edo ireki testua.",
    ),
  );
}
function play() {
  const id = rev;
  audio.play().catch((e) => {
    if (id !== rev || paused || e.name === "AbortError") return;
    if (e.name === "NotAllowedError") {
      paused = true;
      display();
      message(tr("Pulsa ▶ para escuchar la narración.", "Sakatu ▶ kontakizuna entzuteko."));
    } else problem();
  });
}
async function select(i, retry = false) {
  const id = ++rev;
  if ($("gtRead").open) $("gtRead").close();
  if (journey) cancelAnimationFrame(journey.raf);
  ++request;
  notice("");
  journey = null;
  message();
  audio.pause();
  const lastStep = step;
  step = i;
  phase = "audio";
  paused = false;
  loading = true;
  audio.removeAttribute("src");
  audio.load();
  const p = items[i];
  person.hidden = !i;
  line.style.display = "none";
  $("stage").inert = true;
  if (onStreet()) {
    person.hidden = true;
    if (!retry && (i !== 1 || lastStep !== 0)) engine.arrive(i ? p : items[1]);
  } else {
    atlas.change(i ? p.era_idx : 14, false);
    if (i) atStop();
    else focus(0, 0, 1580, -0.37, false, 0.78);
  }
  display();
  progress(0, 0);
  $("gtTime").textContent = tr("Cargando…", "Kargatzen…");
  try {
    const url = await voiceURL(pathOf(p), retry);
    if (id !== rev || phase !== "audio") return;
    audio.src = url;
    audio.load();
    if (!paused) play();
    if (i < 10) voiceURL(pathOf(items[i + 1])).catch(() => {});
  } catch {
    if (id === rev) problem();
  }
}
function animate(now) {
  const j = journey;
  if (!j || paused) return;
  if (j.last) j.time += now - j.last;
  j.last = now;
  const f = Math.min(1, j.time / j.duration),
    u = f * f * f * (10 + f * (-15 + 6 * f));
  const lerp = (k) => j.a[k] + (j.b[k] - j.a[k]) * u;
  const x = lerp("x"),
    z = lerp("z");
  const arc = Math.sin(Math.PI * u),
    span = lerp("cam") + arc * Math.min(540, Math.hypot(j.a.x - j.b.x, j.a.z - j.b.z) * 0.81);
  if (!j.final && !j.changed && f >= 0.5) {
    j.changed = true;
    const canvas = $("map"),
      old = $("fade");
    if (!small.matches) {
      old.width = canvas.width;
      old.height = canvas.height;
      old.getContext("2d").drawImage(canvas, 0, 0);
      old.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 480, easing: "ease-out" });
    }
    atlas.change(j.b.era_idx, false, true);
    $("gtYear").textContent = j.b.era;
    dressMarker(step);
  }
  focus(
    x,
    z,
    span,
    -0.71 + (j.final ? 0.29 * u : 0.135 * arc),
    f < 1,
    0.656 + (j.final ? 0.26 * u : 0.132 * arc),
  );
  if (!j.final) mark(x, z, j.b);
  progress(Math.min(j.time, j.duration) / 1000, j.duration / 1000);
  if (f < 1) {
    j.raf = requestAnimationFrame(animate);
    return;
  }
  if (!j.final) {
    select(step);
    return;
  }
  journey = null;
  phase = "done";
  display();
  message(
    tr(
      "Has llegado al final. Puedes volver a caminar por la Virgen Blanca.",
      "Amaierara iritsi zara. Andre Maria Zuriaren plazan pasea dezakezu.",
    ),
  );
}
// En el atlas, un salto manual también recorre el trayecto. Un segundo toque
// durante el vuelo permite llegar de inmediato sin encadenar animaciones.
function goTo(i) {
  if (
    onStreet() ||
    !step ||
    !i ||
    phase === "moving" ||
    phase === "closing" ||
    phase === "done" ||
    i === step
  )
    return select(i);
  advance(i);
}
function advance(target = step + 1) {
  if (onStreet()) {
    if (step === 10) {
      ++rev;
      audio.pause();
      engine.endApproach();
      phase = "done";
      paused = false;
      display();
      message(
        tr(
          "Fin del recorrido. Cierra la visita para seguir a pie en la Virgen Blanca.",
          "Ibilbidearen amaiera. Itxi bisita Andre Maria Zuriaren plazan jarraitzeko.",
        ),
      );
      return;
    }
    select(step + 1);
    return;
  }
  if (!step || phase === "moving") {
    select(step || 1);
    return;
  }
  ++rev;
  audio.pause();
  ++request;
  notice("");
  $("stage").inert = true;
  if ($("gtRead").open) $("gtRead").close();
  const a = items[step],
    final = target > 10,
    b = final ? { x: 0, z: 0, cam: atlas.eras[14][6] } : items[target];
  if (!final) step = target;
  const duration = final ? 4500 : clamp(1850 + Math.hypot(a.x - b.x, a.z - b.z) * 8, 2500, 7100);
  phase = final ? "closing" : "moving";
  paused = false;
  if (!final)
    person.classList.toggle("leftward", atlas.project(b.x, b.z)[0] < atlas.project(a.x, a.z)[0]);
  person.hidden = final;
  line.style.display = final ? "none" : "";
  message();
  journey = { a, b, time: 0, duration: small.matches ? 1 : duration, final };
  display();
  $("gtYear").textContent = a.era;
  animate(performance.now());
}
function toggle() {
  if (phase === "done") {
    select(0);
    return;
  }
  if (phase === "error") {
    select(step, true);
    return;
  }
  paused = !paused;
  if (onStreet()) engine.pauseApproach(paused);
  message();
  if (journey) {
    cancelAnimationFrame(journey.raf);
    if (!paused) {
      journey.last = 0;
      animate(performance.now());
    }
  } else if (paused) audio.pause();
  else if (!loading || audio.readyState) play();
  display();
}
audio.onloadedmetadata = () => {
  if (phase !== "audio") return;
  loading = false;
  seek.disabled = false;
  progress(audio.currentTime, audio.duration);
  if (!paused && audio.paused) play();
};
audio.ontimeupdate = () => {
  if (phase !== "audio" || loading) return;
  progress(audio.currentTime, audio.duration);
  if (!step && !onStreet()) intro();
};
audio.onerror = () => {
  if (audio.error && audio.hasAttribute("src")) problem();
};
audio.onended = () => {
  if (phase === "audio" && !paused && audio.ended) advance();
};
seek.oninput = () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = +seek.value;
};
$("gtKicker").onclick = () => {
  if (!paused && phase !== "done") toggle();
  $("gtList").showModal();
};
$("gtDismiss").onclick = () => $("gtList").close();
$("gtPlay").onclick = toggle;
$("gtBack").onclick = () => goTo(Math.max(0, step - 1));
$("gtNext").onclick = () =>
  phase === "moving" ? select(step) : step === 10 ? advance() : goTo(step + 1);
$("gtExit").onclick = finish;
// Las fechas de las fotografías son independientes de la época de la escena.
const archiveStops = {
  3: "correria-14",
  5: "santa-maria",
  6: "portalon-1955",
  7: "plaza-nueva",
  8: "dato-1911",
  10: "virgen-blanca",
};
async function showArchive(el, index) {
  el.querySelector("figure")?.remove();
  if (!archiveStops[index]) return;
  try {
    const { assets } = await import("./src/assets.mjs");
    if (index !== step || !el.open) return;
    const photo = assets.refs.find((x) => x.id === archiveStops[index]);
    if (!photo) return;
    const fig = document.createElement("figure"),
      img = new Image(),
      caption = document.createElement("figcaption"),
      heading = document.createElement("strong"),
      lang = atlas.lang === "eu" ? "eu" : "es";
    heading.textContent = photo.title[lang] + " · " + photo.date[lang];
    img.alt = photo.caption[lang];
    img.onload = () => {
      if (index === step && el.open && !el.querySelector("figure")) el.querySelector("p").before(fig);
    };
    img.src = photo.src;
    caption.append(
      heading,
      [tr("Vista histórica relacionada", "Lotutako ikuspegi historikoa"), photo.author, photo.ref]
        .filter(Boolean)
        .join(" · "),
    );
    fig.append(img, caption);
  } catch {
    /* La transcripción también funciona sin conexión al archivo. */
  }
}
$("gtScript").onclick = () => {
  const el = $("gtRead"),
    p = items[step];
  el.querySelector("h2").textContent = p.nombre;
  el.querySelector("p").textContent = p.guion;
  showArchive(el, step);
  el.showModal();
  el.scrollTop = 0;
};
$("gtClose").onclick = () => $("gtRead").close();
$("gtFoot").onclick = async () => {
  if (phase === "done") {
    if (onStreet()) {
      finish();
      toAir();
      return;
    }
    finish();
    await toStreet(items[step]);
    return;
  }
  wantsStreet = !onStreet();
  if (wantsStreet) await toStreet(items[step || 1]);
  else {
    toAir();
    $("stage").inert = true;
    if (step) atStop();
    else {
      intro();
      cancelAnimationFrame(introFrame);
      introFrame = requestAnimationFrame(drift);
    }
  }
  if (guided()) display();
};
const discovery = installDiscovery(atlas, (i) => toStreet(null, i));
$("walkBack").onclick = () => discovery.walk();
$("almendra").onclick = start;
window.addEventListener("gt-start", start);
window.addEventListener("gt-lang", translate);
window.addEventListener("resize", () => {
  if (guided() && !onStreet() && phase === "audio") step ? atStop() : intro();
});
window.addEventListener("keydown", (e) => {
  if (!guided() || $("gtRead").open || $("gtList").open) return;
  if (e.key === "Escape") {
    finish();
    e.preventDefault();
  } else if (e.code === "Space" && !e.repeat && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    toggle();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && guided() && !paused && phase !== "done") toggle();
});
window.addEventListener("pagehide", () => {
  if (guided()) finish();
});
translate();
if (await atlas.ready) {
  discovery.restore();
  $("tools").insertBefore($("modes3d"), $("badge"));
  $("modes3d").hidden = false;
  $("almendra").disabled = true;
  try {
    route = await (await fetch(new URL("data/almendra.json", import.meta.url))).json();
    items = [route.presentacion, ...route.paradas];
    $("almendra").disabled = false;
    items.forEach((p, i) => {
      const b = document.createElement("button");
      b.title = b.ariaLabel = (i ? number(i) + " · " + p.era + " · " : "") + p.nombre;
      b.onclick = () => goTo(i);
      $("gtStops").append(b);
      const choice = document.createElement("button");
      choice.textContent = b.title;
      choice.onclick = () => {
        $("gtList").close();
        goTo(i);
      };
      $("gtRoute").append(choice);
    });
  } catch {
    $("almendra").disabled = true;
    notice(tr("Ruta no disponible", "Ibilbidea ez dago erabilgarri"), 4500);
  }
}

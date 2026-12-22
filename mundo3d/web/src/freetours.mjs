import { voiceURL } from "./voice.mjs";
import { points, heading, length, sample, validate } from "./route.mjs";
const $ = (id) => document.getElementById(id);
const stamp = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t) % 60).padStart(2, "0");
const label = (s) => String(s).replace(/[&<>"']/g, (v) => "&#" + v.charCodeAt(0) + ";");
export function createTour(tours, world) {
  validate(tours);
  const voice = new Audio(),
    speed = 1.41;
  let tour = null,
    index = 0,
    phase = "idle",
    path = [],
    metres = 0,
    total = 0,
    paused = false,
    revision = 0,
    mutedTime = 0,
    reason = "";
  const stop = () => tour.stops[index];
  const pathFor = (s) => "freetours/" + tour.id + "/" + s.clip + ".mp3";
  const listen = () => phase === "listen";
  function menu() {
    if (tour) setPause(true);
    world.modal(
      "Vitoria-Gasteiz · Visitas a pie",
      "Freetours",
      '<button id="wholeTour" class="chip strong">La almendra · 10 paradas con narración →</button><button id="defenceTour" class="chip strong">La ciudad que se defendía · 7 paradas con narración →</button><div class="ftGrid">' +
        tours
          .map(
            (t, i) =>
              '<button data-trip="' +
              i +
              '"><img alt="" src="' +
              label(t.cover) +
              '"><div><small>' +
              label(t.year) +
              " &nbsp;·&nbsp; " +
              t.stops.length +
              " paradas</small><h3>" +
              label(t.title) +
              "</h3><p>" +
              label(t.description) +
              "</p><strong>Iniciar paseo &nbsp; →</strong></div></button>",
          )
          .join("") +
        "</div>" +
        '<p class="foot">Tu personaje camina hasta cada parada y se detiene para escuchar. Las pistas marcadas como muestra son extractos de tu serie. Puedes mirar alrededor, pausar con P o retomar el control con las teclas de movimiento.</p>',
    );
    $("defenceTour").onclick = () =>
      window.dispatchEvent(new CustomEvent("gt-start", { detail: "defensa" }));
    $("wholeTour").onclick = () => window.dispatchEvent(new Event("gt-start"));
    document
      .querySelectorAll("[data-trip]")
      .forEach((b) => (b.onclick = () => begin(tours[Number(b.dataset.trip)])));
  }
  function compactPanel(value) {
    $("ft").classList.toggle("folded", value);
    $("ftFold").setAttribute("aria-expanded", String(!value));
    $("ftFold").ariaLabel = value ? "Ampliar el reproductor" : "Minimizar el reproductor";
    $("ftFold").textContent = value ? "⌃" : "⌄";
  }
  $("ftFold").onclick = () => compactPanel(!$("ft").classList.contains("folded"));
  function draw() {
    if (!tour) return;
    const s = stop();
    $("ft").dataset.phase = phase;
    if (reason || phase === "silent") compactPanel(false);
    $("ftMeta").textContent =
      tour.year +
      "  /  " +
      (index + 1) +
      " de " +
      tour.stops.length +
      "  ·  " +
      (paused
        ? "En pausa"
        : phase === "walk"
          ? "En camino"
          : phase === "silent"
            ? "Lectura"
            : s.clip.endsWith("-muestra")
              ? "Audio de muestra"
              : "Audioguía");
    $("ftTitle").textContent = s.title;
    $("ftCaption").textContent = reason || tour.title;
    $("ftPlay").textContent = paused ? "▶" : "Ⅱ";
    $("ftPlay").ariaLabel = paused ? "Reanudar" : "Pausar";
    $("ftBack").disabled = index === 0 && phase === "walk";
    $("ftNext").ariaLabel =
      phase === "walk"
        ? "Ir a la parada"
        : index === tour.stops.length - 1
          ? "Terminar"
          : "Siguiente parada";
    progress();
  }
  function progress() {
    if (!tour) return;
    let d = phase === "walk" ? total : phase === "silent" ? 12 : voice.duration;
    let n = phase === "walk" ? metres : phase === "silent" ? mutedTime : voice.currentTime;
    if (listen()) {
      const skip = stop().cueIn || 0;
      n = Math.max(0, n - skip);
      d -= skip;
    }
    $("ftBar").value = d ? n / d : 0;
    $("ftTime").textContent =
      phase === "walk"
        ? Math.ceil(Math.max(0, d - n)) + " m"
        : Number.isFinite(d)
          ? stamp(Math.max(0, d - n))
          : "…";
  }
  function silence() {
    revision++;
    voice.pause();
    voice.removeAttribute("src");
    voice.load();
    world.duck(false);
  }
  function exit(done = false) {
    if (!tour) return;
    const old = tour;
    tour = null;
    phase = "idle";
    paused = false;
    silence();
    $("ft").hidden = true;
    $("walk").classList.remove("touring");
    world.end(done ? old : null);
  }
  function begin(t) {
    exit();
    if (window.gtAudio?.id) window.gtAudio.close();
    world.start(t, heading(t.start, points(t, 0)[1]));
    tour = t;
    $("walk").classList.add("touring");
    compactPanel(true);
    $("ft").hidden = false;
    leg(0);
  }
  function leg(i, skip = false) {
    if (i >= tour.stops.length) {
      exit(true);
      return;
    }
    silence();
    index = Math.max(0, i);
    phase = "walk";
    paused = false;
    reason = "";
    path = points(tour, index);
    total = length(path);
    metres = 0;
    if (skip) {
      metres = total;
      world.jump(stop());
      arrive();
    } else draw();
  }
  function play() {
    const rev = revision;
    if (!voice.getAttribute("src")) return;
    voice.play().catch((e) => {
      if (rev !== revision || !listen() || paused || e.name === "AbortError") return;
      if (e.name === "NotAllowedError") {
        reason = "Pulsa ▶ para escuchar la narración.";
        setPause(true);
      } else fallback();
    });
  }
  function fallback() {
    if (!tour || !listen()) return;
    phase = "silent";
    silence();
    mutedTime = 0;
    reason = "Sin audio · " + tour.title;
    draw();
  }
  async function arrive() {
    phase = "listen";
    reason = "";
    const rev = ++revision;
    draw();
    try {
      const url = await voiceURL(pathFor(stop()));
      if (!tour || rev !== revision || !listen()) return;
      voice.src = url;
    } catch {
      if (rev === revision) fallback();
      return;
    }
    voice.currentTime = stop().cueIn || 0;
    draw();
    if (!paused) play();
  }
  function setPause(value) {
    if (!tour) return;
    paused = value;
    if (listen()) {
      if (paused) voice.pause();
      else {
        reason = "";
        play();
      }
    }
    draw();
  }
  function tick(dt) {
    if (!tour) return 0;
    if (paused) return world.idle(dt);
    if (phase === "walk") {
      const prev = metres;
      metres = Math.min(total, metres + dt * speed);
      const pos = sample(path, metres),
        target = sample(path, metres + 0.84);
      const angle = heading(sample(path, Math.max(0, metres - 0.05)), target);
      const d = world.move(pos, dt, angle, -0.105, true);
      if (d < 0) {
        metres = prev;
        reason = "Paso cerrado. Pulsa › para ir a la parada.";
        setPause(true);
        return 0;
      }
      if (metres >= total) arrive();
      progress();
      return d;
    }
    let s = stop();
    const d = world.move(s.point, dt, heading(s.point, s.look), s.pitch, false);
    if (phase === "silent") {
      mutedTime += dt;
      progress();
      if (mutedTime >= 12) leg(index + 1);
    }
    return d;
  }
  function paint(ctx, scale) {
    if (!tour) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...tour.start);
    tour.stops.forEach((s, i) =>
      points(tour, i)
        .slice(1)
        .forEach((p) => ctx.lineTo(...p)),
    );
    ctx.strokeStyle = "#ffbe68";
    ctx.lineWidth = 3 / scale;
    ctx.stroke();
    tour.stops.forEach((s, i) => {
      ctx.fillStyle = i === index ? "#ff8b37" : "#ffedc4";
      ctx.strokeStyle = "#3d2920";
      ctx.lineWidth = 1.4 / scale;
      ctx.beginPath();
      ctx.arc(...s.point, (i === index ? 6 : 4) / scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }
  voice.onended = () => {
    if (tour && listen() && voice.ended && !paused) leg(index + 1);
  };
  voice.onerror = () => {
    if (voice.error) fallback();
  };
  voice.ontimeupdate = progress;
  voice.onplay = () => world.duck(true);
  voice.onpause = () => world.duck(false);
  $("ftMenu").onclick = $("ftList").onclick = menu;
  $("ftPlay").onclick = () => setPause(!paused);
  $("ftNext").onclick = () => leg(phase === "walk" ? index : index + 1, phase === "walk");
  $("ftBack").onclick = () => leg(Math.max(0, index - 1), true);
  $("ftExit").onclick = () => exit();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPause(true);
  });
  return {
    menu,
    tick,
    exit,
    paint,
    toggle: () => setPause(!paused),
    pause: () => setPause(true),
    get active() {
      return !!tour;
    },
    get walking() {
      return !paused && phase === "walk";
    },
    get speaking() {
      return !!tour && !voice.paused;
    },
  };
}

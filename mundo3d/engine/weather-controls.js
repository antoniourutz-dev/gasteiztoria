let studio = null,
  airFilter,
  airVolume,
  prevBeat = -10,
  prevMin = -1;
const climateNames = ["Sol", "Nubes", "Lluvia", "Nieve", "Niebla"];
const cloudShape = "M6 16a4 4 0 0 1-1-8 6 6 0 0 1 11.6-.6A4.4 4.4 0 1 1 18 16Z";
const climateIcons = [
  "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 7a5 5 0 1 0 .01 0Z",
  cloudShape,
  cloudShape + "M8 18l-1 3m6-3-1 3m6-3-1 3",
  "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 0-1 4 4 1M3 14l4 1-1 4m12 0-1-4 4-1",
  "M3 10h14m-9 4h13M3 18h14M5 6h16M2 14h2",
  "M20 15a9 9 0 0 1-11-12A9.5 9.5 0 1 0 20 15Z",
].map(glyph);
const fmtTime = (h) =>
  [floor(h), floor(h * 60 + 0.00001) % 60].map((s) => String(s).padStart(2, "0")).join(":");
const meteo = $("atmo");
function weatherUI(force = false) {
  const m = floor(env.hour * 60);
  if (m === prevMin && !force) return;
  prevMin = m;
  let txt = fmtTime(env.hour);
  $("sunDial").value = m;
  $("clockNow").textContent = txt;
  $("weatherOpen").innerHTML =
    climateIcons[!env.weather && (m < 415 || m > 1212) ? 5 : env.weather] +
    txt +
    "<span>" +
    climateNames[env.weather] +
    "</span>" +
    glyph("m7 10 5 5 5-5");
  $("weatherOpen").ariaLabel = "Luz y clima · " + txt + " · " + climateNames[env.weather];
  $("weatherAuto").textContent = env.auto ? "Pausar el día" : "Ver pasar el día";
  $("weatherAuto").setAttribute("aria-pressed", String(env.auto));
  document
    .querySelectorAll("[data-climate]")
    .forEach((b, j) => b.setAttribute("aria-pressed", String(j === env.weather)));
  $("strVal").disabled = env.weather === 0;
  $("strengthRow").style.opacity = env.weather === 0 ? 0.37 : 1;
  if (force && airFilter) {
    airFilter.frequency.setTargetAtTime(
      env.weather == 2 ? 2850 : env.weather == 3 ? 248 : 415,
      audio.currentTime,
      0.27,
    );
    airVolume.gain.setTargetAtTime(
      env.weather == 2 ? 0.048 + env.strength * 0.17 : env.weather == 3 ? 0.069 : 0.082,
      audio.currentTime,
      0.26,
    );
  }
}
function weatherShow(open) {
  meteo.hidden = !open;
  $("weatherOpen").setAttribute("aria-expanded", String(open));
  if (open) {
    hint.hidden = true;
    $("wNote").hidden = true;
    reset();
  }
}
function lifeUI(n) {
  $("localLife").innerHTML = walker + "<span>" + daily[n] + "</span>";
  $("localLife").title = $("localLife").ariaLabel = "Visitar a " + stories[n][0] + " · " + daily[n];
}
function meetLife() {
  if (inside) leaveHall();
  let [x, z] = centerPeople;
  weatherShow(false);
  locate(meetCam(epoch), epoch, "", [x, z]);
  note(
    stories[epoch][0] + " · " + daily[epoch] + "   /   Pulsa sobre el personaje para leer su relato.",
    4700,
  );
}
function worldSound(t) {
  if (inside) return;
  if (!audio || !sound || still || !centerPeople || dusk > 0.78) return;
  let near = 1 - fraction(hypot(cam.x - centerPeople[0], cam.z - centerPeople[1]) / 15);
  let strike = floor((t * 3.54 + 0.71) / ring);
  if (near > 0.02 && strike !== prevBeat) {
    let j = audio.currentTime;
    prevBeat = strike;
    if ([2, 4, 5].includes(epoch)) {
      toneAt(epoch === 2 ? 431 : 1240, j, 0.38, 0.086 * near, 0.83, "triangle");
      toneAt(1879, j, 0.71, 0.027 * near, 1.001);
      toneAt(240, j, 0.179, 0.059 * near, 0.51);
    } else if (epoch === 0 || epoch === 6 || epoch === 11) {
      for (let q of [0, 0.28]) toneAt(210 + q * 234, j + q, 0.129, 0.054 * near, 0.35, "triangle");
    } else if (epoch === 13)
      for (let k = 0; k < 8; k++) toneAt(858, j + k * 0.053, 0.052, 0.014 * near, 0.69, "triangle");
  }
}
$("skyList").innerHTML = climateNames
  .map((name, i) => '<button data-climate="' + i + '">' + climateIcons[i] + name + "</button>")
  .join("");
function setHour(m) {
  env.hour = m / 60;
  env.auto = false;
  weatherUI(true);
  need = true;
}
$("sunDial").oninput = (e) => setHour(+e.target.value);
$("strVal").oninput = (e) => {
  env.strength = +e.target.value / 100;
  weatherUI(true);
  need = true;
};
document.querySelectorAll("[data-hour]").forEach((b) => (b.onclick = () => setHour(+b.dataset.hour)));
document.querySelectorAll("[data-climate]").forEach(
  (b, j) =>
    (b.onclick = () => {
      env.weather = j;
      weatherUI(true);
      need = true;
    }),
);
click("weatherOpen", () => weatherShow(meteo.hidden));
click("atmoClose", () => weatherShow(false));
click("weatherAuto", () => {
  env.auto = !env.auto;
  if (env.auto) still = false;
  weatherUI(true);
  need = true;
});
click("localLife", meetLife);
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!meteo.hidden && !meteo.contains(e.target) && !$("weatherOpen").contains(e.target))
      weatherShow(false);
  },
  true,
);
weatherUI(true);

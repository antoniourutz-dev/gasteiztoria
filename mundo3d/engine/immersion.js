// Presencia: al caminar se apartan los mandos, cada época se presenta al llegar
// y el ambiente suena desde el primer gesto, salvo que el visitante lo haya silenciado.
const say = (es, eu) => (window.GT.lang === "eu" ? eu : es);
let hudAt = 0,
  strideAt = 0,
  calm = false,
  announced = -1,
  soundWanted = true;
try {
  soundWanted = localStorage.getItem("gt-sound-v1") !== "0";
} catch {}
const calmTag = document.createElement("div");
calmTag.id = "calmTag";
calmTag.ariaHidden = "true";
const arrivalCard = document.createElement("div");
arrivalCard.id = "wArrival";
arrivalCard.ariaHidden = "true";
arrivalCard.innerHTML = "<b></b><span></span>";
walk.append(calmTag, arrivalCard);
function reveal() {
  hudAt = performance.now();
  if (!calm) return;
  calm = false;
  walk.classList.remove("calm");
}
function occupied() {
  return (
    compact ||
    guidedWalk() ||
    freeTour.active ||
    !!story ||
    route >= 0 ||
    pause >= 0 ||
    !meteo.hidden ||
    wd.open ||
    !!walk.querySelector(".bar :focus-visible,.dock :focus-visible,#skyBar :focus-visible,#townRail :focus-visible")
  );
}
function presence(t, moving) {
  walk.classList.toggle("fine", !inside && gpuReady());
  if (epoch !== announced && !walk.hidden && $("wBoot").hidden) {
    announced = epoch;
    if (!guidedWalk() && !freeTour.active && route < 0) welcome();
  }
  if (!moving) strideAt = 0;
  else if (!strideAt) strideAt = t;
  const quiet = strideAt && t - strideAt > 700 && t - hudAt > (coarse ? 1500 : 1900);
  if (occupied()) return reveal();
  if (quiet && !calm) {
    calm = true;
    hint.hidden = true;
    walk.classList.add("calm");
  }
  if (calm) {
    const tag = dates[epoch] + " · " + $("wPlace").textContent;
    if (calmTag.textContent !== tag) calmTag.textContent = tag;
  }
}
function welcome() {
  arrivalCard.firstChild.textContent = dates[epoch];
  arrivalCard.lastChild.textContent = epoch === 10 ? "La ciudad del mercado" : eras[cutYear(epoch)][1];
  arrivalCard.classList.remove("on");
  void arrivalCard.offsetWidth;
  arrivalCard.classList.add("on");
}
arrivalCard.onanimationend = () => arrivalCard.classList.remove("on");
walk.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse" && !drag && !document.pointerLockElement && abs(e.movementX) + abs(e.movementY) > 1)
    reveal();
});
walk.addEventListener("focusin", (e) => e.target !== cvs && e.target.matches(":focus-visible") && reveal());
walk.addEventListener("click", (e) => e.target !== cvs && reveal());
// Los navegadores solo dejan sonar después de un gesto: se espera al primero.
function wakeSound() {
  if (walk.hidden || guidedWalk() || !ready) return;
  if (soundWanted && !sound) soundToggle(false);
  else if (sound && audio?.state === "suspended") audio.resume();
}
for (const gesture of ["pointerup", "keydown"]) walk.addEventListener(gesture, wakeSound);
// Resolución que la tarjeta gráfica sostiene: baja si se pierden imágenes y sube con prudencia.
const flow = { scale: 1, mean: 16, wait: 0, top: 1 };
function keepPace(t, ms) {
  if (lightQuery.has("calidad") || ms > 400) return flow.scale;
  flow.mean += (ms - flow.mean) * 0.06;
  if (t < flow.wait) return flow.scale;
  if (flow.mean > 25 && flow.scale > 0.46) {
    flow.top = flow.scale;
    flow.scale = max(0.45, flow.scale * (flow.mean > 40 ? 0.72 : 0.86));
    flow.wait = t + 1600;
    flow.mean = 18;
  } else if (flow.mean < 18.5 && flow.scale < flow.top * 0.97) {
    flow.scale = min(flow.top, flow.scale * 1.09);
    flow.wait = t + 5000;
  }
  return flow.scale;
}

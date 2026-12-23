const trIcon = glyph("M3 19V5l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 3v14m6-12v14");
const ear = glyph(
  "M3 14v-3a9 9 0 0 1 18 0v3M3 13q0-2 2-2h1q2 0 2 2v5q0 2-2 2H5q-2 0-2-2ZM16 13q0-2 2-2h1q2 0 2 2v5q0 2-2 2h-1q-2 0-2-2Z",
);
const small = (x) => String(x).padStart(2, "0"),
  stamp = (t) => floor(t / 60) + ":" + small(floor(t % 60)),
  escapeText = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
// Both the atlas and the reading room use the site's persistent Audio.
// Only the scene controls belong to the walk. Release them on departure.
const podcast = window.gtAudio;
const audioEl = podcast.audio;
let sceneEvents;
let story = null,
  escorted = false,
  nodeAt = -1,
  lastSection = -1,
  evalStep = -1,
  turningPage = false,
  guidedView = null,
  rateNow = 1,
  queueMore = false,
  bookQueue = [];
function saved() {
  try {
    const last = JSON.parse(localStorage.getItem("gasteiz.relato.1") || "null");
    return books.some(b => b.id === last?.id && b.available) && Number.isFinite(last.t) ? last : null;
  } catch {
    return null;
  }
}
function ambient() {
  if (audio && mixBus)
    mixBus.gain.setTargetAtTime(
      sound ? (audioEl.paused && !freeTour.speaking ? 1 : 0.21) : 0,
      audio.currentTime,
      0.14,
    );
}
function wander() {
  if (turningPage || !escorted) return;
  if (rideType) speedNow = 0;
  escorted = false;
  refreshPlayer();
  nodeAt = -1;
}
function refreshPlayer() {
  if (!story) return;
  let t = audioEl.currentTime;
  $("lpPlay").innerHTML = icon(audioEl.paused ? "play" : "pause");
  $("lpPlay").ariaLabel = $("lpPlay").title = audioEl.paused ? "Reanudar relato" : "Pausar relato";
  $("lpMode").textContent = escorted ? "Guiada" : "Libre";
  $("lpMode").title = escorted ? "Seguir por mi cuenta" : "Volver a la visita guiada";
  $("lpMode").setAttribute("aria-pressed", escorted);
  rateNow = audioEl.playbackRate;
  $("lpSpeed").textContent = rateNow.toLocaleString("es") + "×";
  $("lpTime").max = audioEl.duration || story.duration;
  $("lpTime").value = t;
  $("lpNow").textContent = stamp(t);
  $("lpEnd").textContent = stamp(audioEl.duration || story.duration);
  let i = max(
    0,
    story.cues.findLastIndex((p) => p <= t + 0.01),
  );
  $("lpTitle").textContent = podcast.episodeTitle(story.id,window.GT.lang);
  $("lpHint").textContent = small(story.id) + "   /   " + "Tramo " + (i + 1) + " de " + story.cues.length;
  lastSection = i;
}
function resumeAudio() {
  if (!story) return;
  if (audioEl.paused && !podcast.busy) podcast.toggle(story.id);
}
function playPause() {
  if (!story) return;
  if (!audioEl.paused) audioEl.pause();
  else resumeAudio();
}
function endListen(keepAudio = false) {
  if (!story) return;
  sceneEvents?.abort();
  podcast.scene(false);
  if (escorted && rideType) {
    speedNow = 0;
    player.pace = 0;
  }
  if (!keepAudio) podcast.close();
  story = null;
  escorted = false;
  nodeAt = -1;
  lastSection = -1;
  $("listen").hidden = true;
  reset();
  ambient();
  need = true;
}
async function playBook(id, t = 0, guide = true, selection = books) {
  if (!books[id - 1]?.available) return;
  bookQueue = selection;
  if (wd.open) wd.close();
  releaseMouse();
  stopTour();
  reset();
  hint.hidden = true;
  if (story) endListen(true);
  story = books[id - 1];
  connectScene();
  podcast.scene(true);
  if (!escorted || guidedView == null) guidedView = inside ? home.mode : player.mode;
  nodeAt = -1;
  escorted = guide;
  $("listen").hidden = false;
  await podcast.toggle(id, max(0, min(story.duration - 0.1, t)));
  if (!story || id !== story.id) return;
  if (audioEl.paused && !podcast.busy) {
    endListen(true);
    return;
  }
  refreshPlayer();
  cvs.focus({ preventScroll: true });
  need = true;
}
function listenHere() {
  if (story) playPause();
  else {
    let q = saved();
    playBook(q?.id || recommend(), q?.t || 0);
  }
}
function seekTime(t) {
  if (!story) return;
  audioEl.currentTime = clamp(t, 0, audioEl.duration || story.duration);
  refreshPlayer();
  nodeAt = -1;
}
function connectScene() {
  sceneEvents = new AbortController();
  const on = (name, fn) => audioEl.addEventListener(name, fn, {signal:sceneEvents.signal});
  on("loadedmetadata", refreshPlayer);
  on("timeupdate", refreshPlayer);
  on("pause", () => { ambient(); refreshPlayer(); });
  on("play", () => { ambient(); refreshPlayer(); });
  on("error", () => { if (story) endListen(true); });
  on("ended", () => {
    const next = queueMore && story && bookQueue.find(b => b.id > story.id && b.available);
    if (next) playBook(next.id, 0, escorted, bookQueue);
    else endListen(true);
  });
}
window.addEventListener("pagehide", () => endListen(true));
click("lpPlay", playPause);
click("lpPrev", () => seekTime(audioEl.currentTime - 15));
click("lpNext", () => seekTime(audioEl.currentTime + 15));
click("lpMode", () => {
  escorted = !escorted;
  nodeAt = -1;
  refreshPlayer();
  if (escorted && audioEl.paused) resumeAudio();
  else if (!escorted) note("Explora libremente mientras suena el relato.");
  cvs.focus();
});
click("lpSpeed", () => {
  let v = [1, 1.15, 1.25, 1.5, 0.85];
  audioEl.playbackRate = rateNow = v[(v.indexOf(rateNow) + 1) % v.length];
  refreshPlayer();
});
click("lpClose", () => endListen());
click("chapters", bookMenu);
$("lpTime").oninput = (e) => seekTime(+e.target.value);

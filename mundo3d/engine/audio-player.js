const trIcon = glyph("M3 19V5l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 3v14m6-12v14");
const ear = glyph(
  "M3 14v-3a9 9 0 0 1 18 0v3M3 13q0-2 2-2h1q2 0 2 2v5q0 2-2 2H5q-2 0-2-2ZM16 13q0-2 2-2h1q2 0 2 2v5q0 2-2 2h-1q-2 0-2-2Z",
);
const small = (x) => String(x).padStart(2, "0"),
  stamp = (t) => floor(t / 60) + ":" + small(floor(t % 60)),
  escapeText = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const audioEl = new Audio();
let story = null,
  escorted = false,
  nodeAt = -1,
  lastSection = -1,
  evalStep = -1,
  turningPage = false,
  firstSave = 0,
  guidedView = null,
  keepPlaying = false,
  rateNow = 1,
  queueMore = false;
function saved() {
  try {
    return JSON.parse(localStorage.getItem("gasteiz.relato.1") || "null");
  } catch {
    return null;
  }
}
function savePos() {
  if (!story) return;
  try {
    localStorage.setItem("gasteiz.relato.1", JSON.stringify({ id: story.id, t: audioEl.currentTime }));
  } catch {}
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
  $("lpSpeed").textContent = rateNow.toLocaleString("es") + "×";
  $("lpTime").max = audioEl.duration || story.duration;
  $("lpTime").value = t;
  $("lpNow").textContent = stamp(t);
  $("lpEnd").textContent = stamp(audioEl.duration || story.duration);
  let i = max(
    0,
    story.parts.findLastIndex((p) => p[2] <= t + 0.01),
  );
  $("lpTitle").textContent = story.title;
  $("lpHint").textContent = small(story.id) + "   /   " + story.parts[i][0];
  lastSection = i;
  if (performance.now() - firstSave > 4000) {
    savePos();
    firstSave = performance.now();
  }
}
function resumeAudio() {
  if (!story) return;
  audioEl.playbackRate = rateNow;
  audioEl.play().catch((e) => {
    if (e.name !== "AbortError")
      note("Pulsa ▶ en el reproductor. Para escuchar la serie usa Chrome o Edge actualizado.", 5200);
  });
}
function playPause() {
  if (!story) return;
  if (!audioEl.paused) audioEl.pause();
  else resumeAudio();
}
function endListen() {
  bookRevision++;
  if (escorted && rideType) {
    speedNow = 0;
    player.pace = 0;
  }
  savePos();
  audioEl.pause();
  story = null;
  escorted = false;
  nodeAt = -1;
  lastSection = -1;
  $("listen").hidden = true;
  audioEl.removeAttribute("src");
  audioEl.load();
  reset();
  ambient();
  need = true;
}
let bookRevision = 0;
async function playBook(id, t = 0, guide = true) {
  if (!books[id - 1]) return;
  if (wd.open) wd.close();
  releaseMouse();
  stopTour();
  reset();
  hint.hidden = true;
  if (story && id != story.id) endListen();
  let item = books[id - 1];
  if (!story) {
    story = item;
    note("Preparando el relato…", 3200);
  }
  if (!audioEl.getAttribute("src") || audioEl.error) {
    const rev = ++bookRevision;
    try {
      const url = await voiceURL("episodes/" + small(id) + ".mp3", !!audioEl.error);
      if (rev !== bookRevision || walk.hidden || story !== item) return;
      $("wNote").hidden = true;
      audioEl.src = url;
    } catch {
      if (rev === bookRevision) {
        endListen();
        note("No se pudo cargar el relato. Vuelve a intentarlo.");
      }
      return;
    }
  }
  if (!escorted || guidedView == null) guidedView = inside ? home.mode : player.mode;
  nodeAt = -1;
  escorted = guide;
  $("listen").hidden = false;
  audioEl.currentTime = max(0, min(story.duration - 0.1, t));
  resumeAudio();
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
audioEl.onloadedmetadata = audioEl.ontimeupdate = refreshPlayer;
audioEl.onpause = () => {
  ambient();
  refreshPlayer();
  savePos();
};
audioEl.onplay = () => {
  ambient();
  refreshPlayer();
};
audioEl.onended = () => {
  let n = story?.id;
  if (!n) return;
  if (queueMore && n < 26) {
    playBook(n + 1, 0, escorted);
    return;
  }
  endListen();
  note("Fin del relato · Abre la audioguía para elegir otra historia.", 4100);
};
audioEl.onerror = () => {
  if (story) note("No se pudo abrir la grabación. Comprueba tu conexión e inténtalo de nuevo.", 5200);
};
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
click("lpClose", endListen);
click("chapters", () => readScript(story.id));
$("lpTime").oninput = (e) => seekTime(+e.target.value);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keepPlaying = !!story && !audioEl.paused;
    audioEl.pause();
  } else if (keepPlaying) {
    keepPlaying = false;
    resumeAudio();
  }
});

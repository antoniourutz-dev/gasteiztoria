function bookMenu() {
  let cur = recommend(),
    e = books[cur - 1],
    prev = saved();
  modal(
    "Audioguía   /   28 episodios   ·   4 h 54 min",
    "Gasteiz, mil años en audio",
    '<div class="panels"><div class="heroListen"><img src="' +
      jacket +
      '" alt=""><div><small>Para escuchar aquí   ·   ' +
      stamp(e.duration) +
      "</small><h3>" +
      escapeText(e.title) +
      "</h3>" +
      button("localPlay", "▶ Visita guiada", true) +
      button("localWalk", "Escuchar en libre") +
      "</div></div>" +
      '<div class="filters"><input type="search" id="lookUp" placeholder="Buscar historias…" aria-label="Buscar historias"><label><input id="chain" type="checkbox" ' +
      (queueMore ? "checked" : "") +
      '> Seguir hasta el 26</label><label>Volumen <input id="lpVol" type="range" min="0" max="1" step=".025" value="' +
      audioEl.volume +
      '"></label></div>' +
      '<div class="openTabs">' +
      (story
        ? button("backBook", audioEl.paused ? "▶ Continuar" : "Pausar", true) +
          button("wordBook", "Leer el guion")
        : prev && prev.t > 2 && prev.t < books[prev.id - 1].duration - 3
          ? button("backBook", "Continuar el " + small(prev.id) + " · " + stamp(prev.t), true)
          : "") +
      button("oldWalk", "Paseo breve sin narración") +
      "</div>" +
      '<p class="foot">Elige una historia para iniciar el recorrido. Muévete en cualquier momento para explorar por tu cuenta. Pulsa el título del reproductor para leer el guion. Los cambios de escena y de sección son aproximados.</p><div class="album" id="listBooks"></div><p class="foot">Los episodios 27 y 28 son versiones breves. En los relatos que salen del casco se muestran vistas de contexto. Las fechas del visor identifican la escena, y pueden diferir de las del relato.</p></div>',
  );
  function refresh() {
    let q = fold($("lookUp").value);
    let entries = books.filter((b) => fold(b.title + " " + small(b.id)).includes(q));
    $("listBooks").innerHTML =
      entries
        .map(
          (b) =>
            '<button data-track="' +
            b.id +
            '" class="' +
            (story?.id == b.id ? "current" : "") +
            '"><i>' +
            small(b.id) +
            "</i><span>" +
            escapeText(b.title) +
            "<small>" +
            (b.id > 26
              ? "Versión breve"
              : isContext(b.id)
                ? "Vista de contexto"
                : walks[suites[b.id][0][0]][0]) +
            "</small></span><em>" +
            stamp(b.duration) +
            "</em></button>",
        )
        .join("") || "<p>Prueba con otro nombre o número.</p>";
    wd.querySelectorAll("[data-track]").forEach((x) => (x.onclick = () => playBook(+x.dataset.track)));
  }
  $("lookUp").oninput = refresh;
  $("chain").onchange = (e) => (queueMore = e.target.checked);
  $("lpVol").oninput = (e) => (audioEl.volume = +e.target.value);
  refresh();
  click("localPlay", () => playBook(cur));
  click("localWalk", () => playBook(cur, 0, false));
  if ($("backBook"))
    click("backBook", () => {
      wd.close();
      if (story) playPause();
      else playBook(prev.id, prev.t);
    });
  if (story) click("wordBook", () => readScript(story.id));
  click("oldWalk", () => {
    wd.close();
    endListen();
    beginTour();
  });
}
function readScript(id) {
  let b = books[id - 1];
  modal(
    "Guion original  /  " + small(id),
    escapeText(b.title),
    '<div class="panels"><div class="openTabs">' +
      button("backSeries", "Todos los episodios") +
      button("readToggle", audioEl.paused ? "▶ Escuchar" : "Pausar", true) +
      '</div><p class="foot">Pulsa un pasaje para ir al instante estimado de la grabación. La selección indica el apartado al abrir el guion.</p><div class="agenda">' +
      b.parts
        .map(
          ([title, text, time], i) =>
            '<button data-sec="' +
            i +
            '" class="' +
            (lastSection == i ? "current" : "") +
            '"><span>' +
            stamp(time) +
            "</span>" +
            escapeText(title) +
            "<p>" +
            escapeText(text) +
            "</p></button>",
        )
        .join("") +
      "</div></div>",
  );
  click("backSeries", bookMenu);
  click("readToggle", () => {
    playPause();
    $("readToggle").textContent = audioEl.paused ? "▶ Escuchar" : "Pausar";
  });
  wd.querySelectorAll("[data-sec]").forEach(
    (el, i) => (el.onclick = () => playBook(id, b.parts[i][2], escorted)),
  );
  if (lastSection > 0) wd.querySelector(".current")?.scrollIntoView({ block: "center" });
}

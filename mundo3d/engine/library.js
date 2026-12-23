function podcastText(es, eu) {
  return window.GT.lang === "eu" ? eu : es;
}
function bookMenu() {
  const local = podcastText;
  const released = books.filter(b => b.available);
  const minutes = Math.round(released.reduce((sum,b) => sum + b.duration, 0) / 60);
  let cur = recommend(),
    e = books[cur - 1],
    prev = saved();
  modal(
    local("Pódcast", "Podcastak") + " · " + books.length + local(" episodios", " atal") +
      (released.length === books.length ? "" : " · " + released.length + local(" disponibles", " entzungai")) +
      " · " + Math.floor(minutes / 60) + " h " + minutes % 60 + " min",
    local("Gasteiz, mil años en audio", "Gasteiz, mila urte entzungai"),
    '<div class="panels"><div class="heroListen"><img src="' +
      jacket +
      '" alt=""><div><small>' + local("En castellano", "Gaztelaniaz") + '   ·   ' +
      stamp(e.duration) +
      "</small><h3>" +
      escapeText(podcast.episodeTitle(e.id,window.GT.lang)) +
      "</h3>" +
      button("localPlay", local("▶ Pódcast con escenas", "▶ Podcasta irudiekin"), true) +
      button("localWalk", local("Solo audio", "Audioa bakarrik")) +
      "</div></div>" +
      '<div class="filters"><input type="search" id="lookUp" placeholder="' + local("Buscar episodios…", "Bilatu ataletan…") + '" aria-label="' + local("Buscar episodios", "Bilatu ataletan") + '">' +
      '<select id="bookTopic" aria-label="'+local("Tema","Gaia")+'"></select>' +
      '<select id="bookEra" aria-label="'+local("Época","Garaia")+'"></select></div>' +
      '<div class="filters"><label><input id="chain" type="checkbox" ' +
      (queueMore ? "checked" : "") +
      '> ' + local("Reproducción continua", "Etengabeko erreprodukzioa") + '</label><label>' + local("Volumen", "Bolumena") + ' <input id="lpVol" type="range" min="0" max="1" step=".025" value="' +
      audioEl.volume +
      '"></label></div>' +
      '<div class="openTabs">' +
      (story
        ? button("backBook", audioEl.paused ? local("▶ Continuar", "▶ Jarraitu") : local("Pausar", "Gelditu"), true)
        : prev && prev.t > 2 && prev.t < books[prev.id - 1].duration - 3
          ? button("backBook", local("Continuar el ", "Jarraitu · ") + small(prev.id) + " · " + stamp(prev.t), true)
          : "") +
      button("oldWalk", local("Paseo breve sin narración", "Ibilaldi laburra ahotsik gabe")) +
      "</div>" +
      '<p class="foot">' + local("Elige un episodio. Puedes moverte mientras escuchas. Las locuciones de los freetours se escuchan dentro de cada recorrido.", "Aukeratu atal bat. Entzun bitartean mugitu zaitezke. Freetourretako azalpenak ibilbide bakoitzean entzungo dituzu.") + '</p><div class="album" id="listBooks"></div><p class="foot">' + local("Los episodios 27 y 28 son versiones breves. Las imágenes son orientativas. Las fechas corresponden a las escenas.", "27. eta 28. atalak bertsio laburrak dira. Irudiak orientagarriak dira. Datak irudiei dagozkie.") + '</p></div>',
  );
  podcast.initFilters($("bookTopic"), $("bookEra"), window.GT.lang);
  function refresh() {
    const entries = podcast.findEpisodes($("lookUp").value, $("bookTopic").value, $("bookEra").value);
    $("listBooks").innerHTML =
      entries
        .map(
          (b) =>
            '<button data-track="' +
            b.id +
            (b.available ? '" class="' : '" disabled class="') +
            (story?.id == b.id ? "current" : "") +
            '"><i>' +
            small(b.id) +
            "</i><span>" +
            escapeText(podcast.episodeTitle(b.id,window.GT.lang)) +
            "<small>" +
            (!b.available ? local("Pendiente de publicación", "Argitaratu gabe") : [27, 28].includes(b.id)
              ? local("Versión breve", "Bertsio laburra")
              : isContext(b.id)
                ? local("Vista de contexto", "Testuinguruko irudia")
                : walks[suites[b.id][0][0]][0]) +
            "</small></span><em>" +
            stamp(b.duration) +
            "</em></button>",
        )
        .join("") || local("<p>Prueba con otro nombre o número.</p>", "<p>Saiatu beste izen edo zenbaki batekin.</p>");
    wd.querySelectorAll("[data-track]").forEach((x) => (x.onclick = () => playBook(+x.dataset.track, 0, true, entries)));
  }
  $("lookUp").oninput = refresh;
  $("bookTopic").onchange = $("bookEra").onchange = refresh;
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
  click("oldWalk", () => {
    wd.close();
    endListen();
    beginTour();
  });
}

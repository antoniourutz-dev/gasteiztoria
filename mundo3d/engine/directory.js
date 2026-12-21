const safety = {
  doble: "Portal de geoEuskadi y referencia OSM",
  portal: "Portal de geoEuskadi",
  osm: "Referencia de OpenStreetMap",
  parcial: "Uno de los números del inmueble",
  hito: "Hito identificado por la ficha",
  traza: "Contorno aproximado a partir de portales",
  revisar: "Por revisar · asociación espacial dudosa",
  pendiente: "Pendiente de localizar",
};
const fold = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const useful = refs.map((r, j) => j).filter((j) => ![14, 15].includes(j));
const labels = [
  [24, -169, "Santa María"],
  [41, 298, "Plaza Nueva"],
  [-59, 261, "Virgen Blanca"],
  [-4, -254, "Burullería"],
  [163, 273, "San Francisco"],
  [222, 396, "Fueros"],
  [-147, -15, "Herrería"],
  [-100, 100, "Zapatería"],
  [-70, -64, "Correría"],
  [142, 9, "Cuchillería"],
  [176, -86, "Pintorería"],
  [260, 89, "Nueva Dentro"],
  [109, 157, "San Vicente"],
  [-159, 94, "San Pedro"],
  [64, -299, "Santo Domingo"],
];
function linkFicha(r) {
  let n = String(r.id);
  if (![67352, 67348].includes(r.id))
    return (
      "https://www.vitoria-gasteiz.org/wb021/was/we001Action.do?idioma=es&accionWe001=adjunto&nombre=" +
      n +
      ".pdf"
    );
  return (
    "https://www.vitoria-gasteiz.org/docs/wb021/contenidosEstaticos/adjuntos/es/" +
    n.slice(1, 3) +
    "/" +
    n.slice(-2) +
    "/" +
    n +
    ".pdf"
  );
}
let viewName = "",
  front = null,
  lastMap = 0,
  selectedHome = null,
  activeCategory = 0,
  lastText = "",
  focused = null;
function locate(v, n = epoch, title = "", anchor = null) {
  clearTravel();
  if (wd.open) wd.close();
  stopTour();
  holdFrame();
  reset();
  let a = position(v);
  n = clamp(n, 0, 15);
  realYear = n;
  spot = -1;
  cam = a;
  selectedHome = null;
  tm = 1.22;
  build(n, cam);
  let exact = safe(cam);
  if (anchor) cam.a = atan2(anchor[0] - cam.x, cam.z - anchor[1]);
  if (distanceFrom(cam.x, cam.z) > 13.5) build(n, cam);
  spawnAt(cam);
  identify();
  sync();
  dateRange.blur();
  cvs.focus({ preventScroll: true });
  need = true;
  lastMap = 0;
  last = performance.now();
  lastAction = 0;
  if (title || !exact)
    note((title || "Destino") + (exact ? "" : " · Ajustado al paso libre más próximo"), 2700);
}
function tripHome(j) {
  let r = geo.U[j];
  if (!r.at) return;
  let present = active.some((b) => b.i === r.i);
  if (r.id === 67843 && epoch >= 7) visitPhoto("corcuera");
  else if (r.id === 67724 && epoch === 12) visitPhoto("ochoa");
  else locate(r.at, epoch, r.a + (present ? "" : " · Emplazamiento actual"));
  selectedHome = j;
  updateGuide();
}
const epochOf = (r) => dates.findLastIndex((t) => +t <= r.years[0]);
function directory(start = 0, query = "") {
  activeCategory = start;
  lastText = query;
  modal(
    "Vitoria-Gasteiz · " + dates[epoch],
    "Explorar el casco",
    '<div class="pills"><button id="fullMap">Abrir plano</button>' +
      button("wLanes", "Cantones") +
      button("wTourAll", "Paseo guiado") +
      button("how", "Fuentes") +
      '</div><input id="lookup" autocomplete="off" type="search" placeholder="Busca una calle, una dirección o un lugar…" aria-label="Buscar en el casco"><div id="kinds" class="pills"></div><div id="count" aria-live="polite"></div><div id="results"></div>',
  );
  click("wTourAll", () => {
    wd.close();
    beginTour();
  });
  click("fullMap", () => mapRoom());
  click("wLanes", laneList);
  click("how", proof);
  let tabs = ["Lugares", "Calles", "Fachadas", "Fotografías"];
  let Q = $("lookup");
  Q.value = query;
  function show() {
    lastText = Q.value;
    let q = fold(lastText),
      test = (s) => fold(s).includes(q);
    $("kinds").innerHTML = tabs
      .map(
        (t, i) =>
          '<button data-k="' +
          i +
          '" class="' +
          (activeCategory === i ? "sel" : "") +
          '">' +
          t +
          "</button>",
      )
      .join("");
    $("kinds")
      .querySelectorAll("button")
      .forEach(
        (e) =>
          (e.onclick = () => {
            activeCategory = +e.dataset.k;
            show();
          }),
      );
    let dest = $("results"),
      rows = [];
    function append(type, j, a, d) {
      rows.push(
        '<button data-t="' +
          type +
          '" data-j="' +
          j +
          '"><span>' +
          a +
          "<small>" +
          d +
          "</small></span><i>›</i></button>",
      );
    }
    let all = !!q && activeCategory === 0;
    if (activeCategory === 0 && !q) {
      dest.innerHTML =
        '<div class="items">' +
        walks
          .slice(0, 16)
          .map(
            ([name, n, p, t, te], i) =>
              '<button data-arrive="' +
              i +
              '"><img alt="" src="' +
              cards[i] +
              '"><strong>' +
              name +
              "</strong><span>" +
              dates[choose(i, epoch)] +
              " · " +
              te +
              "</span></button>",
          )
          .join("") +
        "</div>";
      dest.querySelectorAll("button").forEach((e) => (e.onclick = () => jump(+e.dataset.arrive)));
      $("count").textContent = "16 paradas · Cada destino indica la época de llegada";
      return;
    }
    if (all)
      walks.slice(0, 16).forEach(([a, n], i) => {
        if (test(a)) append(0, i, a, "Parada · " + dates[choose(i, epoch)]);
      });
    if (all || activeCategory == 1)
      Object.keys(geo.S).forEach((a, i) => {
        if (test(a)) append(1, i, a, "Ir a pie · " + dates[epoch]);
      });
    if (all || activeCategory == 2)
      geo.U.forEach((u, i) => {
        if (test(u.a + " " + u.id + " " + u.m + " " + u.s + (u.manual ? " revisada" : "")))
          append(
            2,
            i,
            u.a,
            "Manzana " +
              u.m +
              " · " +
              (u.s == "pendiente" || u.s == "revisar"
                ? safety[u.s]
                : "Ficha " + u.id + (u.manual ? " · Revisada" : "")),
          );
      });
    if (all || activeCategory == 3)
      useful.forEach((i) => {
        let v = refs[i];
        if (test(v.title.es + " " + v.caption.es + " " + v.date.es))
          append(3, i, v.title.es, "Fotografía · " + v.date.es);
      });
    $("count").textContent =
      rows.length +
      " " +
      (rows.length === 1 ? "resultado" : "resultados") +
      (activeCategory === 1 ? " · Nombres actuales, incluidos los accesos" : "");
    dest.innerHTML =
      '<div class="listing">' +
      (rows.join("") || "<p>Prueba con el nombre de la calle sin el número.</p>") +
      "</div>";
    dest.querySelectorAll("button").forEach(
      (e) =>
        (e.onclick = () => {
          let j = +e.dataset.j,
            t = +e.dataset.t,
            name = Object.keys(geo.S)[j];
          if (t === 0) jump(j);
          else if (t === 1) locate([...geo.S[name], 0.16], epoch, name);
          else if (t === 2) property(j, true);
          else archiveWalk(j);
        }),
    );
  }
  Q.oninput = show;
  show();
}
function property(j, back = false) {
  let u = geo.U[j],
    b = geo.B.find((b) => b.i === u.i),
    [age, n, h, w, color, axes] = u.d;
  let located = !!u.at,
    source = safety[u.s],
    present = !!b && availability(b),
    when = (age && +dates[epoch] >= age) || (!age && epoch >= 8);
  let subs = !located
    ? "La dirección queda en el catálogo, sin una posición suficientemente fiable."
    : !present
      ? "En esta época solo puedes visitar el solar de referencia."
      : u.s == "revisar"
        ? "La distancia al contorno exige verificación. Se usa una fachada genérica."
        : !when
          ? "La escena representa un edificio anterior hipotético. El plano de la ficha pertenece a otra época."
          : "Esta es una aproximación. La malla puede agrupar varias casas y las medidas se filtran antes de aplicarlas. Los adornos y escaparates se interpretan.";
  let title =
    b?.name && [45571520, 41719930, 458682752, 578911086, 42093735, 440231255].includes(b.i)
      ? b.name
      : "";
  modal(
    "Plan especial · Manzana " + u.m + " · Ficha " + u.id,
    u.a,
    (title ? "<h3>" + title + "</h3>" : "") +
      '<p class="audit">' +
      source +
      "</p><p><b>" +
      dates[epoch] +
      "</b> · " +
      subs +
      '</p><div class="wrap">' +
      (located
        ? button("homeGo", present ? "Ver en la calle" : "Ir a este punto", true)
        : button("aroundGo", "Visitar la manzana", true)) +
      button("inspectSingle", "Girar fachada 3D", true) +
      (located ? button("plotSheets", "Comparar planos") : "") +
      (u.id === 67843
        ? button("periodSource", "Foto de 1959")
        : u.id === 67724
          ? button("periodSource", "Ochoa · 1955")
          : "") +
      button("homeBack", back ? "Volver a resultados" : "Buscar otra fachada") +
      '</div><h3>Lectura de la ficha municipal</h3><p class="foot">' +
      modelType(u) +
      " · " +
      (geo.survey[u.id]?.photo ? "Foto disponible" : "Sin foto") +
      " · " +
      (geo.survey[u.id]?.drawing ? "Alzado disponible" : "Sin alzado") +
      '</p><div class="dataRow">' +
      [
        [h ? h.toLocaleString("es-ES") + " m" : "—", "Cornisa"],
        [w ? w.toLocaleString("es-ES") + " m" : "—", "Frente"],
        [n || "—", "Sobre la baja"],
        [axes.length || "—", "Ejes estimados"],
      ]
        .map(([v, t]) => "<div><b>" + v + "</b><small>" + t + "</small></div>")
        .join("") +
      '</div><p class="foot">Extracción automática de textos y dibujo. Puede haber errores de escala, fecha o lectura. Un guion indica un dato sin lectura válida. El enlace abre el documento municipal con su fotografía y documentación gráfica.</p><a target="_blank" rel="noopener" href="' +
      linkFicha(u) +
      '">Abrir la ficha original en PDF ↗</a><div class="wrap">' +
      (located ? button("homeMap", "Situar en el plano") : "") +
      button("sameBlock", "Manzana " + u.m) +
      button("sourcesMore", "Fuentes y método") +
      "</div>",
  );
  click("inspectSingle", () => singleModel(j));
  if (located) click("plotSheets", () => plotHistory(j, back));
  if ($("periodSource"))
    click("periodSource", () =>
      archiveWalk(refs.findIndex((r) => r.id === (u.id === 67843 ? "correria-14" : "tienda-34816"))),
    );
  if (located) {
    click("homeGo", () => tripHome(j));
    click("homeMap", () => mapRoom(u.q, j));
  }
  if (!located)
    click("aroundGo", () =>
      locate([...u.around, 0.2], epoch, "Entorno de la manzana " + u.m + " · Portal sin localizar"),
    );
  click("homeBack", () => (back ? directory(activeCategory, lastText) : directory(2)));
  click("sourcesMore", proof);
  click("sameBlock", () => blockList(u.m));
}
function blockList(m) {
  modal(
    "Plan especial · 2006",
    "Manzana " + m,
    button("toCat", "Catálogo de fachadas", true) +
      '<div class="listing">' +
      geo.U.map((u, j) =>
        u.m === m
          ? '<button data-j="' +
            j +
            '"><span>' +
            u.a +
            "<small>" +
            safety[u.s] +
            "</small></span><i>›</i></button>"
          : "",
      ).join("") +
      "</div>",
  );
  click("toCat", () => directory(2));
  wd.querySelectorAll("[data-j]").forEach((e) => (e.onclick = () => property(+e.dataset.j)));
}

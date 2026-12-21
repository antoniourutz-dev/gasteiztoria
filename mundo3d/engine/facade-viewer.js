function modelType(u) {
  const s = geo.survey[u.id];
  if (u.id === 67843)
    return "Frente de Correría interpretado con la ficha. En la calle se recrea también el lateral fotografiado en 1959";
  if (u.study) {
    const { top, lower, quality } = u.study;
    const label = {
      l: "Foto y alzado cotejados",
      p: "Lectura parcial de planta o frente",
      i: "Vista ambigua · composición interpretada",
      f: "Solo foto · composición aproximada",
      d: "Solo dibujo · composición aproximada",
    }[quality];
    if (!top.length && !lower) return label + " · Sin huecos legibles, modelo por analogía";
    return (
      label +
      (top.length
        ? " · " + top.length + " plantas altas interpretadas · " + top.join("").length + " huecos altos"
        : " · Sin lectura de plantas altas") +
      (lower ? " · " + lower.length + " huecos a ras de calle" : " · Planta baja sin documentar")
    );
  }
  if (s?.upper)
    return (
      "Alzado revisado individualmente · " +
      s.upper.length +
      " plantas altas · " +
      s.upper.join("").length +
      " huecos altos · " +
      s.lower.length +
      " huecos de planta baja"
    );
  return u.manual
    ? "Composición revisada individualmente"
    : u.relief
      ? "Lectura automática del alzado · " +
        Math.round(u.relief.coverage * 100) +
        " % de plantas altas con detecciones"
      : "Reconstrucción por tipología y datos disponibles";
}
function restoreStudio() {
  if (!studio) return;
  const e = studio.year;
  studio = null;
  wd.classList.remove("study");
  build(e, cam);
  last = performance.now();
  need = true;
  lastMap = 0;
}
function singleModel(j) {
  const u = geo.U[j],
    src = tracings[u.id],
    phot = periPhotos[u.id],
    year = studio ? studio.year : epoch;
  studio = null;
  modal(
    "Fachada " + (j + 1) + " de " + geo.U.length + "  ·  PERI 2006  ·  " + u.id,
    u.a,
    '<div class="modelPair"><canvas id="lookAt" width="756" height="756" aria-label="Fachada modelada. Arrastra para girar y desplazar la vista."></canvas><div class="docCol">' +
      (phot
        ? '<button id="enlargePhoto" title="Ampliar o reducir la foto"><img alt="Fotografía de la ficha municipal de ' +
          u.a +
          '" src="' +
          phot +
          '"><span>Fotografía · Ficha ' +
          u.id +
          " ↗</span></button>"
        : "") +
      (src
        ? '<button id="enlargePlan" title="Ampliar o reducir el dibujo"><img alt="Trazado reducido del alzado municipal" src="' +
          src +
          '"><span>Dibujo municipal · PERI 2006 ↗</span></button>'
        : "") +
      '</div></div><div class="wrap">' +
      button("prevSingle", "‹ Anterior") +
      button("zoomMinus", "−") +
      button("zoomPlus", "+") +
      button("reframe", "Centrar") +
      button("nextSingle", "Siguiente ›") +
      '</div><p class="foot">Arrastra para girar o subir la vista. Usa la rueda para acercarte y Mayús para moverte de lado. <b>' +
      modelType(u) +
      '.</b> El modelo de referencia completa los detalles por analogía. La calle puede mostrar otro edificio según la época.</p><div class="wrap">' +
      button("toEntry", "Volver a la ficha", true) +
      '<a href="' +
      linkFicha(u) +
      '" target="_blank" rel="noopener">Foto y plano originales ↗</a></div>',
  );
  wd.classList.add("study");
  let dims = prepareFront(u);
  studio = { j, year };
  let el = $("lookAt"),
    con = el.getContext("2d", { alpha: false }),
    yaw = -0.274,
    z = 1,
    shift = 0,
    pan = 0,
    d = null;
  function paint() {
    con.putImageData(new ImageData(drawFront(dims, 756, 756, yaw, z, shift, pan), 756, 756), 0, 0);
  }
  function scale(f) {
    z = clamp(z * f, 0.84, 3.54);
    paint();
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    d = [e.clientX, e.clientY, yaw, shift, pan];
  };
  el.onpointermove = (e) => {
    if (!d) return;
    let r = el.clientWidth,
      x = (e.clientX - d[0]) / r;
    if (e.shiftKey) pan = clamp(d[4] - x / z, -0.52, 0.52);
    else yaw = clamp(d[2] - x * 2.52, -1.23, 1.23);
    shift = clamp(d[3] + (e.clientY - d[1]) / r / z, -0.511, 0.51);
    paint();
  };
  el.onlostpointercapture = el.onpointercancel = el.onpointerup = () => (d = null);
  el.onwheel = (e) => {
    e.preventDefault();
    scale(Math.exp(-e.deltaY * 0.0012));
  };
  click("toEntry", () => {
    restoreStudio();
    property(j, true);
  });
  click("prevSingle", () => singleModel((j + geo.U.length - 1) % geo.U.length));
  click("nextSingle", () => singleModel((j + 1) % geo.U.length));
  click("zoomPlus", () => scale(1.33));
  click("zoomMinus", () => scale(0.75));
  click("reframe", () => {
    yaw = pan = shift = 0;
    z = 1;
    paint();
  });
  for (let id of ["enlargePhoto", "enlargePlan"])
    if ($(id))
      click(id, () => {
        let el = $(id),
          old = el.classList.contains("large"),
          box = el.closest(".docCol");
        box.querySelectorAll("button").forEach((b) => b.classList.remove("large"));
        box.classList.toggle("viewOne", !old);
        el.classList.toggle("large", !old);
      });
  paint();
}

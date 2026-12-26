async function boot() {
  try {
    start(binary);
    const create = (w, h) => {
      let a = document.createElement("canvas");
      a.width = w;
      a.height = h;
      return a;
    };
    await Promise.all(
      surfaces.map(async (src, id) => {
        let photo = new Image();
        photo.src = src;
        await photo.decode();
        upload(id == 0 ? -1 : id, photo);
      }),
    );
    await Promise.all(
      portraits.map(async (src, j) => {
        let photo = new Image();
        photo.src = src;
        await photo.decode();
        upload(49 + j, photo);
      }),
    );
    extras(create);
    void artisanal(create);
    applySurvey();
    realYear = fromYear(window.GT.year);
    spot = realYear < 2 ? 0 : realYear < 7 ? 1 : 6;
    cam = position(walks[spot][2]);
    build(realYear, cam);
    safe(cam);
    spawnAt(cam);
    parked = { x: 51.1, z: 308.86, a: -1.18, kind: 2, street: true };
    ready = true;
    sync();
    updateGuide();
    requestAnimationFrame(tick);
  } catch (e) {
    $("wLoad").textContent =
      "El navegador no ha podido iniciar la vista a pie. Comprueba el servidor local y los recursos de la ciudad.";
    console.error(e);
    let b = document.createElement("button");
    b.textContent = "Abrir vista aérea";
    b.onclick = () => {
      walk.hidden = true;
      $("stage").inert = false;
      $("stage").style.visibility = "visible";
      location.reload();
    };
    $("wBoot").append(b);
  }
}

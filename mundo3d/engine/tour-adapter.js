const freeTour = createTour(tours, {
  modal,
  start(t, angle) {
    if (compact) toggleHUD();
    if (story) endListen();
    releaseMouse();
    clearMark();
    locate([...t.start, angle, 0.1], t.epoch);
    setMode(0, cam);
    spawnAt(cam);
    gameLabels();
    setHour(t.hour * 60);
    hint.hidden = true;
    $("wNote").hidden = true;
  },
  idle(dt) {
    return actorStep(player, dt, 0, 0, false);
  },
  move([x, z], dt, a, p, walking) {
    if (!openAt(x, z)) return -1;
    const dx = x - cam.x,
      dz = z - cam.z;
    const d = actorStep(player, dt, dx, dz, false);
    cam.x = x;
    cam.z = z;
    if (!drag && performance.now() - lastAction > 600) {
      const blend = 1 - Math.exp(-dt * (walking ? 3.5 : 1.55));
      cam.a += lineAngle(cam.a, a) * blend;
      player.pitch += (p - player.pitch) * blend;
      if (player.mode === 2) cam.p += (p + 0.06 - cam.p) * blend;
      if (!walking) player.face += lineAngle(player.face, a) * blend;
    }
    if (walking) identify();
    else if (abs(lineAngle(cam.a, a)) > 0.015 || abs(player.pitch - p) > 0.01) need = true;
    return d;
  },
  jump(s) {
    const [x, z] = s.point;
    cam = position([x, z, atan2(s.look[0] - x, z - s.look[1]), s.pitch]);
    build(epoch, cam);
    spawnAt(cam);
    identify();
    need = true;
  },
  duck(on) {
    if (audio && mixBus)
      mixBus.gain.setTargetAtTime(sound ? (on ? 0.2 : 1) : 0, audio.currentTime, 0.12);
  },
  end(t) {
    player.pace = 0;
    reset();
    identify();
    need = true;
    lastMap = 0;
    cvs.focus({ preventScroll: true });
    if (t)
      note(
        t.id === "cordon"
          ? "Fin del paseo · Pulsa I para entrar en la casa."
          : "Fin del paseo · Ya puedes continuar a tu aire.",
        4500,
      );
  },
});

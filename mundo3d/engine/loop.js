function tick(t) {
  requestAnimationFrame(tick);
  if (!ready || document.hidden || wd.open || walk.hidden || setting) {
    last = t;
    return;
  }
  let dt = clamp((t - last) / 1000, 0, 0.14);
  last = t;
  if (lens) return lensTick(t, dt);
  let [gx, gy, ga, gb, fast] = gamepadInput(dt);
  let hit = (x) => (keys.has(x) ? 1 : 0),
    F = hit("KeyW") + hit("ArrowUp") - hit("KeyS") - hit("ArrowDown") + joyY + gy,
    L = hit("KeyD") - hit("KeyA") + joyX + gx,
    turn = hit("ArrowRight") - hit("ArrowLeft") + ga * 1.56;
  let input = F || L || turn || gb,
    dist = 0;
  if ((gx || gy || ga || gb || F || L || turn) && (route >= 0 || escorted || freeTour.active)) {
    freeTour.exit();
    action();
  }
  if (gb) {
    if (player.mode == 2) cam.p = clamp(cam.p + gb * 1.65 * dt, -1.08, 1.27);
    else player.pitch = clamp(player.pitch + gb * 1.5 * dt, -1.12, 0.96);
  }
  if (approach && (input || drag || !document.body.classList.contains("guided"))) endApproach();
  if (
    climbing &&
    (input ||
      drag ||
      rideType ||
      inside ||
      route >= 0 ||
      story ||
      freeTour.active ||
      player.air > 0 ||
      document.pointerLockElement ||
      guidedWalk())
  )
    stopClimb();
  if (climbing) dist = guideStep(dt);
  else if (approach) dist = approachStep(dt);
  else if (freeTour.active) {
    dist = freeTour.tick(dt);
  } else if (escorted && story) {
    dist = sceneGuide(dt);
  } else if (route >= 0) {
    elapsed += dt;
    let u = elapsed / 8.4;
    if (u >= 1) {
      beginTour(route + 1);
      return;
    }
    let idx = programme[route][0];
    let v = ride(idx, route == 8 ? 0.55 * u : route == 9 ? 0.55 + 0.45 * u : u);
    if (reduced) v.y = 1.64;
    dist = actorStep(player, dt, v.x - cam.x, v.z - cam.z, false);
    cam = v;
  } else {
    if (backTime > 0) {
      backTime -= dt;
      if (player.mode !== 2)
        cam.a += lineAngle(cam.a, viewHold ?? player.face) * (1 - Math.exp(-dt * 9.5));
      if (backTime <= 0) {
        if (viewHold == null) turnBack(false);
        else {
          cam.a = viewHold;
          viewHold = null;
          backTime = 0;
        }
      }
    }
    let ground = player.air,
      dirHold = drag?.straight ?? viewHold;
    dist = rideType
      ? driveInput(
          cam,
          dt,
          F,
          L,
          turn,
          fast || fastToggle || keys.has("ShiftLeft") || keys.has("ShiftRight"),
        )
      : walkInput(
          cam,
          dt,
          F,
          L,
          turn,
          fast || fastToggle || keys.has("ShiftLeft") || keys.has("ShiftRight"),
          dirHold,
          reduced,
        );
    dist += advanceBelt(dt);
    if (ground > 0 && player.air === 0 && sound) step();
    if (input || dist > 0.001) {
      identify();
      lastAction = t;
    }
  }
  let travelling =
    input ||
    dist > 0.001 ||
    player.pace > 0.025 ||
    player.wave > 0 ||
    player.air > 0 ||
    player.impact > 0 ||
    backTime > 0;
  if (!input && player.pace < 0.02) {
    player.pace = 0;
    player.run = 0;
  }
  if (t - lastMap > 130 || !lastMap) {
    updateGuide();
    updateDirection();
    lastMap = t;
  }
  if (!still) {
    tm += dt;
    if (env.auto) {
      env.hour = (env.hour + dt * 0.053) % 24;
      weatherUI();
    }
  }
  presence(t, !!(F || L || drag?.m || dist > 0.001));
  worldSound(tm);
  if (!inside) nature(dt, player.air > 0 || rideType ? 0 : dist);
  let moving =
      travelling ||
      (freeTour.active && freeTour.walking) ||
      (escorted && !audioEl.paused) ||
      route >= 0 ||
      t - lastAction < 240 ||
      drag,
    live = !inside && gpuReady(),
    interval = moving || (live && !still)
      ? // Con tarjeta gráfica la calle sigue viva: hierba, nubes y gente a ritmo completo.
        moving || t - lastAction < 45000
        ? coarse && !moving
          ? 30
          : 12
        : 48
      : still
        ? 1200
        : env.auto ||
            env.weather == 2 ||
            env.weather == 3 ||
            hypot(cam.x - centerPeople[0], cam.z - centerPeople[1]) < 7
          ? 52
          : 92;
  if (!need && t - painted < interval) return;
  if (still && !moving && !need && lastAction < painted - 360) return;
  let r = innerWidth / innerHeight,
    pixels = live
      ? (hiRes ? 3600000 : coarse ? 1150000 : 2100000) * keepPace(t, interval > 16 ? 1e3 : t - painted) ** 2
      : hiRes
        ? moving
          ? 840000
          : 1750000
        : moving
          ? coarse
            ? 315000
            : 740000
          : coarse
            ? 650000
            : 1620000;
  let height = min(Math.round(innerHeight * min(devicePixelRatio, live ? 2 : 1.67)), Math.floor(sqrt(pixels / r))),
    width = max(2, floor(height * r));
  height = max(2, height);
  if (width != cvs.width || height != cvs.height) {
    cvs.width = width;
    cvs.height = height;
  }
  let view = playFrame(
    cam,
    tm,
    width,
    height,
    moving && !hiRes ? 0 : 1,
    max(dt, min(0.14, (t - painted) / 1000)),
    reduced,
  );
  if (view instanceof HTMLCanvasElement) ctx.drawImage(view, 0, 0);
  else ctx.putImageData(new ImageData(view, width, height), 0, 0);
  painted = t;
  need = false;
  if (flash) {
    const ghost = $("ghost");
    ghost.getAnimations().forEach((x) => x.cancel());
    if (document.body.classList.contains("guided"))
      ghost.animate(
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0.91, offset: 0.21 },
          { opacity: 0, transform: "scale(1.055)" },
        ],
        { duration: 1120, easing: "cubic-bezier(.36,.03,.19,1)" },
      );
    else ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out" });
    flash = false;
  }
  if (!$("wBoot").hidden) {
    $("wBoot").hidden = true;
    setTimeout(() => (hint.hidden = true), 7200);
  }
}

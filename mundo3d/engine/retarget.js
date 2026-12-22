// Sampling is phase-locked to distance travelled, including different actor heights.
function capturedPose(phase, run) {
  const [walkClip, runClip] = capturedCycles;
  const u = (phase / ring - floor(phase / ring)) * walkClip.length;
  const k = floor(u),
    n = (k + 1) % walkClip.length;
  const sample = new Float32Array(walkClip[0].length);
  for (let i = 0; i < sample.length; i++) {
    const a = mixAt(walkClip[k][i], walkClip[n][i], u - k);
    const b = mixAt(runClip[k][i], runClip[n][i], u - k);
    sample[i] = mixAt(a, b, run) * 0.001;
  }
  return sample;
}
function capturedArm(A, D, s, wave, pose, weight) {
  if (weight <= 0) return elbowPoint(A, D, s, wave);
  const j = s > 0 ? 3 : 13;
  const pole = [];
  for (let i = 0; i < 3; i++) {
    let target = A[i] + pose[j + 3 + i];
    if (!i) target = s * max(0.247, target * s + 0.038);
    D[i] = mixAt(D[i], target, weight);
    pole.push(pose[j + i] + (i === 0 ? s * 0.038 : 0));
  }
  // Solve again with the original joint lengths, after sleeve and grip constraints.
  const base = elbowPoint(A, D, s, wave),
    bent = hingePoint(A, D, pole, 0.284, 0.253);
  return bent.map((v, i) => mixAt(base[i], v, weight));
}
function capturedStep(phase, sign, length, amount, run, slope, pose) {
  const step = footCycle(phase, sign, length, amount, run, slope);
  const j = sign > 0 ? 9 : 19;
  // In stance the shoe stays fixed to the pavement. Swing follows the recorded ankle.
  const k = step.flight;
  step.lateral = sign * (0.095 - 0.02 * amount) + k * clamp(pose[j] - sign * 0.046, -0.034, 0.034);
  step.pole = sign * 0.11 + amount * clamp(2 * pose[j + 3], -0.09, 0.09);
  step.roll = mixAt(step.roll, clamp(pose[j + 2], -0.19, 1.1) * amount, k * 0.71);
  step.lift = max(
    0.193 * step.roll,
    -0.095 * step.roll,
    mixAt(step.lift, max(0, pose[j + 1]) * amount + 0.15 * k * abs(slope), k * 0.84),
  );
  return step;
}

// Solve the forward knee as an intersection of equal-radius circles in the pedal plane.
export function legPose(phase, side, lift = 0) {
  const x = side * 0.116,
    hip = [x, 0.99 + lift, 0.14 - lift];
  const foot = [
    x,
    0.405 + side * 0.17 * Math.cos(phase),
    0.11 + side * 0.17 * Math.sin(phase),
  ];
  const dy = foot[1] - hip[1],
    dz = foot[2] - hip[2];
  const offset = Math.sqrt(0.398 ** 2 / (dy * dy + dz * dz) - 0.25);
  const knee = [
    x,
    hip[1] + dy / 2 - dz * offset,
    hip[2] + dz / 2 + dy * offset,
  ];
  return { hip, knee, foot };
}
export function posture(phase, slope, speed, air, compression, tuck, sky) {
  const effort = Math.min(1, speed / 18);
  const climb = Math.min(1, Math.max(0, slope * 7)) * effort;
  const descent = Math.min(1, Math.max(0, -slope * 6)) * effort;
  const lift =
    0.028 * climb * (0.8 + 0.2 * Math.cos(2 * phase)) -
    0.023 * compression -
    0.018 * air;
  return {
    lift,
    fold:
      Math.min(
        1.3,
        Math.max(tuck, 0.6 * descent) + 0.28 * compression + 0.26 * air,
      ) *
        (1 - sky) -
      0.62 * sky,
    rock: Math.sin(phase) * effort * (0.009 + 0.016 * climb) * (1 - air),
  };
}

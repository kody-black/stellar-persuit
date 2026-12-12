// Solve the forward knee as an intersection of equal-radius circles in the pedal plane.
export function legPose(phase, side) {
  const x = side * 0.116,
    hip = [x, 0.99, 0.14];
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

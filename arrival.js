// The simulation stops at the line. Only the visual rider coasts beyond it.
function ease(t, start, end) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}
export function arrivalShot(age, velocity, reduced = false) {
  const t = reduced ? 5 : Math.max(0, age);
  const lift = ease(t, 0.32, 3.65);
  const fade = ease(t, 1.65, 3.35);
  const speed = velocity * Math.exp(-t / 1.05);
  return {
    coast: (velocity - speed) * 1.05,
    speed,
    push: 10 * ease(t, 0, 3.65),
    rise: 4.4 * lift,
    pitch: 0.49 * lift,
    sky: lift,
    opacity: 1 - fade,
    stars: ease(t, 1.6, 3.6),
    results: t >= 4.15,
  };
}

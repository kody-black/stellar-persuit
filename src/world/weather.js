import { sceneLength } from "./journey.js";
// Blend local conditions by position so sprinting and retries stay in sync.
function fade(x) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}
export function climate(course, d) {
  let rain = fade(1 - d / 470),
    fog = 0;
  for (const { kind, start } of course) {
    const strength =
      fade((d - start + 8) / 15) * fade((start + sceneLength + 8 - d) / 15);
    if (kind === 0) rain *= 1 - strength;
    if (kind === 1) fog = strength;
    if (kind === 2) rain = Math.max(rain, 0.38 * strength);
  }
  const gust = fade((d - 1120) / 80) * fade((1350 - d) / 100);
  return {
    rain: rain + 0.65 * gust,
    density: 0.017 + 0.008 * fog + 0.004 * gust,
    drift: 0.16 + 0.55 * gust * (1 - 2 * fade((d - 1195) / 30)),
  };
}

export const clearNight = (night, rain) => night === 1 && rain === 0;

// Integrate the gust in road space. Stopping cannot push a rider into a rail.
export function windOffset(d, side = 1) {
  const u = Math.min(1, Math.max(0, (d - 1138) / 144));
  return side * -0.98 * Math.sin(Math.PI * u) ** 2;
}

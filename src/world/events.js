import { reward } from "../gameplay/rewards.js";
export const rockAt = 648;
export const gusts = [1008, 1030, 1052];
// Advance the boulder on approach so even a sprint gives time to respond.
export function rockX(d, mirror) {
  return mirror * Math.max(-4.6, Math.min(4.6, (rockAt - d) * 0.074 - 0.55));
}
export const windX = (d, mirror) => mirror * (1.6 - (d - gusts[0]) * 0.07);
export function catchWind(r, before, brake) {
  for (const at of gusts) {
    if (before >= at || r.d < at) continue;
    if (brake || Math.abs(r.x - windX(at, r.windSide)) > 1.2) {
      r.wind = 0;
      continue;
    }
    r.wind++;
    reward(r, "wind");
    r.boost = Math.max(r.boost, r.wind === 3 ? 2 : 0.65);
  }
}

export function comet(seed, mirror) {
  return {
    at: 312 + (seed % 3) * 3,
    x: (seed % 2 ? 1 : -1) * 2.1 * mirror,
    magnetic: seed % 3 === 1,
  };
}
export function catchComet(r, before) {
  const { at, x, magnetic } = r.comet;
  if (before >= at || r.d < at || Math.abs(r.x - x) > 1.05) return;
  r.caught = true;
  reward(r, "comet");
  if (magnetic) r.magnet = Math.max(3, r.magnet);
}

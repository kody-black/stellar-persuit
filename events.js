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
    if (brake || Math.abs(r.x - windX(at, r.mirror)) > 1.2) {
      r.wind = 0;
      continue;
    }
    r.wind++;
    r.score += 90;
    r.boost = Math.max(r.boost, r.wind === 3 ? 2 : 0.65);
  }
}
export function forecast(r) {
  const { at, x, magnetic } = r.comet;
  if (r.d > 278 && r.d < at)
    return (
      (x < 0 ? "← " : "") +
      (magnetic ? "追彗星 · 磁吸" : "追彗星 · 充能") +
      (x > 0 ? " →" : "")
    );
  if (r.caught && r.d < at + 20) return "捕获彗星 +500";
  if (r.d > rockAt - 64 && r.d < rockAt)
    return r.mirror === 1 ? "滚石 · 跳跃或靠右 →" : "← 滚石 · 靠左或跳跃";
  if (r.d > 978 && r.d < 1052) return "跟随青色风带 " + r.wind + "/3";
  if (r.d >= 1052 && r.d < 1072 && r.wind === 3) return "顺风疾驰 +270";
  return "";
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
  r.score += 500;
  if (magnetic) r.magnet = Math.max(3, r.magnet);
  else r.energy = Math.min(5, r.energy + 3);
}

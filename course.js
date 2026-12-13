import { barriers, ridgeLines } from "./ridge.js";
import { center } from "./mountain.js";
import { rockAt } from "./events.js";
import { starX } from "./slalom.js";
export const path = (d, side = 0) => center(d) + side * split(d);
export const active = (r, lane, at) => !lane || lane === r.choices[route(at)];
export const pickupX = (r, item) =>
  item.gate || !active(r, item.lane, item.at) ? item.x : starX(r, item);
export const forks = [395, 1130];
export const obstacles = [
  [155, 0],
  [278, -2],
  [368, 2.65],
  [492, 0, false, 1],
  [570, 1.8, true, -1],
  [786, 1, true],
  [965, -1],
  [1082, 2.55],
  [1230, 0, true, -1],
  [1290, -2, false, 1],
  [1480, 0],
  [1600, 2, true],
  ...barriers,
];
export const hazards = [...obstacles, [rockAt]];
export const clamp = (x, m = 0, M = 1) => Math.min(M, Math.max(m, x));
export const branchLength = 210;
// Ease out to two independent roads, hold the gap, then merge tangentially.
export function split(d) {
  for (const f of forks) {
    const u = Math.min(d - f, f + branchLength - d);
    if (u > 0) {
      const t = clamp(u / 72);
      return 17 * t * t * (3 - 2 * t);
    }
  }
  return 0;
}
export function route(d) {
  return forks.findIndex((f) => d >= f && d < f + branchLength);
}
// Each trail describes a line through the road, not a random spawn.
const trails = [
  [32, 0, 0],
  [90, 0, 2.3],
  [185, 2.3, -1.4],
  [290, 1.5, 0],
  [338, -1.7, -2.25],
  [426, -1, -2, -1],
  [468, -1.7, 0.85, -1],
  [526, 0.85, -2.65, -1],
  [610, 0, 2],
  [687, 2, -2.4],
  [800, -2, 1.5],
  [890, 2, 1],
  [939, 1, 2.2],
  [1000, 1, -2],
  [1075, -2, 0],
  [1161, 0, -2, -1],
  [1200, -2, -2.7, -1],
  [1265, 1.55, 2.35, -1],
  [1350, -1, -2],
  [1394, -1.45, -2.3],
  [1440, 2, 2],
  [1520, 2, -2],
  [1610, -2, 0],
  ...ridgeLines,
  [2200, -2.5, 0],
  [2470, -2.4, 0],
];
export const rewards = trails.flatMap(([start, x, end, lane]) =>
  Array.from({ length: 5 }, (_, i) => ({
    at: start + i * 10,
    x: x + ((end - x) * i) / 4,
    lane,
  })),
);
for (const [at, x, lane] of [
  [225, -1.5],
  [455, 2.3, 1],
  [528, -1.85, 1],
  [670, 2],
  [875, 2],
  [1180, 1.9, 1],
  [1245, -1.85, 1],
  [1410, -2],
  [1680, 0],
  [1840, 2.4],
  [2090, 2.4],
  [2250, 0],
  [2525, 0],
]) {
  rewards.push({ at, x, lane, gate: true });
}
rewards.sort((a, b) => a.at - b.at);

export const obstacleX = ([at, x, odd], t) =>
  odd ? clamp(x + Math.sin(t * 1.65 + at) * 1.65, -2.9, 2.9) : x;

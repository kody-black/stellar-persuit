import { quiet } from "../world/route-length.js";
// Points, meteor charge and sprint energy are resolved in one transaction.
const table = {
  star: [100, 2, 1],
  gate: [250, 16],
  portal: [120, 8],
  course: [750, 16],
  wind: [90, 6],
  comet: [500, 18],
  jump: [300, 14],
  double: [800, 25],
  carve: [350, 25],
  vault: [220, 24],
  pass: [180, 20, 1],
  perfect: [250, 24],
  chain: [0, 0],
  badge: [500, 0],
};
export function reward(r, type) {
  let [points, charge, energy = 0] = table[type];
  if (type === "star") points += 25 * Math.min(8, r.combo - 1);
  if (type === "chain") {
    points = 100 * (r.streak - 1);
    r.chainBonus = points * (r.meteor ? 2 : 1);
    charge = 8 * (r.streak - 1);
  }
  if (type === "comet" && !r.comet.magnetic) energy = 3;
  r.energy = Math.min(5, r.energy + energy);
  r.score += points * (r.meteor && type !== "badge" ? 2 : 1);
  if (r.meteor) return;
  r.meter = Math.min(100, r.meter + charge);
}
// Resolve after all crossings in a step, so the activating move is paid once.
export const duration = 6;
export const impactCost = 200;
export function ignite(r, brake) {
  if (r.hit || brake || r.meteor || r.meter < 100 || r.d >= quiet) return;
  r.meter = 0;
  r.meteor = duration;
  r.bursts++;
}

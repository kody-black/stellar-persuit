import { reward } from "./rewards.js";
import { trick } from "./tricks.js";
import { center } from "../world/mountain.js";

// Signed planar curvature of the road, measured over a bicycle's lookahead.
export function curvature(d, road = center) {
  const left = road(d - 9),
    right = road(d + 9);
  const slope = (right - left) / 18;
  return (left + right - 2 * road(d)) / (81 * (1 + slope * slope) ** 1.5);
}
// Keep forks, teaching straights and the final approach free of speed changes.
export const bends = [340, 725, 1410, 1500].map((at) => ({
  at,
  side: Math.sign(curvature(at)),
}));
export function bendAt(d) {
  return bends.find(({ at }) => Math.abs(d - at) < 26);
}
export function lineLoss(r) {
  const bend = bendAt(r.d);
  if (!bend || r.height || r.vertical || r.v < 12) return 0;
  const outside = Math.max(0, Math.min(1, (1 - r.x * bend.side) / 4));
  const weight = Math.cos(((r.d - bend.at) * Math.PI) / 52) ** 2;
  return 5 * outside * weight * Math.min(1, Math.abs(curvature(r.d)) * 100);
}

// Hold a controlled inside line across a 16 m window, away from the rail.
export function carve(r, before, braking) {
  const bend = bendAt(r.d);
  if (!bend) return;
  const entry = bend.at - 8,
    exit = bend.at + 8;
  if (before < entry && r.d >= entry) r.carving = true;
  if (!r.carving) return;
  const offset = r.x * bend.side;
  if (
    offset < 1 ||
    offset > 2.85 ||
    r.height ||
    r.vertical ||
    r.hit ||
    braking ||
    r.v < 18
  )
    r.carving = false;
  if (before < exit && r.d >= exit && r.carving) {
    r.carving = false;
    trick(r, "压弯");
    r.carves++;
    reward(r, "carve");
    r.boost = Math.max(1.6, r.boost);
    r.carveFlash = 1;
  }
}

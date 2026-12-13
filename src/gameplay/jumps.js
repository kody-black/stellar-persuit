import { barriers } from "../world/ridge.js";
import { reward } from "./rewards.js";
import { touchdown } from "./tricks.js";
// The launch strip ends at "at". Pairs share a landing bonus.
export const jumps = [
  { at: 242, x: -1.4 },
  { at: 448, x: -1.7, lane: -1, pair: 1 },
  { at: 510, x: 0.85, lane: -1, pair: 2 },
  { at: 746, x: -2.1 },
  { at: 1105, x: 0 },
  { at: 1186, x: -1.4, lane: -1, pair: 1 },
  { at: 1262, x: 1.55, lane: -1, pair: 2 },
  { at: 1510, x: 1.95, pair: 1 },
  { at: 1557, x: -1.9, pair: 2 },
  { at: 1976, x: -2.1, bridge: true },
  ...barriers
    .filter((_, i) => [1, 2, 4, 5, 7, 9, 11].includes(i))
    .map(([at, x]) => ({ at: at - 16, x: Math.sign(x) * 1.9, vault: true })),
];
export function airtime(r, dt) {
  if (!r.height && !r.vertical) return;
  r.height += r.vertical * dt - 4.905 * dt * dt;
  r.vertical -= 9.81 * dt;
  if (r.height <= 0) {
    r.height = r.vertical = 0;
    touchdown(r);
    r.land = 0.32;
    r.freeLand = r.manual;
    r.doubleLand = false;
    if (r.manual) {
      r.manual = false;
      return;
    }
    r.jumps++;
    r.doubleLand = r.launch === 2 && r.paired;
    r.paired = r.launch === 1;
    r.launch = 0;
    reward(r, r.doubleLand ? "double" : "jump");
    if (r.doubleLand) r.boost = Math.max(1.5, r.boost);
  }
}

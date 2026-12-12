// The launch strip ends at "at". Every strip is on a single road.
export const jumps = [
  { at: 242, x: -1.4 },
  { at: 746, x: -2.1 },
  { at: 1105, x: 0 },
  { at: 1557, x: -1.9 },
];
export function airtime(r, dt) {
  if (!r.height && !r.vertical) return;
  r.height += r.vertical * dt - 4.905 * dt * dt;
  r.vertical -= 9.81 * dt;
  if (r.height <= 0) {
    r.height = r.vertical = 0;
    r.land = 0.32;
    r.jumps++;
    r.score += 300;
  }
}

export const finish = 1800,
  forks = [395, 1130];
export const obstacles = [
  [155, 0],
  [278, -2],
  [492, 0, false, 1],
  [544, 1.8, true, -1],
  [786, 1, true],
  [965, -1],
  [1230, 0, true, -1],
  [1290, -2, false, 1],
  [1480, 0],
  [1600, 2, true],
];
export const clamp = (x, m = 0, M = 1) => Math.min(M, Math.max(m, x));
export function split(d) {
  for (const f of forks)
    if (d > f && d < f + 210)
      return 6 * Math.sin(Math.PI * clamp((d - f) / 210)) ** 2;
  return 0;
}
export function route(d) {
  return forks.findIndex((f) => d >= f && d < f + 210);
}
export function reset() {
  return { d: 0, x: 0, v: 0, lean: 0, hit: 0, choices: [] };
}
export function tick(r, input, dt) {
  if (r.d >= finish) return;
  dt = clamp(dt, 0, 0.1);
  r.hit = Math.max(0, r.hit - dt);
  r.v = clamp(r.v + dt * (input.brake ? -17 : input.pedal ? 6 : -2), 0, 16);
  r.lean += (input.turn - r.lean) * (1 - Math.exp(-10 * dt));
  r.x = clamp(r.x + r.lean * dt * Math.min(6, r.v), -3.5, 3.5);
  const before = r.d;
  r.d = Math.min(finish, r.d + r.v * dt);
  for (const f of forks)
    if (before < f && r.d >= f) r.choices.push(r.x < 0 ? -1 : 1);
  for (const [at, x, odd, lane] of obstacles) {
    if (lane && lane !== r.choices[route(at)]) continue;
    if (before < at && r.d >= at && Math.abs(x - r.x) < (odd ? 1.22 : 1.55)) {
      r.v *= 0.23;
      r.hit = 1.1;
    }
  }
  if (r.d === finish) r.v = 0;
}

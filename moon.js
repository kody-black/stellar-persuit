export const entry = 1624,
  exit = 1728,
  moon = 1676;
export function offset(d) {
  return d <= entry || d >= exit
    ? 0
    : 11 * Math.sin((Math.PI * (d - entry)) / (exit - entry)) ** 2;
}
export function onMain(r, d) {
  return !r.secret || d <= entry || d >= exit;
}
export function discover(r, before) {
  if (before < entry && r.d >= entry && r.x >= 2.65) {
    r.secret = true;
    r.score += 400;
  }
  if (r.secret && before < moon && r.d >= moon && Math.abs(r.x) <= 1.6) {
    r.moon = true;
    r.score += 1250;
    r.boost = Math.max(2, r.boost);
  }
}

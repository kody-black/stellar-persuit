// Physical deck, reflective railing and tyre limits follow one profile.
export function inset(d, side) {
  if (side !== -1 || d <= 2240 || d >= 2310) return 0;
  const u = Math.min(1, (d - 2240) / 22, (2310 - d) / 22);
  return 2.85 * u * u * (3 - 2 * u);
}
export function edge(d, side) {
  return side * (3.5 - inset(d, side));
}
export const breach = { start: 1986, end: 1995, lip: -0.55 };
export const overGap = (d) => d >= breach.start && d < breach.end;

// Keep the generated run pure data so checkpoint snapshots retain the layout.
export const stages = [
  [0, "雾松山谷"],
  [350, "暴雨山林"],
  [610, "落石坡"],
  [920, "峡谷悬桥"],
  [1120, "暮光风场"],
  [1390, "蓝调高地"],
  [1720, "云海速降"],
  [1920, "星河长桥"],
  [2160, "月影山脊"],
  [2480, "星空隧道"],
  [2600, "云海天路"],
  [2880, "月影绝壁"],
  [3100, "星光冲顶"],
  [3300, "观星峰"],
];
export function stage(d) {
  return stages.findLast(([start]) => d >= start)[1];
}
export function patterns(
  seed,
  mirror,
  events = [
    [314, "water", -1.85, 1.5],
    [690, "slide", 1.55, 1.13],
    [858, "log", -2.1, 1.72],
    [1038, "gravel", 2.55, 1.3],
    [1420, "log", 2.1, 1.72],
  ],
) {
  return events
    .slice()
    .sort((a, b) => a[0] - b[0])
    .map(([at, kind, x, width]) => ({ at, kind, x, width }));
}
export const stops = [300, 910, 1360, 1720, 2470, 2900];
export const safeDistance = 300;
export function recover(r) {
  if (!r.strikes) {
    r.safeFrom = r.d;
    return;
  }
  if (r.d - r.safeFrom >= safeDistance) {
    r.safeFrom = r.d;
    r.strikes--;
  }
}
export function damage(r) {
  if (r.hit || r.failed) return false;
  if (r.d >= 350) {
    r.safeFrom = r.d;
    if (++r.strikes === 3) r.failed = true;
  }
  return true;
}
// The slide settles on the visible impact line before contact.
export function lateral(p, d) {
  if (p.kind !== "slide") return p.x;
  const u = Math.max(0, Math.min(1, (p.at - d - 8) / 62));
  return p.x + Math.sign(p.x) * u * u * 6;
}
// Bend only the approach stars, leaving a clean exit between combinations.
export function safeLine(item, pieces) {
  if (item.gate || item.lane) return item;
  const p = pieces.find((p) => p.at >= item.at && p.at - item.at <= 38);
  if (!p) return item;
  const t = Math.min(1, (38 - (p.at - item.at)) / 24);
  return { ...item, x: item.x * (1 - t) - Math.sign(p.x) * 2 * t };
}

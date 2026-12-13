// Keep the generated run pure data so checkpoint snapshots retain the layout.
export const stages = [
  [0, "雾松山谷"],
  [350, "暴雨山林"],
  [610, "落石坡"],
  [920, "峡谷悬桥"],
  [1120, "暮光风场"],
  [1390, "蓝调高地"],
  [1720, "银杉速降"],
  [1920, "星河长桥"],
  [2160, "月影山脊"],
  [2470, "观星峰"],
];
export function stage(d) {
  return stages.findLast(([start]) => d >= start)[1];
}
export function patterns(seed, mirror, events = []) {
  return events
    .slice()
    .sort((a, b) => a[0] - b[0])
    .map(([at, kind, x, width]) => ({ at, kind, x, width }));
}

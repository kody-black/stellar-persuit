// Distance and elevation in metres. Half-cosines meet at level crests.
const profile = [
  [0, 0],
  [140, 4],
  [325, 20],
  [545, -5],
  [720, 12],
  [920, -10],
  [1090, 8],
  [1285, -14],
  [1450, 5],
  [1585, -5],
  [1750, 16],
  [1950, -8],
  [2110, 9],
  [2270, -7],
  [2420, 8],
  [2590, 25],
  [2800, 0],
  [2970, 18],
  [3130, 1],
  [3320, 23],
  [3450, 28],
];
export function elevation(d) {
  if (d <= 0) return 0;
  for (let i = 1; i < profile.length; i++) {
    const [end, h] = profile[i];
    if (d > end) continue;
    const [start, y] = profile[i - 1];
    return (
      y +
      (h - y) * 0.5 * (1 - Math.cos((Math.PI * (d - start)) / (end - start)))
    );
  }
  return profile.at(-1)[1];
}
export const grade = (d) => (elevation(d + 1) - elevation(d - 1)) / 2;
export const center = (d) =>
  11 * Math.sin(d * 0.024) +
  13 * Math.sin(d * 0.009) +
  3.4 * Math.sin(d * 0.041);

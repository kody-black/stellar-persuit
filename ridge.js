// Signed centre of each striped barrier. The opposite side is always open.
export const barriers = [
  [1810, -1.2],
  [1940, 1.2],
  [2060, -1.2],
  [2170, 1.2],
  [2330, -1.2],
  [2440, 1.2],
  [2680, -1.2],
  [2790, 1.2],
  [2980, -1.2],
  [3070, 1.2],
  [3160, -1.2],
  [3250, 1.2],
];
export const barrierScale = (at) =>
  barriers.some(([d]) => d === at) ? 1.72 : 1;
export const ridgeLines = barriers.map(([at, x]) => [
  at - 45,
  -Math.sign(x) * 1.8,
  -Math.sign(x) * 2.5,
]);
export const limit = 3;
// Freeze the entry state, including splits and per-run awards. Retry time still counts.
export function retryPass(entry, failed) {
  if (!entry || !failed.failed) throw new Error("No failed summit attempt");
  return {
    ...structuredClone(entry),
    elapsed: failed.elapsed,
    strikes: 0,
    safeFrom: entry.d,
    hit: 0,
  };
}

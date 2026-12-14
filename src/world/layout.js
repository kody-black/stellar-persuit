// Six permutations per block. Block zero is the original replay format.
export const ordersCount = 6;
export const seedCount = ordersCount * (1 + 128);
export function layout(seed) {
  const bits = Math.floor(seed / ordersCount) - 1;
  return { order: seed % ordersCount, bits };
}

// Five-star sections keep their timing. Each pair has the same lateral travel.
const trails = [
  [-1.8, -0.9, 0, 0.9, 1.8],
  [0, 0.9, 1.8, 0.9, 0],
];
export function trail(item, bits) {
  if (bits < 0 || item.gate || item.lane) return item;
  for (const start of [290, 890, 1350]) {
    const i = (item.at - start) / 10;
    if (i >= 0 && i < 5 && Number.isInteger(i)) {
      const type = (bits & 1) ^ Number(start === 890);
      const side = (bits & 2 ? -1 : 1) * (start === 1350 ? -1 : 1);
      return { ...item, x: side * trails[type][i] };
    }
  }
  return item;
}

// Match the gate to the clear side of the following obstacle.
export function eventLine(item, bits) {
  if (bits < 0) return item;
  if (item.at === 1410 && item.gate && bits & 4) return { ...item, x: -item.x };
  if (item.at === 670 && item.gate) return { ...item, x: bits & 16 ? 2 : -2 };
  if (item.at >= 1000 && item.at <= 1040 && bits & 8)
    return { ...item, x: -item.x };
  return item;
}

// Flip whole ridge sequences together, including vault ramps and star trails.
export function ridgeSide(at, bits) {
  if (bits < 0 || at < 2635 || at > 3250) return 1;
  return bits & (at < 2900 ? 32 : 64) ? -1 : 1;
}
export function ridgeItem(item, bits) {
  return ridgeSide(item.at, bits) < 0 ? { ...item, x: -item.x } : item;
}

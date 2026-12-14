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
  for (const start of [290, 890, 1520]) {
    const i = (item.at - start) / 10;
    if (i >= 0 && i < 5 && Number.isInteger(i)) {
      const type = (bits & 1) ^ Number(start === 890);
      const side = (bits & 2 ? -1 : 1) * (start === 1520 ? -1 : 1);
      return { ...item, x: side * trails[type][i] };
    }
  }
  return item;
}

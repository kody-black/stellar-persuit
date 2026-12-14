// Six permutations per block. Block zero is the original replay format.
export const ordersCount = 6;
export const seedCount = ordersCount * (1 + 128);
export function layout(seed) {
  const bits = Math.floor(seed / ordersCount) - 1;
  return { order: seed % ordersCount, bits };
}

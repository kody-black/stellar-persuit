export function advance(dt, step) {
  let remaining = Math.min(dt, 0.25);
  while (remaining > 1e-9) {
    const h = Math.min(remaining, 1 / 60);
    step(h);
    remaining -= h;
  }
}

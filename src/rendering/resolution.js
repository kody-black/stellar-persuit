// Lower resolution quickly under sustained pressure. Require substantially more
// headroom before recovering, so a steady 30 Hz screen stays at one scale.
export function resolution() {
  const levels = [1, 0.86, 0.74];
  let level = 0,
    slow = 0,
    fast = 0;
  return (dt) => {
    if (dt <= 0 || dt >= 0.25) {
      slow = fast = 0;
      return levels[level];
    }
    slow = Math.max(0, slow + (dt > 1 / 27 ? 1 : -2));
    fast = Math.max(0, fast + (dt < 1 / 48 ? 1 : -5));
    if (slow >= 32 || fast >= 240) {
      level = Math.max(
        0,
        Math.min(levels.length - 1, level + (slow >= 32 ? 1 : -1)),
      );
      slow = fast = 0;
    }
    return levels[level];
  };
}

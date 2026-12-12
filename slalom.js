// Each course alternates sides. Leave room to change direction at sprint speed.
export const flags = [104, 155, 206, 818, 864, 910, 1618, 1662, 1706];
export function flagX(i, mirror) {
  return (i % 2 ? 1 : -1) * mirror * (i === 1 ? 2.64 : 1.68);
}
export function slalom(r, before) {
  const i = r.flag;
  if (!(before < flags[i] && r.d >= flags[i])) return;
  r.flag++;
  if (r.secret) return;
  if (i % 3 === 0) r.chain = 0;
  const inside = Math.abs(r.x - flagX(i, r.mirror)) <= 1.08;
  r.flagFlash = 0.68;
  r.flagHit = inside;
  if (!inside) return;
  r.chain++;
  r.score += 120;
  if (r.chain === 3) {
    r.courses++;
    r.magnet = 4;
    r.score += 750;
  }
}
export function direction(r) {
  if (r.magnet > 3) return "全中 +750 · 磁吸";
  if (r.flagFlash && !r.flagHit) return "错过星门";
  const i = r.flag;
  if (flags[i] - r.d < 64) {
    const dx = flagX(i, r.mirror) - r.x;
    const label = "紫门 " + (i % 3 ? r.chain : 0) + "/3 · 全中磁吸";
    return dx < -1.08 ? "← " + label : dx > 1.08 ? label + " →" : "✦ " + label;
  }
  return r.flagFlash ? "穿门 +120" : "";
}
export function starX(r, { x, at }) {
  if (!r.magnet) return x;
  const pull = Math.max(0, Math.min(1, 1 - (at - r.d) / 16, r.magnet * 8));
  return x + (r.x - x) * pull * pull;
}

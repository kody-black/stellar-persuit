import { reward } from "../gameplay/rewards.js";
// Each course alternates sides. Leave room to change direction at sprint speed.
export const flags = [104, 155, 206, 818, 864, 910, 1618, 1662, 1706];
export function flagX(i, mirror) {
  return (i % 2 ? 1 : -1) * mirror * (i === 1 ? 2.64 : 1.68);
}
export function slalom(r, before) {
  const i = r.flag;
  if (!(before < flags[i] && r.d >= flags[i])) return;
  r.flag++;
  if (i % 3 === 0) r.chain = 0;
  const inside = Math.abs(r.x - flagX(i, r.mirror)) <= 1.08;
  r.flagFlash = 0.68;
  r.flagHit = inside;
  if (!inside) return;
  r.chain++;
  reward(r, "portal");
  if (r.chain === 3) {
    r.courses++;
    r.magnet = 4;
    reward(r, "course");
  }
}
export function starX(r, { x, at }) {
  const attraction = Math.max(r.magnet, r.meteor || 0);
  if (!attraction) return x;
  const pull = Math.max(0, Math.min(1, 1 - (at - r.d) / 16, attraction * 8));
  return x + (r.x - x) * pull * pull;
}

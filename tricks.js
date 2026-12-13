import { reward } from "./rewards.js";
// Consecutive distinct moves extend a short chain. Only crossings and landings qualify.
export function trick(r, name) {
  r.streak = r.chainTime && r.move !== name ? Math.min(5, r.streak + 1) : 1;
  r.topStreak = Math.max(r.topStreak, r.streak);
  r.chainTime = 4;
  r.move = name;
  r.spark = 0.48;
  reward(r, "chain");
}
export function breakChain(r) {
  r.chainTime = r.streak = r.spark = 0;
  r.precision = false;
}
export function landingWindow(r) {
  return (
    (!r.manual || r.vault) &&
    r.vertical < 0 &&
    r.height <= 1.32 &&
    !r.hit &&
    !r.attempted
  );
}
export function brace(r) {
  if (!r.height || r.attempted) return;
  r.precision = landingWindow(r);
  r.attempted = true;
}
export function touchdown(r) {
  r.perfect = r.precision && !r.hit && r.v >= 12 && (!r.manual || r.vault);
  if (r.perfect) {
    r.precise++;
    r.v = Math.min(36, r.v + 2.5);
    reward(r, "perfect");
    r.boost = Math.max(r.boost, 1.15);
    trick(r, "精准落地");
  }
  r.attempted = r.precision = r.vault = false;
}

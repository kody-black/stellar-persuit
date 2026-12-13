import { summit } from "./route-length.js";
export const checkpoints = [460, 980, 1500, summit];
export function clock(seconds) {
  const ticks = Math.round(seconds * 100);
  return (
    Math.floor(ticks / 6000) +
    ":" +
    String(Math.floor(ticks / 100) % 60).padStart(2, "0") +
    "." +
    String(ticks % 100).padStart(2, "0")
  );
}
export function recordSplit(r, before) {
  const at = checkpoints[r.splits.length];
  if (before < at && r.d >= at) r.splits.push(r.elapsed - (r.d - at) / r.v);
}
const key = (mirror, seed = 0) => "stellar-time-v17-" + mirror + "-" + seed;
export function bestRun(mirror, seed = 0) {
  try {
    const a = JSON.parse(localStorage.getItem(key(mirror, seed)));
    if (
      Array.isArray(a) &&
      a.length === checkpoints.length &&
      a.every((v, i) => Number.isFinite(v) && v > (a[i - 1] ?? 0))
    )
      return a;
  } catch {}
  return null;
}
export function compare(seconds, reference) {
  if (!reference) return "";
  const diff = Math.round(seconds * 100) - Math.round(reference * 100);
  return diff === 0
    ? "持平"
    : (diff < 0 ? "快 " : "慢 ") + (Math.abs(diff) / 100).toFixed(2) + " 秒";
}
export function finishTime(r, best) {
  if (r.splits.length !== checkpoints.length) return "";
  const time = r.splits.at(-1);
  if (!best || time < best.at(-1)) {
    try {
      localStorage.setItem(key(r.mirror, r.seed), JSON.stringify(r.splits));
    } catch {
      return clock(time);
    }
    return (
      clock(time) +
      " · 个人最快" +
      (best ? "  " + compare(time, best.at(-1)) : "")
    );
  }
  return clock(time) + " · " + compare(time, best.at(-1));
}

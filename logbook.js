import { clock } from "./pace.js";
export function today(date = new Date()) {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  );
  const n = (((day * 5) % 12) + 12) % 12;
  return { day, seed: n % 6, mirror: n < 6 ? 1 : -1 };
}
const key = "stellar-log-v15";
export function logbook() {
  const empty = { rides: 0, score: 0, combo: 0, landings: 0 };
  let data = empty;
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (
      old &&
      Object.keys(empty).every(
        (k) => Number.isSafeInteger(old[k]) && old[k] >= 0,
      )
    )
      data = old;
  } catch {}
  let temporary = false;
  return {
    finish(r, daily) {
      if (r.d !== 1800) return "";
      data.rides++;
      data.combo = Math.max(data.combo, r.best);
      data.score = Math.max(data.score, r.score);
      data.landings += r.precise;
      if (daily) {
        data.fastest =
          data.day === daily.day && data.fastest > 0
            ? Math.min(data.fastest, r.elapsed)
            : r.elapsed;
        data.day = daily.day;
      }
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        temporary = true;
      }
      return daily ? "每日星途 · 今日最佳 " + clock(data.fastest) : "";
    },
    summary() {
      return [
        (temporary ? "本次会话 · " : "") +
          data.rides +
          " 次完赛 · " +
          (data.rides * 1.8).toFixed(1) +
          " km · " +
          data.landings +
          " 次精准落地",
        "最高 " +
          data.score +
          " 分 · " +
          data.combo +
          " 连击" +
          (data.day === today().day ? " · 今日 " + clock(data.fastest) : ""),
      ];
    },
  };
}

import { maxSteps, maxBytes, version } from "../gameplay/rules.js";
export const endpoint =
  "https://stellar-persuit-d2frxw6of236b868-1309831678.ap-shanghai.app.tcloudbase.com/stellar-rank";
const key = "stellar-ranking-v1";
export function identity() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (/^[a-f0-9]{64}$/.test(data?.token)) return data;
  } catch {}
  return {};
}
export function remember(data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function createToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
export function recorder() {
  let frames = [],
    count = 0;
  return {
    reset() {
      frames = [];
      count = 0;
    },
    step(a, dt) {
      if (++count > maxSteps) return;
      const mask =
        +!!a.pedal |
        (+!!a.brake << 1) |
        (+!!a.boost << 2) |
        (+!!a.jump << 3) |
        (+!!a.auto << 4);
      const last = frames.at(-1);
      if (
        last &&
        last[0] === dt &&
        last[1] === a.turn &&
        last[2] === mask &&
        last[3] === a.level
      )
        last[4]++;
      else frames.push([dt, a.turn, mask, a.level, 1]);
    },
    finish(r) {
      if (count > maxSteps) return null;
      return {
        version,
        seed: r.seed,
        mirror: r.mirror,
        frames,
        score: r.score,
        cs: Math.round(r.elapsed * 100),
      };
    },
  };
}
export async function request(data) {
  const body = JSON.stringify(data);
  if (body.length > maxBytes - 64) throw Error("long");
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const value = await res.json();
    if (value.error) throw Error(value.error);
    if (!res.ok || !Array.isArray(value.rows)) throw Error("offline");
    return value.rows;
  } finally {
    clearTimeout(timer);
  }
}

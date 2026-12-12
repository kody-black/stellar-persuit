import { reward } from "./rewards.js";
// A second set rewards taking the valley route and riding close to obstacles.
const sets = [
  [
    ["best", 8, "连击"],
    ["courses", 1, "全中"],
    ["jumps", 2, "跳跃"],
  ],
  [
    ["gates", 3, "风门"],
    ["courses", 2, "全中"],
    ["passes", 2, "擦身"],
  ],
];
const goals = (r) => sets[r.mirror === 1 ? 0 : 1];
export function objectives(r) {
  return goals(r)
    .map(
      ([key, n, name]) =>
        (r[key] >= n ? "✦ " : "◇ ") +
        name +
        " " +
        Math.min(n, r[key]) +
        "/" +
        n,
    )
    .join("   ");
}
export function award(r, dt) {
  r.notice = Math.max(0, r.notice - dt);
  for (const [key, n, name] of goals(r)) {
    if (r[key] < n || r.badges.includes(key)) continue;
    r.badges.push(key);
    r.notice = 1.6;
    r.medal = "✦ " + name + " +500";
    reward(r, "badge");
  }
}

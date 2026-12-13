import { windOffset } from "./weather.js";
import { forks } from "./course.js";
import { gusts } from "./events.js";

// Reserve the road view for choices that cannot be read from the scenery.
export function guidance(r, touch) {
  if (r.strikes && r.hit)
    return r.strikes === 2 ? "再撞一次需重试" : "还能承受一次碰撞";
  if (r.d > 1125 && r.d < 1280)
    return windOffset(r.d + 5) < windOffset(r.d) ? "横风 ←" : "横风 →";
  const fork = forks.find((f) => f > r.d && f - r.d <= 52);
  if (fork) return r.x < 0 ? "← 双跳得分 · 风门 →" : "← 双跳 · 风门提速 →";
  if (r.d > 978 && r.d < gusts.at(-1)) return "跟随青色风带";
  if (!touch && !r.v && !r.elapsed) return "按住 W 或鼠标前进";
  return "";
}

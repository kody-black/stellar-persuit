import { windOffset } from "../world/weather.js";
import { forks } from "../world/course.js";
import { gusts } from "../world/events.js";

// Reserve the road view for choices that cannot be read from the scenery.
export function guidance(r, touch) {
  if (r.d > 1125 && r.d < 1280)
    return windOffset(r.d + 5, r.gustSide) < windOffset(r.d, r.gustSide)
      ? "横风 ←"
      : "横风 →";
  const fork = forks.find((f) => f > r.d && f - r.d <= 52);
  if (fork) return "← 双跳 · 风门 →";
  if (r.d > 978 && r.d < gusts.at(-1)) return "跟随青色风带";
  if (!touch && !r.v && !r.elapsed) return "按住 W 前进";
  return "";
}

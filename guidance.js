import { entry, exit, moon } from "./moon.js";
import { forecast } from "./events.js";
import { bendAt } from "./corners.js";
import { direction } from "./slalom.js";
import { jumps } from "./jumps.js";
import { forks, route } from "./ride.js";

// One instruction at a time. Time-sensitive controls precede score feedback.
export function guidance(r, touch, ready, slope) {
  const d = r.d,
    side = r.choices[route(d)];
  if (r.hit) return "碰撞减速";
  if (d > 1580 && d < entry) return "金线尽头 · 靠最右 →";
  if (r.secret && d < exit)
    return d < moon
      ? "发现月径 +400 · 穿过金环"
      : r.moon
        ? "揽月 +1250 · 冲刺"
        : "月径 · 即将汇合";
  if (ready) return touch ? "点按落地" : "按 J 落地";
  if (r.land && r.perfect)
    return r.doubleLand ? "双跳 +800 · 精准 +250" : "精准落地 +250 · 提速";
  if (r.clearFlash) return "飞跃障碍 +220";
  if (r.close) return "擦身而过 +180";
  if (r.vertical || r.height) return r.precision ? "落地已锁定" : "腾空";
  if (r.land)
    return r.freeLand
      ? "平稳落地"
      : r.doubleLand
        ? "双跳落地 +800 · 加速"
        : "落地 +300";
  if (r.carveFlash) return "完美压弯 +350 · 提速";
  if (r.carving) return "保持内线";
  if (d > 125 && d < 155 && Math.abs(r.x) < 1.55)
    return touch ? "跳跃越障或绕行" : "按 J 跳跃或绕行";
  if (d > 278 && d < 340 && forecast(r)) return forecast(r);
  const bend = bendAt(d);
  if (bend && d < bend.at + 10 && r.v > 12)
    return bend.side < 0 ? "← 左弯 · 靠左保速" : "右弯 · 靠右保速 →";
  const event = forecast(r) || direction(r);
  if (event) return event;
  const ramp = jumps.find(
    (p) =>
      p.at > d &&
      p.at - d < 56 &&
      (!p.lane || r.choices[route(p.at)] === p.lane),
  );
  if (ramp)
    return Math.abs(ramp.x - r.x) < 1.24
      ? "金色跳台"
      : ramp.x < r.x
        ? "← 跳台"
        : "跳台 →";
  if (forks.some((f) => f > d && f - d < 95))
    return r.x < 0 ? "← 山道双跳 · 风门 →" : "← 双跳 · 谷道风门 →";
  if (side) return side < 0 ? "左线 · 连续跳台" : "右线 · 交替风门";
  if (!r.v) return touch ? "松开刹车继续" : "按住 W 或鼠标前进";
  return slope < -0.11 ? "下坡 · 顺势加速" : "";
}

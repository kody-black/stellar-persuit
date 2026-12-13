import { pass } from "./route-length.js";
import { limit } from "./ridge.js";
import { quiet } from "./route-length.js";
import { duration } from "./rewards.js";
import { guidance } from "./guidance.js";

import { names, segment } from "./journey.js";
import { clock, compare } from "./pace.js";
import { hud, trails } from "./feedback.js";
import { finish } from "./ride.js";
const $ = (s) => document.querySelector(s);
export function rideHud(r, touch, auto, ctx, reference) {
  const d = r.d;
  hud(r, touch, auto);
  const meter = $("#meteor");
  meter.hidden = d >= quiet && !r.meteor;
  meter.classList.toggle("active", !!r.meteor);
  meter.firstElementChild.textContent = r.meteor ? "流星 ×2" : "流星";
  meter.style.setProperty(
    "--progress",
    (r.meteor ? (r.meteor / duration) * 100 : r.meter) + "%",
  );
  $("#streak").textContent =
    !r.notice && r.chainTime && r.streak > 1
      ? r.move + " ×" + r.streak + (r.streak > 1 ? " · +" + r.chainBonus : "")
      : "";

  $("#medal").textContent = r.notice ? r.medal : "";
  trails(ctx, r);
  const count = r.splits.length;
  $("#area").textContent =
    names[segment(r.course, d)?.kind] ??
    [
      "雾松山谷",
      "暮光风场",
      "蓝调高地",
      d < 1720
        ? "星光山口"
        : d < 1920
          ? "银杉速降"
          : d < 2160
            ? "星河长桥"
            : d < 2500
              ? "月影山脊"
              : "观星峰",
    ][count];
  if (d >= pass && d < 2450)
    $("#area").textContent +=
      "  " + "◆".repeat(limit - r.strikes) + "◇".repeat(r.strikes);
  const lastSplit = r.splits.at(-1);
  const splitVisible = count && r.elapsed - lastSplit < 3.5;
  $("#timer").textContent = splitVisible
    ? "第 " + count + " 段 · " + clock(lastSplit)
    : clock(r.elapsed);
  $("#delta").textContent = splitVisible
    ? compare(lastSplit, reference?.[count - 1])
    : "";
  $("progress").value = d;
  $("#distance").textContent =
    Math.round(r.v * 3.6) + " km/h · " + Math.ceil(finish - d) + " m";
  const prompt = $("aside"),
    message = guidance(r, touch);
  if (prompt.textContent !== message) prompt.textContent = message;
}

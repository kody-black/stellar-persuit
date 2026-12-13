import { stage } from "../world/stages.js";
import { quiet, kmh, remaining } from "../world/route-length.js";
import { duration } from "../gameplay/rewards.js";
import { guidance } from "./guidance.js";

import { names, segment } from "../world/journey.js";
import { clock, compare } from "../gameplay/pace.js";
import { hud, trails } from "./feedback.js";

const $ = (s) => document.querySelector(s);
export function rideHud(r, touch, auto, ctx, reference) {
  const d = r.d;
  hud(r, touch, auto);
  const meter = $("#meteor");
  meter.hidden = d >= quiet && !r.meteor;
  meter.classList.toggle("active", !!r.meteor);
  meter.style.setProperty(
    "--progress",
    (r.meteor ? (r.meteor / duration) * 100 : r.meter) + "%",
  );
  $("#streak").textContent =
    !r.notice && r.chainTime && r.streak > 1
      ? r.move + " · " + r.streak + " 连技"
      : "";

  $("#medal").textContent = r.notice ? r.medal : "";
  trails(ctx, r);
  const count = r.splits.length;
  $("#area").textContent = names[segment(r.course, d)?.kind] ?? stage(d);
  const lastSplit = r.splits.at(-1);
  const splitVisible = count && r.elapsed - lastSplit < 3.5;
  $("#timer").textContent = splitVisible
    ? "第 " + count + " 段 · " + clock(lastSplit)
    : clock(r.elapsed);
  $("#delta").textContent = splitVisible
    ? compare(lastSplit, reference?.[count - 1])
    : "";
  $("progress").value = d;
  $("#speed").textContent = kmh(r.v);
  $("#remaining").textContent = remaining(d);
  const prompt = $("aside"),
    message = guidance(r, touch);
  if (prompt.textContent !== message) prompt.textContent = message;
}

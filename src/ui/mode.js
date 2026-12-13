import { finishTime } from "../gameplay/pace.js";
import { objectives } from "../gameplay/badges.js";
import { results } from "./feedback.js";
const $ = (s) => document.querySelector(s);
export function showMode(mode, r, reference, renderer, touch) {
  document.body.classList.remove("revealing");
  if (mode !== "end") {
    renderer.domElement.style.opacity = "";
    $("#sky").style.removeProperty("--lift");
  }
  if (mode === "end") {
    document.body.classList.add("revealing");
    results(r, finishTime(r, reference));
  } else $("#stats").textContent = mode === "pause" ? objectives(r) : "";
  if (mode === "ride") return;
  const end = mode === "end";
  $("h1").textContent = end ? "如约而至" : "旅途暂停";
  $("#eyebrow").textContent = end ? "GEMINIDS · 12.14" : "PAUSED";
  if (mode === "home") {
    $("h1").textContent = "追星之旅";
    $("#eyebrow").textContent = "GEMINIDS · 12.14";
    $("#tag").textContent = "骑过漫长的雨夜，追逐双子座流星雨。";
    $("#stats").textContent = "";
    $("#start span").textContent = "开始骑行";
    return;
  }
  $("#tag").textContent = end ? "" : touch ? "" : "Esc 继续";
  $("#start span").textContent = end ? "再骑一次" : "继续骑行";
}

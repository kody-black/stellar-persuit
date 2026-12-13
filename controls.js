import { point } from "./display.js";
import { clamp } from "./course.js";
export const touch =
  matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle("touch", touch);

export function controls(getRide, active, pause, play, retry) {
  const keys = new Set(),
    fingers = new Map();
  let queued = false,
    jumping = false;
  function clear() {
    keys.clear();
    queued = false;
    jumping = false;
    fingers.clear();
    document
      .querySelectorAll(".held")
      .forEach((el) => el.classList.remove("held"));
  }
  const down = (...codes) => codes.some((c) => keys.has(c));
  addEventListener("keydown", (e) => {
    if (
      !document.getElementById("sharing").hidden ||
      !document.getElementById("board").hidden ||
      !document.getElementById("options").hidden ||
      e.repeat
    )
      return;
    if (
      e.code === "KeyR" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      ["ride", "pause", "failed"].includes(document.body.dataset.mode)
    ) {
      retry();
      return;
    }
    if (e.code === "Escape") {
      if (active()) pause();
      else if (document.body.dataset.mode === "pause") play();
      return;
    }
    if (
      ["KeyW", "ArrowUp"].includes(e.code) &&
      ["home", "failed"].includes(document.body.dataset.mode)
    )
      play();
    if (!active()) return;
    keys.add(e.code);
    if (e.code === "KeyJ") jumping = true;
    if (e.code.startsWith("Shift")) queued = true;
    if (e.code === "Space") e.preventDefault();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  addEventListener("orientationchange", clear);
  addEventListener("pointerdown", (e) => {
    if (!active()) return;
    const button = e.target.closest("button");
    if (button && !button.dataset.action) return;
    const origin = point(e);
    const action = button?.dataset.action;
    if (action === "jump") jumping = true;
    if (action === "boost") queued = true;
    button?.classList.add("held");
    fingers.set(e.pointerId, {
      origin,
      action,
      button,
      start: getRide().x,
      delta: 0,
      swiped: false,
      touch: e.pointerType === "touch",
    });
    e.target.setPointerCapture(e.pointerId);
  });
  addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || f.action === "boost" || f.action === "jump") return;
    const { x, y } = point(e);
    const dx = x - f.origin.x,
      dy = y - f.origin.y;
    if (f.touch && !f.swiped && dy < -34 && -dy > Math.abs(dx) * 1.2) {
      queued = true;
      f.swiped = true;
    }
    if (f.action || f.swiped) return;
    const scale = Math.min(30, document.body.clientWidth / 18);
    f.delta = f.touch
      ? clamp(dx, (-3.5 - f.start) * scale, (3.5 - f.start) * scale)
      : clamp(dx, -85, 85);
    f.origin.x += dx - f.delta;
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    addEventListener(name, (e) => {
      const f = fingers.get(e.pointerId);
      fingers.delete(e.pointerId);
      if (
        f?.button &&
        ![...fingers.values()].some((o) => o.button === f.button)
      )
        f.button.classList.remove("held");
    });
  return {
    clear,
    read() {
      const boost = queued,
        jump = jumping;
      queued = false;
      jumping = false;
      // The most recently pressed thumb wins, so fingers can overlap through turns.
      let steer = 0,
        dragging = false;
      for (const f of fingers.values()) {
        if (f.action === "boost" || f.action === "jump") continue;
        if (f.action) {
          steer = f.action === "left" ? -1 : 1;
          continue;
        }
        dragging = true;
        const scale = Math.min(30, document.body.clientWidth / 18);
        steer = f.touch
          ? (f.start + f.delta / scale - getRide().x) * 1.65
          : f.delta / 85;
      }
      const key =
        Number(down("KeyD", "ArrowRight")) - Number(down("KeyA", "ArrowLeft"));
      return {
        boost,
        jump,
        turn: key || clamp(steer, -1, 1),
        pedal: touch || dragging || down("KeyW", "ArrowUp"),
        brake: down("KeyS", "ArrowDown", "Space"),
      };
    },
  };
}

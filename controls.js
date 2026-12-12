import { axis } from "./display.js";
import { clamp } from "./ride.js";
export const touch =
  matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle("touch", touch);

export function controls(getRide, active, pause, play) {
  const keys = new Set(),
    held = new Map();
  let drag = null;
  let queued = false;
  const down = (...codes) => codes.some((code) => keys.has(code));
  function clear() {
    keys.clear();
    queued = false;
    held.clear();
    drag = null;
    document
      .querySelectorAll(".held")
      .forEach((el) => el.classList.remove("held"));
  }
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (active()) pause();
      else if (document.body.dataset.mode === "pause") play();
      return;
    }
    if (
      ["KeyW", "ArrowUp"].includes(e.code) &&
      document.body.dataset.mode === "home"
    )
      play();
    if (active()) {
      keys.add(e.code);
      if (e.code.startsWith("Shift")) queued = true;
      if (e.code === "Space") e.preventDefault();
    }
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
    if (button) {
      if (!button.dataset.action) return;
      if (button.dataset.action === "boost") queued = true;
      button.classList.add("held");
      held.set(e.pointerId, button);
    } else {
      if (drag) return;
      drag = {
        id: e.pointerId,
        origin: axis(e),
        x: getRide().x,
        delta: 0,
        touch: e.pointerType === "touch",
      };
    }
    e.target.setPointerCapture(e.pointerId);
  });
  addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const scale = Math.min(38, document.body.clientWidth / 11);
    const delta = axis(e) - drag.origin;
    drag.delta = drag.touch
      ? clamp(delta, (-3.5 - drag.x) * scale, (3.5 - drag.x) * scale)
      : clamp(delta, -85, 85);
    drag.origin += delta - drag.delta;
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    addEventListener(name, (e) => {
      if (drag?.id === e.pointerId) drag = null;
      const el = held.get(e.pointerId);
      held.delete(e.pointerId);
      if (el && ![...held.values()].includes(el)) el.classList.remove("held");
    });
  const pressed = (name) => {
    for (const el of held.values()) if (el.dataset.action === name) return true;
    return false;
  };
  return {
    clear,
    read() {
      const boost = queued;
      queued = false;
      const steer =
        Number(down("KeyD", "ArrowRight") || pressed("right")) -
        Number(down("KeyA", "ArrowLeft") || pressed("left"));
      let turn = 0;
      if (drag)
        turn = drag.touch
          ? (drag.x +
              drag.delta / Math.min(38, document.body.clientWidth / 11) -
              getRide().x) *
            1.7
          : drag.delta / 85;
      return {
        boost,
        turn: steer || clamp(turn, -1, 1),
        pedal: touch || !!drag || down("KeyW", "ArrowUp"),
        brake: pressed("brake") || down("KeyS", "ArrowDown", "Space"),
      };
    },
  };
}

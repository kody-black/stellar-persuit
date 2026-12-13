import { route } from "../world/course.js";
export function diagnostics() {
  if (!new URLSearchParams(location.search).has("debug")) return;
  const panel = document.createElement("pre");
  panel.id = "diagnostics";
  panel.style.cssText =
    "position:absolute;z-index:99;right:3%;top:23%;background:#061328dc;color:#aff;padding:8px;pointer-events:none;font:12px monospace";
  document.body.append(panel);
  let start = performance.now(),
    frames = 0;
  return (r, renderer) => {
    frames++;
    const now = performance.now();
    if (now - start < 500) return;
    const { render, memory } = renderer.info;
    panel.textContent = [
      Math.round((1000 * frames) / (now - start)) +
        " FPS · " +
        renderer.getPixelRatio().toFixed(2) +
        "x",
      render.calls +
        " draws · " +
        memory.geometries +
        " geo · " +
        memory.textures +
        " tex",
      "seed " +
        r.seed +
        " · " +
        (r.choices[route(r.d)] || 0) +
        " · " +
        r.d.toFixed(1) +
        "m · x " +
        r.x.toFixed(2),
    ].join("\n");
    frames = 0;
    start = now;
  };
}

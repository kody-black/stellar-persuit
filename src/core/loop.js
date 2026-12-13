import { advance } from "./timing.js";

export function createFrame({ simulate, render, adapt, ready }) {
  let last = performance.now();
  let first = true;
  return (now) => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.25));
    last = now;
    adapt(dt);
    advance(dt, simulate);
    render();
    if (first) {
      first = false;
      requestAnimationFrame(ready);
    }
  };
}

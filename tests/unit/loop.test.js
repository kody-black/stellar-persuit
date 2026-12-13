import test from "node:test";
import assert from "node:assert/strict";
import { createFrame } from "../../src/core/loop.js";

test("long stalls are capped and readiness follows the first render only", (t) => {
  const events = [];
  const previous = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => events.push(callback);
  t.after(() => {
    if (previous) globalThis.requestAnimationFrame = previous;
    else delete globalThis.requestAnimationFrame;
  });
  const ready = () => {};
  const steps = [];
  const frame = createFrame({
    ready,
    adapt: (dt) => events.push(dt),
    simulate: (dt) => steps.push(dt),
    render: () => events.push("draw"),
  });
  const now = performance.now() + 2000;
  frame(now);
  frame(now);
  assert.deepEqual(events, [0.25, "draw", ready, 0, "draw"]);
  assert.equal(steps.length, 15);
  assert.ok(steps.every((dt) => dt <= 1 / 60));
});

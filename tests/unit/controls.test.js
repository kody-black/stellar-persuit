import assert from "node:assert/strict";
import test from "node:test";
test("thumb crossover, cancellation, boost and gesture release", async () => {
  const listeners = {};
  const listen = (type, fn) => (listeners[type] = fn);
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: true }),
    addEventListener: listen,
    document: {
      body: {
        classList: { toggle() {}, contains: () => false },
        clientWidth: 844,
      },
      addEventListener: listen,
      querySelectorAll: () => [],
    },
  });
  const { controls } = await import("../../src/input/controls.js");
  const input = controls(
    () => ({ x: 0 }),
    () => true,
    () => {},
    () => {},
  );
  function press(pointerId, action) {
    const target = {
      dataset: { action },
      closest: () => target,
      setPointerCapture() {},
      classList: { add() {}, remove() {} },
    };
    listeners.pointerdown({
      pointerId,
      clientX: 40,
      clientY: 260,
      target,
      pointerType: "touch",
    });
  }
  press(1, "left");
  press(8, "jump");
  const airborne = input.read();
  assert.equal(airborne.jump, true);
  assert.equal(airborne.turn, -1);
  assert.equal(input.read().jump, false);
  listeners.pointerup({ pointerId: 8 });
  assert.equal(input.read().turn, -1);
  press(2, "right");
  assert.equal(input.read().turn, 1);
  listeners.pointercancel({ pointerId: 2 });
  assert.equal(input.read().turn, -1);
  listeners.pointermove({ pointerId: 1, clientX: 40, clientY: 160 });
  assert.equal(input.read().boost, true);
  assert.equal(input.read().boost, false);
  assert.equal(input.read().turn, -1);
  listeners.pointerup({ pointerId: 1 });
  assert.equal(input.read().turn, 0);
  press(3, "boost");
  assert.equal(input.read().boost, true);
  input.clear();
  assert.equal(input.read().turn, 0);
});

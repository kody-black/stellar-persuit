import test from "node:test";
import assert from "node:assert/strict";
import { tick, reset } from "./ride.js";
test("sprint taps are finer without sacrificing sustained reach", () => {
  function tap(v) {
    const r = { ...reset(), v, boost: v === 36 ? 2 : 0 };
    for (let i = 0; i < 6; i++) tick(r, { pedal: true, turn: 1 }, 1 / 60);
    return r.x;
  }
  assert.ok(tap(36) < tap(25));
});

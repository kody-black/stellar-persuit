import test from "node:test";
import assert from "node:assert/strict";
import { elevation, grade, center } from "./mountain.js";
import { tick, reset } from "./ride.js";
test("road interpolation stays within two millimetres at crests", () => {
  for (let d = 0; d < 1800; d++) {
    assert.ok(Math.abs(grade(d)) < 0.21);
    assert.ok(Math.abs(center(d + 1) - center(d)) < 0.55);
    assert.ok(
      Math.abs(elevation(d + 0.5) - (elevation(d) + elevation(d + 1)) / 2) <
        0.002,
    );
  }
});
test("descent carries more speed and brake retains authority", () => {
  const r = reset();
  r.d = 380;
  r.v = 25;
  for (let i = 0; i < 60; i++) tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.ok(r.v > 30 && r.v < 36);
  for (let i = 0; i < 90; i++) tick(r, { brake: true, turn: 0 }, 1 / 60);
  assert.equal(r.v, 0);
});

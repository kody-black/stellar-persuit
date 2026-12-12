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
import { forks } from "./ride.js";
for (const [i, f] of forks.entries())
  for (const lane of [-1, 1])
    test("sprint fork " + f + " side " + lane, () => {
      const r = reset();
      r.d = f - 8;
      r.v = 36;
      r.boost = 6;
      r.choices = Array(i).fill(1);
      let double = false;
      while (r.d < f + 177) {
        const target =
          lane < 0
            ? r.d < (i ? 1186 : 448)
              ? -1.6
              : 1.5
            : r.d < (i ? 1180 : 455)
              ? 2.45
              : -2;
        tick(
          r,
          {
            turn: Math.max(-1, Math.min(1, (target - r.x) * 3)),
            pedal: true,
            level: 1,
          },
          1 / 60,
        );
        double ||= r.doubleLand;
      }
      assert.equal(r.jumps, lane < 0 ? 2 : 0);
      assert.equal(double, lane < 0);
      assert.equal(r.gates, lane > 0 ? 2 : 0);
    });

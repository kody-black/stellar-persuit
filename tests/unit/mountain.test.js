import test from "node:test";
import assert from "node:assert/strict";
import { elevation, grade, center } from "../../src/world/mountain.js";
import { tick, reset, forks } from "../../src/gameplay/ride.js";
test("road interpolation stays within two millimetres at crests", () => {
  for (let d = 0; d < 3500; d++) {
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
// Aim beyond the moving crystals before returning to the next pad.
function line(i, lane, d) {
  if (lane === 1) {
    if (!i) return d < 493 ? 2.45 : -2;
    return d < 1180 ? 2.45 : d < 1246 ? -2 : 1.6;
  }
  if (!i) return d < 448 ? -1.6 : d < 511 ? 0.85 : -2.8;
  return d < 1186 ? -1.6 : d < 1231 ? 3.25 : 1.5;
}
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
        const target = line(i, lane, r.d);
        tick(
          r,
          {
            turn: Math.max(-1, Math.min(1, (target - r.x) * 3)),
            pedal: true,
            level: 1,
          },
          1 / 60,
        );
        assert.equal(r.hit, 0);
        assert.equal(r.v, 36);
        double ||= r.doubleLand;
      }
      assert.equal(r.jumps, lane < 0 ? 2 : 0);
      assert.equal(double, lane < 0);
      assert.equal(r.gates, lane > 0 ? 2 : 0);
    });
import { split, branchLength, rewards, obstacles, route } from "../../src/gameplay/ride.js";
import { jumps } from "../../src/gameplay/jumps.js";
test("separate roads meet smoothly and every target belongs to its physical road", () => {
  for (const f of forks) {
    let separate = 0;
    for (let d = f; d <= f + branchLength; d++) {
      assert.ok(Math.abs(split(d + 1) - split(d)) < 0.36);
      if (split(d) > 4) separate++;
    }
    assert.ok(separate > 150);
    for (const d of [f, f + branchLength]) {
      assert.equal(split(d), 0);
      assert.ok(split(d - 1) + split(d + 1) < 0.02);
    }
  }
  for (const { at, lane } of [
    ...rewards,
    ...jumps,
    ...obstacles.map(([at, , , lane]) => ({ at, lane })),
  ]) {
    assert.equal(!!lane, route(at) >= 0, String(at));
    if (lane) assert.ok(split(at) > 4, String(at));
  }
});

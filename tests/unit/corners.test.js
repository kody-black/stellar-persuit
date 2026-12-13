import test from "node:test";
import assert from "node:assert/strict";
import { bends, curvature, lineLoss } from "../../src/gameplay/corners.js";
import { reset, tick, route, finish } from "../../src/gameplay/ride.js";
const go = { pedal: true, turn: 0 };
for (const { at, side } of bends)
  test("inside line keeps speed at " + at, () => {
    for (let d = at - 25; d <= at + 25; d++) {
      assert.equal(Math.sign(curvature(d)), side);
      assert.equal(route(d), -1);
    }
    function run(x, hz) {
      const r = reset();
      // Compare the last bend after the 1480 m barricade, so a collision cannot skew the result.
      Object.assign(r, { d: at === 1500 ? 1481 : at - 26, v: 36, boost: 2, x });
      while (r.d < at - 0.7) tick(r, go, 1 / hz);
      assert.equal(r.x, x);
      return r.v;
    }
    for (const hz of [30, 60, 120]) {
      const inside = run(2 * side, hz),
        middle = run(0, hz),
        outside = run(-3 * side, hz);
      assert.equal(inside, 36);
      assert.ok(inside > middle && middle > outside && outside >= 31);
    }
  });
test("no corner drag on takeoff, in flight, on straights or forks", () => {
  const r = reset();
  Object.assign(r, { v: 36, x: 3 });
  for (const d of [50, 455, 1050, 1180, 1790])
    assert.equal(lineLoss({ ...r, d }), 0);
  r.d = 340;
  assert.equal(lineLoss({ ...r, height: 1 }), 0);
  assert.equal(lineLoss({ ...r, vertical: 4 }), 0);
});
test("hands-off riding can leave the racing line without ending the run", () => {
  const r = reset();
  for (let i = 0; i < 12000 && r.d < finish; i++) tick(r, go, 1 / 60);
  assert.ok(r.d > 0);
  assert.ok(Math.abs(r.x) < 1e-9);
});
test("clean carve pays once, rail, brake and missed entry do not", () => {
  for (const [x, brake, expected] of [
    [-2, false, 1],
    [-3.5, false, 0],
    [-2, true, 0],
    [0, false, 0],
  ]) {
    const r = reset();
    r.d = 320;
    r.v = 25;
    r.x = x;
    while (r.d < 361)
      tick(r, { ...go, brake: brake && r.d >= 336 && r.d < 338 }, 1 / 60);
    assert.equal(r.carves, expected);
    assert.equal(!!r.boost, !!expected);
  }
});

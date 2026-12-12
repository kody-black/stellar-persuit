import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick } from "./ride.js";
const go = { pedal: true, turn: 0 };
function run(r, n, input = go) {
  for (let i = 0; i < n; i++) tick(r, input, 1 / 60);
}
test("jump clears low barricade only in the right window", () => {
  for (const [start, clears] of [
    [141, 1],
    [153, 0],
  ]) {
    const r = { ...reset(), v: 25, d: start };
    run(r, 1, { ...go, jump: true });
    while (r.d < 156) run(r, 1);
    assert.equal(r.clears, clears);
    assert.equal(!!r.hit, !clears);
    assert.equal(r.passes, 0);
  }
});
test("air control without double jump, points or free ramp badges", () => {
  const r = { ...reset(), v: 25, d: 164, x: -1 };
  run(r, 26, { ...go, turn: -1, jump: true });
  assert.ok(r.x < -3 && r.vertical < 2);
  run(r, 50);
  assert.equal(r.height, 0);
  assert.equal(r.jumps, 0);
  assert.equal(r.score, 0);
});

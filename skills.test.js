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
test("vault then brace near touchdown, no spam or empty jump rewards", () => {
  for (const [early, x, expected] of [
    [false, 0, 1],
    [true, 0, 0],
    [false, 3, 0],
  ]) {
    const r = { ...reset(), d: 141, v: 25, x };
    const jump = { ...go, jump: true };
    run(r, 1, jump);
    run(r, 1, early ? jump : go);
    run(r, 55);
    run(r, 1, jump);
    run(r, 12);
    assert.equal(r.precise, expected);
    if (expected) {
      assert.equal(r.topStreak, 2);
      assert.ok(r.boost > 0);
    }
  }
});
test("collision ends a chain", () => {
  const r = { ...reset(), d: 154.9, v: 25, chainTime: 2, streak: 3 };
  run(r, 1);
  assert.equal(r.streak, 0);
  assert.equal(r.chainTime, 0);
});
import { gusts, windX, rockX, rockAt } from "./events.js";
for (const mirror of [-1, 1])
  test("rolling rock and crosswind " + mirror, () => {
    const r = {
      ...reset(mirror),
      v: 25,
      d: rockAt - 1,
      x: rockX(rockAt, mirror),
    };
    run(r, 4);
    assert.ok(r.hit);
    const jump = {
      ...reset(mirror),
      v: 25,
      d: rockAt - 14,
      x: rockX(rockAt, mirror),
    };
    run(jump, 1, { ...go, jump: true });
    run(jump, 36);
    assert.equal(jump.clears, 1);
    assert.equal(jump.hit, 0);
    const wind = { ...reset(mirror), d: 990, v: 25 };
    for (const at of gusts) {
      while (wind.d < at) {
        run(wind, 1, {
          ...go,
          turn: Math.min(1, Math.max(-1, windX(at, mirror) - wind.x)),
          level: 1,
        });
      }
    }
    assert.equal(wind.wind, 3);
    assert.equal(wind.boost, 2);
    assert.equal(reset().wind, 0);
  });

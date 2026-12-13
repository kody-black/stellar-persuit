import { jumpAt } from "../helpers/ridge-input.mjs";
import { reset, tick, finish } from "../../src/gameplay/ride.js";
import { advance } from "../../src/core/timing.js";
import assert from "node:assert/strict";
const runs = [];
for (const hz of [15, 30, 60, 90, 120]) {
  const r = reset();
  let max = 0;
  for (let i = 0; i < hz * 180 && r.d < finish; i++) {
    advance(1 / hz, (dt) =>
      tick(r, { pedal: true, turn: 0, jump: jumpAt(r) }, dt),
    );
    max = Math.max(max, r.v);
  }
  assert.equal(r.d, finish);
  assert.ok(max <= 36.01);
  runs.push(r.elapsed);
  console.log(hz, r.elapsed.toFixed(2), max, r.score);
}
assert.ok(Math.max(...runs) - Math.min(...runs) < 1);

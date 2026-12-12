import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish } from "./ride.js";
import { nextSeed } from "./journey.js";
test("all six course orders repeat, rotate and finish", () => {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const r = reset(1, i);
    assert.deepEqual(r.pickups, reset(1, i).pickups);
    assert.equal(new Set(r.course.map((s) => s.kind)).size, 3);
    seen.add(r.course.map((s) => s.kind).join(""));
    assert.notEqual(nextSeed(i), i);
    assert.ok(r.pickups.every((p) => Math.abs(p.x) <= 3.5));
    for (let j = 0; j < 7500 && r.d < finish; j++)
      tick(r, { pedal: true, turn: 0 }, 1 / 60);
    assert.equal(r.d, finish);
  }
  assert.equal(seen.size, 6);
});

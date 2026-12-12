import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish, split } from "./ride.js";
const go = { pedal: true, turn: 0 };
test("steer and stop", () => {
  let r = reset();
  for (let i = 0; i < 50; i++) tick(r, { ...go, turn: -1 }, 0.1);
  assert.equal(r.x, -3.5);
  for (let i = 0; i < 12; i++) tick(r, { turn: 0, brake: true }, 0.1);
  assert.equal(r.v, 0);
});
test("impact and recovery", () => {
  let r = reset();
  while (r.d < 155) tick(r, go, 0.05);
  assert.ok(r.hit && r.v < 5);
  for (let i = 0; i < 60; i++) tick(r, go, 0.05);
  assert.equal(r.v, 16);
  assert.equal(r.hit, 0);
});
for (let turn of [-1, 1])
  test("complete via " + turn, () => {
    let r = reset();
    for (let i = 0; i < 9000; i++) tick(r, { ...go, turn }, 1 / 60);
    assert.deepEqual(r.choices, [turn, turn]);
    assert.equal(r.d, finish);
    assert.equal(r.v, 0);
    assert.equal(split(500), 6);
  });
test("branch obstacles affect only the selected road", () => {
  const run = (side) => {
    const r = reset();
    for (let i = 0; i < 1000 && r.d < 493; i++) {
      const turn = r.d > 370 && r.d < 395 ? side : r.d >= 395 ? -r.x : 0;
      tick(r, { ...go, turn }, 0.05);
    }
    assert.ok(r.d >= 493);
    return r.hit;
  };
  assert.equal(run(-1), 0);
  assert.ok(run(1) > 0);
});

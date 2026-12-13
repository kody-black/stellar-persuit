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
test("ground tap survives last 100ms of landing recovery once; brake cancels", () => {
  for (const brake of [false, true]) {
    const r = { ...reset(), v: 25, land: 0.1 };
    for (let i = 0; i < 10; i++)
      tick(
        r,
        { pedal: true, jump: i === 0, turn: 0, brake: brake && i === 1 },
        1 / 60,
      );
    assert.equal(r.height > 0, !brake);
    assert.equal(r.jumpQueue, 0);
  }
});

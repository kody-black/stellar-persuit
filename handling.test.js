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
test("new forest and bridge lines leave a safe exit at full speed", () => {
  for (const [at, x] of [
    [368, -2],
    [1082, -1],
  ]) {
    const r = { ...reset(), d: at - 22, v: 36, x, boost: 2 };
    while (r.d < at + 1) tick(r, { pedal: true, turn: 0, level: 1 }, 1 / 60);
    assert.equal(r.hit, 0);
  }
});

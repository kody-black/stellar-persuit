import { jumpAt } from "../helpers/ridge-input.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish } from "../../src/gameplay/ride.js";
import { bestRun, finishTime, clock, compare } from "../../src/gameplay/pace.js";
test("waiting at the start costs no time, stopping later does", () => {
  const r = reset();
  const wait = { turn: 0, pedal: false };
  tick(r, wait, 0.1);
  assert.equal(r.elapsed, 0);
  tick(r, { ...wait, pedal: true }, 0.1);
  tick(r, { ...wait, brake: true }, 0.1);
  tick(r, wait, 0.1);
  assert.ok(r.elapsed > 0.29);
  assert.equal(clock(59.999), "1:00.00");
  assert.equal(compare(17, 18.5), "快 1.50 秒");
});
test("only a faster complete run replaces all splits for this layout", () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  };
  const r = reset();
  const step = () => tick(r, { pedal: true, turn: 0, jump: jumpAt(r) }, 1 / 60);
  while (r.d < 500) step();
  assert.equal(r.splits.length, 1);
  assert.equal(finishTime(r, null), "");
  assert.equal(data.size, 0);
  while (r.d < finish) step();
  assert.equal(r.splits.length, 4);
  assert.equal(r.splits.at(-1), r.elapsed);
  finishTime(r, null);
  const best = bestRun(1);
  assert.deepEqual(best, r.splits);
  assert.equal(bestRun(-1), null);
  r.splits = r.splits.map((v) => v + 1);
  finishTime(r, best);
  assert.deepEqual(bestRun(1), best);
  r.splits = r.splits.map((v) => v - 2);
  finishTime(r, best);
  assert.deepEqual(bestRun(1), r.splits);
  delete globalThis.localStorage;
});

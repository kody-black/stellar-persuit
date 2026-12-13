import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish } from "../ride.js";
import { jumpAt } from "../ridge-input.mjs";
import { recorder, createToken } from "./client.js";
import { replay } from "./replay.js";
test("anonymous credentials are distinct", () => {
  assert.match(createToken(), /^[0-9a-f]{64}$/);
  assert.notEqual(createToken(), createToken());
});
test("cloud replay matches a local finish after several collisions", () => {
  const log = recorder();
  const r = reset(-1, 4);
  for (let n = 0; n < 16000 && r.d < finish; n++) {
    const action = {
      pedal: true,
      turn: 0,
      jump: jumpAt(r),
      level: 3,
    };
    tick(r, action, 1 / 60);
    log.step(action, 1 / 60);
  }
  assert.equal(r.d, finish);
  assert.ok(r.score > 0);
  const run = log.finish(r);
  log.reset();
  assert.deepEqual(replay(run), {
    score: r.score,
    cs: Math.round(r.elapsed * 100),
  });
  for (const frame of [
    [1, 0, 1, 3, 1],
    [1 / 60, 2, 1, 3, 1],
    [1 / 60, 0, 1, 3, 50000],
  ])
    assert.equal(replay({ ...run, frames: [frame] }), null);
  assert.equal(replay({ ...run, frames: run.frames.slice(0, -1) }), null);
});

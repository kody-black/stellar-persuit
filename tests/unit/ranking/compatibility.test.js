import { reset, tick, finish } from "../../../src/gameplay/ride.js";
import { jumpAt } from "../../helpers/ridge-input.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recorder } from "../../../src/services/client.js";
import { replay } from "../../../server/ranking/replay.js";
import { total } from "../../../src/gameplay/scoring.js";
import { decodeAction } from "../../../src/gameplay/protocol.js";

const fixtures = readFileSync(
  new URL("../../fixtures/v1.jsonl", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));

test("v1 button positions stay compatible in both directions", () => {
  const names = ["pedal", "brake", "boost", "jump", "auto"];
  for (let mask = 0; mask < 32; mask++) {
    const action = { turn: -0.25, level: 4 };
    names.forEach((key, i) => (action[key] = Boolean(mask & (1 << i))));
    assert.deepEqual(decodeAction(-0.25, 4, mask), action);
    const log = recorder();
    log.step(action, 1 / 60);
    log.step(action, 1 / 60);
    const run = log.finish({ seed: 0, mirror: 1, elapsed: 1 / 30, score: 0 });
    assert.equal(run.version, 1);
    assert.deepEqual(run.frames, [[1 / 60, -0.25, mask, 4, 2]]);
  }
});

test("v1 full rides keep timing, points and ranking totals on all 12 layouts", () => {
  const totals = [
    48250, 48250, 48250, 48150, 46452, 46352, 47750, 47750, 47750, 47650, 45952,
    45852,
  ];
  assert.equal(fixtures.length, totals.length);
  fixtures.forEach(({ run, expected }, i) => {
    assert.equal(run.seed, i % 6);
    assert.equal(run.mirror, i < 6 ? -1 : 1);
    assert.equal(run.version, 1);
    const result = replay(run);
    assert.deepEqual(result, expected);
    assert.equal(total(result), totals[i]);
    assert.equal(replay({ ...run, version: 999 }), null);
  });
});

test("dynamic layouts replay with the same input format and reject out-of-range codes", () => {
  const { run } = fixtures[0];
  for (const seed of [6, 99, 773]) {
    const r = reset(-1, seed),
      log = recorder();
    for (let i = 0; i < 15000 && r.d < finish; i++) {
      const action = { pedal: true, turn: 0, level: 1, jump: jumpAt(r) };
      log.step(action, 1 / 60);
      tick(r, action, 1 / 60);
    }
    const recorded = log.finish(r);
    assert.deepEqual(replay({ ...recorded, score: 999999 }), {
      score: r.score,
      cs: recorded.cs,
    });
  }
  for (const seed of [-1, 6.1, 774])
    assert.equal(replay({ ...run, seed }), null);
});

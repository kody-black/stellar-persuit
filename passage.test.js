import { reset, tick, finish } from "./ride.js";
import test from "node:test";
import assert from "node:assert/strict";
test("all layouts and branch combinations have a collision-free low sensitivity line", () => {
  for (let seed = 0; seed < 6; seed++)
    for (const mirror of [-1, 1])
      for (const first of [-1, 1])
        for (const speed of [0, 36])
          for (const second of [-1, 1]) {
            const r = reset(mirror, seed);
            if (speed) {
              r.v = speed;
              r.boost = 130;
            }
            const targets = [
              [156, 2.25],
              [279, 1],
              [315, 1],
              [369, -0.6],
              [571, first < 0 ? -2.6 : 2.3],
              [649, 2.15],
              [787, -2.5],
              [966, 1.8],
              [1083, 0],
              [1291, second < 0 ? -3.2 : 1.85],
              [1601, -2.1],
              [1811, 2.5],
              [1941, -2.5],
              [2061, 2.5],
              [2171, -2.5],
              [2331, 2.5],
              [2441, -2.5],
              ...barriers
                .filter(([at]) => at > 2440)
                .map(([at, x]) => [at + 1, -Math.sign(x) * 2.5]),
              [finish, 0],
            ];
            let i = 0;
            while (r.d < finish && !r.failed && r.elapsed < 170) {
              if (r.d >= targets[i][0]) i++;
              const turn = Math.max(-1, Math.min(1, (targets[i][1] - r.x) * 3));
              tick(r, { turn, pedal: true, level: 1, auto: true }, 1 / 60);
              assert.equal(r.hit, 0, "collision at " + r.d);
              assert.equal(r.skid, 0, "rough patch at " + r.d);
            }
            assert.deepEqual(r.choices, [first, second]);
            assert.equal(r.d, finish);
          }
});
import { jumps } from "./jumps.js";
import { barriers } from "./ridge.js";
test("each shortcut clears its barrier at cruise and sprint", () => {
  for (const pad of jumps.filter((p) => p.vault)) {
    for (const v of [25, 36]) {
      const r = {
        ...reset(),
        d: pad.at - 1,
        x: pad.x,
        v,
        boost: v === 36 ? 2 : 0,
      };
      while (r.d < pad.at + 17) tick(r, { pedal: true, turn: 0 }, 1 / 60);
      assert.equal(r.clears, 1);
      assert.equal(r.hit, 0);
    }
  }
});
test("full sprint weaves through every gap at lowest sensitivity", () => {
  const r = { ...reset(), d: 1720, v: 36, x: -3.5, boost: 55 };
  for (const [at, x] of barriers) {
    while (r.d < at) {
      const target = -Math.sign(x) * 2.5;
      tick(
        r,
        {
          pedal: true,
          turn: Math.max(-1, Math.min(1, 3 * (target - r.x))),
          level: 1,
        },
        1 / 60,
      );
      assert.equal(r.hit, 0);
      assert.equal(r.v, 36);
    }
  }
});
import { retryPass } from "./ridge.js";
import { jumpAt } from "./ridge-input.mjs";
test("three crashes freeze progress; retry restores entry rewards without erasing elapsed time", () => {
  let r = reset();
  const step = () => tick(r, { turn: 0, pedal: true }, 1 / 60);
  while (r.d < 350) step();
  const entry = structuredClone(r);
  for (let attempt = 0; attempt < 2; attempt++) {
    for (let i = 0; i < 7000 && !r.failed; i++) step();
    assert.equal(r.strikes, 3);
    const elapsed = r.elapsed;
    step();
    assert.equal(r.elapsed, elapsed);
    assert.ok(r.splits.length < 4);
    r = retryPass(entry, r);
    assert.deepEqual(r, { ...entry, elapsed, safeFrom: entry.d });
  }
  for (let i = 0; i < 10000 && r.d < finish; i++)
    tick(r, { turn: 0, pedal: true, jump: jumpAt(r) }, 1 / 60);
  assert.equal(r.d, finish);
  assert.ok(r.strikes < 3);
  assert.equal(r.splits.at(-1), r.elapsed);
});

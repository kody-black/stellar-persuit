import { reset, tick, finish } from "./ride.js";
import test from "node:test";
import assert from "node:assert/strict";
test("all daily layouts and branch combinations have a collision-free low sensitivity line", () => {
  for (let seed = 0; seed < 6; seed++)
    for (const mirror of [-1, 1])
      for (const first of [-1, 1])
        for (const second of [-1, 1]) {
          const r = reset(mirror, seed);
          const targets = [
            [156, 2.25],
            [279, 1],
            [369, -0.6],
            [571, first < 0 ? -2.6 : 2.3],
            [649, 2.15],
            [787, -2.5],
            [966, 1.8],
            [1083, 0],
            [1291, second < 0 ? -2.65 : 1.85],
            [1601, -2.1],
            [1800, 0],
          ];
          let i = 0;
          while (r.d < finish && r.elapsed < 110) {
            if (r.d >= targets[i][0]) i++;
            const turn = Math.max(-1, Math.min(1, (targets[i][1] - r.x) * 3));
            tick(r, { turn, pedal: true, level: 1, auto: true }, 1 / 60);
            assert.equal(r.hit, 0, "collision at " + r.d);
          }
          assert.deepEqual(r.choices, [first, second]);
          assert.equal(r.d, finish);
        }
});

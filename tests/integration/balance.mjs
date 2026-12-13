import { tick, reset, finish } from "../../src/gameplay/ride.js";
import { jumpAt } from "../helpers/ridge-input.mjs";
import assert from "node:assert/strict";
for (const play of ["coast", "jump", "auto"]) {
  const runs = [];
  for (let seed = 0; seed < 6; seed++)
    for (const mirror of [-1, 1]) {
      const r = reset(mirror, seed);
      let taps = 0,
        hits = 0;
      for (let i = 0; i < 14000 && r.d < finish; i++) {
        const jump = play !== "coast" && jumpAt(r);
        const old = r.hit;
        tick(r, { turn: 0, pedal: true, auto: play === "auto", jump }, 1 / 60);
        if (r.hit > old) hits++;
        if (jump) taps++;
      }
      assert.equal(r.d, finish, play + " " + seed + " " + r.d);
      runs.push([r.d, r.elapsed, taps, hits]);
    }
  console.log(
    play,
    ...runs[0].map((_, i) => {
      const a = runs.map((row) => row[i]);
      return Math.min(...a).toFixed(1) + "–" + Math.max(...a).toFixed(1);
    }),
  );
}

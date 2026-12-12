import test from "node:test";
import assert from "node:assert/strict";
import { tick, reset, finish } from "./ride.js";
import { advance } from "./timing.js";
test("bounded simulation at four frame rates covers all courses and mirrors", () => {
  for (const hz of [15, 30, 60, 120])
    for (const mirror of [-1, 1])
      for (let seed = 0; seed < 6; seed++) {
        const r = reset(mirror, seed);
        let state = seed + 1;
        const control = { pedal: true, auto: true };
        for (let i = 0; i < 130 * hz && r.d < finish; i++) {
          if (i % Math.ceil(hz / 2) === 0) {
            state = (state * 16807) % 2147483647;
            control.turn = (state % 3) - 1;
            control.jump = state % 7 === 0;
          }
          advance(1 / hz, (h) => {
            tick(r, control, h);
            control.jump = false;
          });
        }
        assert.equal(r.d, finish);
        assert.equal(r.choices.length, 2);
        assert.ok(Number.isFinite(r.score));
      }
});

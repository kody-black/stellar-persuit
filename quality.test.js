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
import { pickupX, path, split } from "./course.js";
test("world coordinates and magnet respect the selected road", () => {
  const r = reset();
  r.d = 425;
  r.x = 3;
  r.magnet = 2;
  r.choices = [1];
  const star = r.pickups.find((p) => p.at === 426);
  assert.equal(pickupX(r, star), star.x);
  r.choices = [-1];
  assert.ok(pickupX(r, star) > 2);
  assert.ok(Math.abs(path(426, 1) - path(426, -1) - 2 * split(426)) < 1e-8);
});
import { chase } from "./view.js";
test("sprint pullback converges independently of render frequency", () => {
  for (const hz of [15, 60, 120]) {
    let p = 0;
    for (let i = 0; i < hz; i++) p = chase(p, { v: 36, boost: 1 }, 1 / hz);
    assert.ok(Math.abs(p - 1 + Math.exp(-7)) < 1e-9);
    const release = chase(p, { v: 0, boost: 0 }, 1 / hz);
    assert.ok(release > 0 && release < p);
  }
});

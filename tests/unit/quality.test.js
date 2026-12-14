import test from "node:test";
import assert from "node:assert/strict";
import { tick, reset, finish } from "../../src/gameplay/ride.js";
import { advance } from "../../src/core/timing.js";
test("bounded simulation at four frame rates covers all courses and mirrors", () => {
  for (const hz of [15, 30, 60, 120])
    for (const mirror of [-1, 1])
      for (let seed = 0; seed < 6; seed++) {
        const r = reset(mirror, seed);
        let state = seed + 1;
        const control = { pedal: true, auto: true };
        for (let i = 0; i < 190 * hz && r.d < finish; i++) {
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
        assert.equal(
          r.choices.length,
          [395, 1130].filter((d) => r.d >= d).length,
        );
        assert.ok(Number.isFinite(r.score));
      }
});
import { pickupX, path, split } from "../../src/world/course.js";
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
import { chase } from "../../src/rendering/camera/view.js";
test("sprint pullback converges independently of render frequency", () => {
  for (const hz of [15, 60, 120]) {
    let p = 0;
    for (let i = 0; i < hz; i++) p = chase(p, { v: 36, boost: 1 }, 1 / hz);
    assert.ok(Math.abs(p - 1 + Math.exp(-7)) < 1e-9);
    const release = chase(p, { v: 0, boost: 0 }, 1 / hz);
    assert.ok(release > 0 && release < p);
  }
});
import { landingResponse } from "../../src/rendering/camera/view.js";
test("reverse input crosses neutral quickly and landing settles", () => {
  const r = reset();
  r.lean = 1;
  r.v = 25;
  for (let i = 0; i < 3; i++) tick(r, { turn: -1, pedal: true }, 1 / 60);
  assert.ok(r.lean < 0 && r.x < 0.12);
  assert.equal(landingResponse(0.32), 0);
  assert.ok(landingResponse(0.24) > 0 && landingResponse(0.08) < 0);
  assert.equal(landingResponse(0), 0);
});
import { mix } from "../../src/audio/ambience.js";
test("weather and acceleration are independent", () => {
  assert.equal(mix({ v: 36, boost: 3 }).rain, 0);
  assert.equal(mix({ v: 36 }, 0.5).rain, mix({ v: 0 }, 0.5).rain);
  assert.deepEqual(mix({ d: 1540, v: 36, boost: 1 }), { rain: 0, road: 0 });
  assert.ok(mix({ d: 1440, v: 36 }).road < mix({ d: 1200, v: 36 }).road);
  assert.equal(mix({ v: 25, height: 1 }).road, 0);
  assert.ok(mix({ v: 25 }).road > 0);
});
import { guidance } from "../../src/ui/guidance.js";
test("only short route cues on touch screens", () => {
  const r = reset();
  for (const d of [150, 164, 540, 626, 773, 1600, 1700])
    assert.equal(guidance({ ...r, d }, true), "");
  assert.match(guidance({ ...r, d: 360 }, true), /双跳/);
});
import { resolution, pixelRatio } from "../../src/rendering/resolution.js";
test("quality resists spikes, steps down and recovers with headroom", () => {
  const scale = resolution();
  function run(n, fps) {
    let q;
    while (n--) q = scale(1 / fps);
    return q;
  }
  assert.equal(run(10, 15), 1.6);
  assert.equal(run(90, 30), 1.28);
  assert.equal(run(32, 20), 1);
  assert.equal(run(60, 15), 0.88);
  assert.equal(run(239, 60), 0.88);
  assert.equal(run(1, 60), 1);
  assert.equal(run(240, 60), 1.28);
  assert.equal(run(240, 60), 1.6);
  assert.equal(run(240, 60), 2);
  assert.equal(run(500, 45), 2);
});
test("framebuffer budget respects device pixels in both orientations", () => {
  assert.equal(pixelRatio(2, 3, 844, 390, true), 2);
  assert.equal(pixelRatio(2, 1, 390, 844, true), 1);
  assert.ok(pixelRatio(2, 3, 1366, 1024, true) ** 2 * 1366 * 1024 <= 1800001);
});
import { climate } from "../../src/world/weather.js";
test("no rain in the tunnel or under the meteor shower at sprint speed", () => {
  for (let seed = 0; seed < 6; seed++) {
    const r = reset(1, seed);
    r.v = 36;
    r.boost = 3;
    const tunnel = r.course.find((s) => s.kind === 0);
    for (const d of [tunnel.start + 35, 1350, 1600, 1799, 1800]) {
      r.d = d;
      const levels = mix(r, climate(r.course, d).rain);
      assert.equal(levels.rain, 0);
      if (d > 1540) assert.equal(levels.road, 0);
    }
  }
});

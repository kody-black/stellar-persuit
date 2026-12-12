import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish } from "./ride.js";
import { nextSeed } from "./journey.js";
test("all six course orders repeat, rotate and finish", () => {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const r = reset(1, i);
    assert.deepEqual(r.pickups, reset(1, i).pickups);
    assert.equal(new Set(r.course.map((s) => s.kind)).size, 3);
    seen.add(r.course.map((s) => s.kind).join(""));
    assert.notEqual(nextSeed(i), i);
    assert.ok(r.pickups.every((p) => Math.abs(p.x) <= 3.5));
    for (let j = 0; j < 7500 && r.d < finish; j++)
      tick(r, { pedal: true, turn: 0 }, 1 / 60);
    assert.equal(r.d, finish);
  }
  assert.equal(seen.size, 6);
});
import { climate } from "./weather.js";
test("local rain, lake mist and gusts fade before starfall", () => {
  for (let i = 0; i < 6; i++) {
    const { course } = reset(1, i);
    for (const { start, kind } of course) {
      const c = climate(course, start + 40);
      if (!kind) assert.equal(c.rain, 0);
      if (kind === 1) assert.ok(c.density > 0.02);
      if (kind === 2) assert.ok(c.rain > 0);
    }
    for (let d = 1; d <= finish; d++) {
      const c = climate(course, d);
      assert.ok(Math.abs(c.rain - climate(course, d - 1).rain) < 0.08);
      if (d >= 1350)
        assert.deepEqual(c, { rain: 0, density: 0.017, drift: 0.16 });
    }
  }
});

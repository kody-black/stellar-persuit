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
import { entry, exit, offset } from "./moon.js";
test("moon trail isolates main gates and rejoins", () => {
  const r = reset();
  r.d = entry - 1;
  r.v = 25;
  r.x = 3;
  r.flag = 7;
  while (r.d < exit) tick(r, { pedal: true, turn: r.x > 0.3 ? -1 : 0 }, 1 / 60);
  assert.ok(r.secret && r.moon);
  assert.equal(r.score, 1650);
  assert.equal(r.flag, 9);
  assert.equal(offset(entry) + offset(exit), 0);
  assert.equal(reset().secret, false);
});
import { catchComet } from "./events.js";
test("comets repeat with course and grant optional reward once", () => {
  for (let seed = 0; seed < 6; seed++) {
    const r = reset(1, seed),
      { at, x, magnetic } = r.comet;
    assert.deepEqual(reset(1, seed).comet, r.comet);
    r.d = at;
    catchComet(r, at - 1);
    assert.equal(r.caught, false);
    r.x = x;
    catchComet(r, at - 1);
    catchComet(r, at);
    assert.equal(r.score, 500);
    assert.ok(magnetic ? r.magnet === 3 : r.energy >= 3);
  }
});

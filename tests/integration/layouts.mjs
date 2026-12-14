import assert from "node:assert/strict";
import { reset, tick, finish } from "../../src/gameplay/ride.js";
import { seedCount, ordersCount } from "../../src/world/layout.js";
import { jumpAt } from "../helpers/ridge-input.mjs";
import { nextSeed } from "../../src/world/journey.js";
const schedule = (r) =>
  JSON.stringify([
    r.pickups.map(({ at, lane, gate }) => [at, lane, gate]),
    r.hazards.map(([at, , odd, lane, p]) => [at, odd, lane, p?.width]),
    r.pads.map((p) => p.at),
  ]);
const base = schedule(reset());
const seen = new Set();
for (let seed = ordersCount; seed < seedCount; seed++)
  for (const mirror of [-1, 1]) {
    const r = reset(mirror, seed);
    assert.equal(schedule(r), base);
    assert.notEqual(nextSeed(seed) % 6, seed % 6);
    assert.ok(r.pickups.every((p) => Math.abs(p.x) <= 3.5));
    const signature = ({
      course,
      comet,
      pickups,
      hazards,
      windSide,
      rockSide,
    }) => JSON.stringify([course, comet, pickups, hazards, windSide, rockSide]);
    const key = signature(r);
    assert.equal(key, signature(reset(mirror, seed)));
    seen.add(key);
  }
assert.equal(seen.size, 1536);
console.log(seen.size, "distinct reproducible layouts");
for (const speed of [18, 25, 36]) {
  const times = [];
  for (let i = 0; i < 128; i++) {
    const r = reset(i % 2 ? 1 : -1, 6 * (i + 1) + (i % 6));
    for (let f = 0; f < 20000 && r.d < finish; f++) {
      const action = {
        turn: 0,
        level: 1,
        pedal: speed !== 18 || r.v < 18,
        auto: speed === 36,
        jump: jumpAt(r),
      };
      tick(r, action, 1 / 60);
    }
    assert.equal(r.d, finish, "seed " + r.seed + " speed " + speed);
    times.push(r.elapsed);
  }
  console.log(speed, times.length, Math.min(...times), Math.max(...times));
}

import test from "node:test";
import assert from "node:assert/strict";
import { stages, stage, patterns } from "../../src/world/stages.js";
test("stage transitions and immutable ordered patterns", () => {
  for (const [d, name] of stages) assert.equal(stage(d), name);
  const events = [
    [400, "log", 1, 2],
    [200, "water", 0, 1],
  ];
  const result = patterns(0, 1, events);
  assert.equal(result[0].at, 200);
  assert.equal(events[0][0], 400);
  assert.deepEqual(structuredClone(result), result);
});
import { damage } from "../../src/world/stages.js";
import { impactCost } from "../../src/gameplay/rewards.js";
test("one collision deducts points until the rider recovers", () => {
  const piece = reset().patterns.find((p) => p.kind === "log");
  const r = { ...reset(), d: piece.at - 0.2, x: piece.x, v: 25, score: 1000 };
  tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.equal(r.score, 1000 - impactCost);
  assert.equal(damage(r), false);
  tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.equal(r.score, 1000 - impactCost);
});
import { reset, tick } from "../../src/gameplay/ride.js";
test("rough surfaces reduce speed once, airborne riders avoid them and logs can be vaulted", () => {
  for (const p of reset().patterns)
    for (const height of [0, 1.25]) {
      const r = { ...reset(), d: p.at - 0.1, x: p.x, height, v: 25 };
      tick(r, { turn: 0, pedal: true }, 1 / 60);
      if (height) assert.ok(r.v >= 25 && !r.hit && !r.skid);
      else assert.ok(r.v < 24);
    }
});
import { lateral } from "../../src/world/stages.js";
test("a rock settles eight metres before impact on the same line", () => {
  const p = reset().patterns.find((p) => p.kind === "slide");
  assert.ok(lateral(p, p.at - 70) > 4);
  assert.equal(lateral(p, p.at - 8), lateral(p, p.at));
});
import { edge } from "../../src/world/edges.js";
test("eroded cliff rail guides the tyre continuously and leaves the right open", () => {
  const r = { ...reset(), d: 2235, x: -3.5, v: 36, boost: 4 };
  while (r.d < 2311) {
    const x = r.x;
    tick(r, { turn: -1, pedal: true }, 1 / 60);
    assert.ok(r.x >= edge(r.d, -1) - 0.01 && Math.abs(r.x - x) < 0.14);
    assert.equal(edge(r.d, 1), 3.5);
  }
  assert.equal(r.hit, 0);
});
test("broken span supports a launch or right detour, missed landing costs once", () => {
  for (const v of [25, 36])
    for (const [x, start] of [
      [-2, 1970],
      [1, 1970],
      [-2, 1983],
    ]) {
      const r = {
        ...reset(),
        v,
        d: start,
        x,
        boost: v === 36 ? 2 : 0,
        score: 1000,
      };
      while (r.d < 2000) tick(r, { pedal: true, turn: 0 }, 1 / 60);
      assert.equal(r.score, start === 1983 ? 1000 - impactCost : 1000);
      if (x < 0 && start === 1970) assert.ok(r.height > 0);
    }
});
import { windOffset } from "../../src/world/weather.js";
test("crosswind is spatial and bounded", () => {
  assert.ok(windOffset(1210) < -0.9);
  for (const v of [25, 36]) {
    const r = { ...reset(), v, d: 1138, choices: [1, 1] };
    while (r.d < 1210) tick(r, { turn: 0, pedal: true }, 1 / 60);
    assert.ok(r.x < -0.95 && r.x >= -1);
  }
});
import { beatPosition, ringLight } from "../../src/audio/pulse.js";
test("vault wave follows the track loop, with constant low motion lighting", () => {
  assert.equal(beatPosition(76.8, 76.8), 128);
  assert.ok(ringLight(0, 0, false) > ringLight(0, 3, false));
  assert.equal(ringLight(0, 1, true), ringLight(1.5, 2, true));
});

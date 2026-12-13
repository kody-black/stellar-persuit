import { jumpAt } from "../helpers/ridge-input.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { reset, tick, finish, split } from "../../src/gameplay/ride.js";
const go = { pedal: true, turn: 0 };
test("steer and stop", () => {
  let r = reset();
  for (let i = 0; i < 50; i++) tick(r, { ...go, turn: -1 }, 0.1);
  assert.equal(r.x, -3.5);
  for (let i = 0; i < 12; i++) tick(r, { turn: 0, brake: true }, 0.1);
  assert.equal(r.v, 0);
});
test("impact and recovery", () => {
  let r = reset();
  while (r.d < 155) tick(r, go, 0.05);
  assert.ok(r.hit && r.v < 10);
  for (let i = 0; i < 60; i++) tick(r, go, 0.05);
  assert.equal(r.v, 25);
  assert.equal(r.hit, 0);
});
for (let turn of [-1, 1])
  test("complete via " + turn, () => {
    let r = reset();
    for (let i = 0; i < 12000; i++)
      tick(r, { ...go, turn, jump: jumpAt(r) }, 1 / 60);
    assert.deepEqual(r.choices, [turn, turn]);
    assert.equal(r.d, finish);
    assert.equal(r.v, 0);
    assert.equal(split(500), 17);
  });
test("branch obstacles affect only the selected road", () => {
  const run = (side) => {
    const r = reset();
    for (let i = 0; i < 1000 && r.d < 493; i++) {
      const turn = r.d > 370 && r.d < 395 ? side : r.d >= 395 ? -r.x : 0;
      tick(r, { ...go, turn }, 0.05);
    }
    assert.ok(r.d >= 493);
    return r.hit;
  };
  assert.equal(run(-1), 0);
  assert.ok(run(1) > 0);
});
test("collect a chain, spend energy and brake out of boost", () => {
  const r = reset();
  for (let i = 0; i < 86; i++) tick(r, go, 0.05);
  assert.equal(r.energy, 5);
  assert.equal(r.best, 5);
  for (let i = 0; i < 14; i++) tick(r, { ...go, boost: true }, 0.05);
  assert.equal(r.v, 36);
  assert.ok(r.energy < 5);
  assert.ok(r.boost > 0);
  tick(r, { ...go, brake: true }, 0.05);
  assert.equal(r.boost, 0);
  assert.equal(reset().score, 0);
});
test("fast traversal does not skip pickups, gates or obstacles", () => {
  for (const dt of [0.1, 1 / 60]) {
    const r = reset();
    for (let i = 0; i < 175 / dt && r.d < finish; i++)
      tick(r, { ...go, boost: true, jump: jumpAt(r) }, dt);
    assert.equal(r.d, finish);
    assert.ok(r.gates >= 2);
    assert.ok(r.stars >= 15);
    assert.ok(r.elapsed < 175);
    assert.equal(r.boost, 0);
  }
});
test("launch, ballistic arc and one landing bonus", () => {
  const r = reset();
  let peak = 0;
  for (let i = 0; i < 1300 && r.d < 277; i++) {
    const target = r.d < 175 ? 0 : -1.4;
    tick(r, { ...go, turn: Math.max(-1, Math.min(1, target - r.x)) }, 1 / 60);
    peak = Math.max(peak, r.height);
  }
  assert.ok(peak > 1 && peak < 1.12);
  assert.equal(r.jumps, 1);
  assert.equal(r.height, 0);
});
test("a close pass never counts as a collision", () => {
  for (const offset of [0, 1.85, 3]) {
    const r = reset();
    for (let i = 0; i < 600 && r.d < 156; i++)
      tick(r, { ...go, turn: Math.min(1, offset - r.x) }, 1 / 60);
    assert.equal(r.passes, offset === 1.85 ? 1 : 0);
    assert.equal(r.hit > 0, offset === 0);
  }
});
test("a short early press activates on the fifth star", () => {
  const r = reset();
  let requested = false;
  for (let i = 0; i < 600 && r.d < 76; i++) {
    const boost = !requested && r.d >= 67;
    requested ||= boost;
    tick(r, { ...go, boost }, 1 / 60);
  }
  assert.ok(r.boost > 2.6);
  assert.equal(r.energy, 0);
});
test("steering levels and release drift", () => {
  const times = [1, 2, 3, 4, 5].map((level) => {
    const r = reset();
    r.v = 25;
    let frames = 0;
    while (r.x < 3.5 && frames++ < 100)
      tick(r, { ...go, turn: 1, level }, 1 / 60);
    return frames;
  });
  assert.deepEqual(times, [56, 47, 41, 37, 33]);
  const r = reset();
  r.v = 25;
  r.lean = 1;
  for (let i = 0; i < 30; i++) tick(r, go, 1 / 60);
  assert.ok(r.x < 0.23);
});
test("automatic sprint waits for pedalling, recovery and clear boost", () => {
  const r = reset();
  r.energy = 5;
  for (const input of [
    go,
    { ...go, auto: true, brake: true },
    { ...go, auto: true, pedal: false },
  ])
    tick(r, input, 0.01);
  r.hit = 0.1;
  const auto = { ...go, auto: true };
  tick(r, auto, 0.05);
  assert.equal(r.energy, 5);
  tick(r, auto, 0.06);
  assert.equal(r.boost, 3);
  assert.equal(r.energy, 0);
  r.energy = 5;
  tick(r, auto, 0.1);
  assert.equal(r.energy, 5);
});
import { flags, flagX, starX } from "../../src/world/slalom.js";
for (const mirror of [1, -1])
  test("slow steering through every sprint course " + mirror, () => {
    for (let i = 0; i < 9; i += 3) {
      const r = reset(mirror);
      r.d = flags[i] - 40;
      r.flag = i;
      r.v = 36;
      r.boost = 3;
      r.energy = 5;
      while (r.d < flags[i + 2]) {
        const dx = flagX(r.flag, mirror) - r.x;
        tick(
          r,
          {
            ...go,
            auto: true,
            level: 1,
            turn: Math.abs(dx) < 0.16 ? 0 : Math.sign(dx),
          },
          1 / 60,
        );
      }
      assert.equal(r.courses, 1);
      assert.equal(r.magnet, 4);
      assert.equal(r.hit, 0);
      assert.ok(Math.abs(starX(r, { at: r.d, x: 3 }) - r.x) < 1e-9);
      for (let j = 0; j < 250 && r.d < finish; j++) tick(r, go, 1 / 60);
      if (r.d < finish) assert.equal(r.magnet, 0);
    }
  });
test("missing the middle portal forfeits the magnet", () => {
  const r = reset();
  r.x = -1.68;
  while (r.d < 210) tick(r, go, 1 / 60);
  assert.equal(r.chain, 2);
  assert.equal(r.magnet, 0);
  assert.equal(reset().flag, 0);
});
import { award, objectives } from "../../src/gameplay/badges.js";
test("badges pay once and alternate on replay", () => {
  const r = reset();
  r.best = 8;
  r.courses = 1;
  r.jumps = 2;
  award(r, 0.01);
  award(r, 0.01);
  assert.equal(r.score, 1500);
  assert.equal(r.badges.length, 3);
  const next = reset(-r.mirror);
  assert.match(objectives(next), /风门/);
  assert.deepEqual(next.badges, []);
  next.passes = 2;
  award(next, 0.01);
  assert.equal(next.score, 500);
});

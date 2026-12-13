import test from "node:test";
import assert from "node:assert/strict";
import { reset } from "../../src/gameplay/ride.js";
import { reward } from "../../src/gameplay/rewards.js";
test("skills add charge while sprint energy and streak are capped separately", () => {
  const r = reset();
  r.combo = 9;
  for (let i = 0; i < 6; i++) reward(r, "star");
  assert.deepEqual([r.score, r.energy, r.meter], [1800, 5, 12]);
  reward(r, "perfect");
  r.streak = 2;
  reward(r, "chain");
  assert.equal(r.meter, 44);
  reward(r, "badge");
  assert.equal(r.meter, 44);
  assert.equal(reset().meter, 0);
});
import { tick } from "../../src/gameplay/ride.js";
import { starX } from "../../src/world/slalom.js";
test("six second burst doubles gameplay, preserves sprint and excludes badges", () => {
  const r = reset();
  r.meter = 100;
  r.v = 25;
  tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.equal(r.meteor, 6);
  assert.equal(r.bursts, 1);
  r.energy = 5;
  tick(r, { pedal: true, turn: 0, auto: true }, 1 / 60);
  assert.equal(r.energy, 5);
  assert.ok(r.v > 25);
  assert.equal(starX(r, { x: 2, at: r.d }), r.x);
  reward(r, "gate");
  reward(r, "badge");
  assert.equal(r.score, 1000);
  assert.equal(r.meter, 0);
  for (let i = 0; i < 361; i++) tick(r, { turn: 0, brake: true }, 1 / 60);
  assert.equal(r.meteor, 0);
  assert.equal(reset().bursts, 0);
});
test("impact ends burst and a fresh ride has no charge", () => {
  const r = reset();
  r.d = 154.8;
  r.v = 25;
  r.meteor = 4;
  tick(r, { turn: 0, pedal: true }, 1 / 60);
  assert.ok(r.hit);
  assert.equal(r.meteor, 0);
  assert.equal(reset().meter, 0);
});
import { intensity, accents } from "../../src/audio/accents.js";
test("music motif loops every eight bars and recedes before the summit", () => {
  const data = new Float32Array(22050 * 19.2);
  accents({
    createBuffer: (_, n) => {
      assert.equal(n, data.length);
      return { getChannelData: () => data };
    },
  });
  assert.ok(data.some((x) => x > 0.1));
  assert.equal(data.length, 22050 * 19.2);
  const r = reset();
  assert.equal(intensity(r), 0);
  r.chainTime = 1;
  r.streak = 2;
  const chain = intensity(r);
  assert.ok(chain > 0);
  r.meteor = 6;
  assert.ok(intensity(r) > chain);
  r.d = 3300;
  assert.equal(intensity(r), 0);
});
import { rewards, obstacles } from "../../src/world/course.js";
import { flags } from "../../src/world/slalom.js";
test("last 90 metres are clear, with no late burst or score targets", () => {
  const r = reset();
  r.d = 3301;
  r.meter = 100;
  r.v = 25;
  tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.equal(r.meteor, 0);
  assert.ok(
    [
      ...rewards.map((p) => p.at),
      ...obstacles.map((p) => p[0]),
      ...flags,
    ].every((d) => d < 3300),
  );
});
test("jump, brace and pass activate meteor on every layout", () => {
  for (const mirror of [-1, 1])
    for (let seed = 0; seed < 6; seed++) {
      const r = reset(mirror, seed);
      function go(d, jump = false) {
        while (r.d < d) {
          tick(r, { pedal: true, turn: 0, jump }, 1 / 60);
          jump = false;
        }
      }
      go(141);
      go(164.6, true);
      go(310, true);
      assert.ok(r.meteor > 0);
      assert.equal(r.bursts, 1);
    }
});

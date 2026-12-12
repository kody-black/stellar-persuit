import test from "node:test";
import assert from "node:assert/strict";
import { reset } from "./ride.js";
import { reward } from "./rewards.js";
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

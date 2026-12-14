import test from "node:test";
import assert from "node:assert/strict";
import { visibility } from "../../src/rendering/visibility.js";
test("clear air extends scenery only, without exposing the chunk boundary", () => {
  for (const q of [0.88, 1, 1.28, 1.6, 2]) {
    for (const rain of [0, 0.3, 0.7, 1]) {
      const { fog, distance } = visibility(0.017, rain, q);
      assert.ok(distance >= 160 && distance <= 260);
      assert.ok(Math.exp(-((fog * distance) ** 2)) < 0.009);
    }
  }
  assert.equal(visibility(0.017, 1, 2).fog, 0.017);
  assert.equal(visibility(0.025, 0, 2).distance, 160);
  assert.ok(visibility(0.017, 0, 2).distance > 259);
});

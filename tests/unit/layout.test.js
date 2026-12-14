import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { reset } from "../../src/gameplay/ride.js";
import { layout, seedCount } from "../../src/world/layout.js";
test("original twelve replay layouts stay identical", () => {
  const hash = createHash("sha256");
  for (let seed = 0; seed < 6; seed++)
    for (const mirror of [-1, 1]) {
      const { course, pickups, hazards, comet } = reset(mirror, seed);
      hash.update(JSON.stringify([course, pickups, hazards, comet]));
    }
  assert.equal(
    hash.digest("hex"),
    "bfccc47bc039beb396fc75af935e4d3d42c0ae7e01eee635c33019df84b1690b",
  );
});
test("every combination has a distinct seed", () => {
  assert.equal(
    new Set(
      Array.from({ length: seedCount }, (_, i) => JSON.stringify(layout(i))),
    ).size,
    774,
  );
});

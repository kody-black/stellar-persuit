import test from "node:test";
import assert from "node:assert/strict";
import { metres, kmh, remaining, summit } from "../../src/world/route-length.js";
import { cruise, sprint } from "../../src/gameplay/ride.js";

test("bike computer uses one scale for speed, elapsed time and distance", () => {
  assert.equal(kmh(0), 0);
  assert.equal(kmh(cruise), 36);
  assert.equal(kmh(sprint), 52);
  assert.equal(remaining(0), 1400);
  assert.equal(
    remaining(0) - remaining(cruise * 60),
    (kmh(cruise) * 1000) / 60,
  );
  for (let d = 0; d <= summit; d += 0.25)
    assert.equal(Math.floor(metres(d)) + remaining(d), 1400);
  assert.equal(remaining(summit - 0.01), 1);
  assert.equal(remaining(summit), 0);
  assert.equal(remaining(summit + 1), 0);
});

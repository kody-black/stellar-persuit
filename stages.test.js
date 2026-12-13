import test from "node:test";
import assert from "node:assert/strict";
import { stages, stage, patterns } from "./stages.js";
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

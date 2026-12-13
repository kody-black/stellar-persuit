import test from "node:test";
import assert from "node:assert/strict";
import { valid } from "../../../server/analytics/server.js";
test("bounded snapshots and read credentials", () => {
  const id = crypto.randomUUID(),
    e = {
      id,
      stage: 6,
      seconds: 115,
      load: 0,
      ranked: false,
      shares: false,
      hits: 3,
      jumps: 5,
      stars: 66,
    };
  const body = {
    visitor: crypto.randomUUID(),
    mobile: true,
    events: [e],
  };
  assert.ok(valid(body));
  for (const patch of [
    { stage: 7 },
    { seconds: -1 },
    { jumps: null },
    { id: [] },
  ]) {
    assert.ok(!valid({ ...body, events: [{ ...e, ...patch }] }));
  }
  assert.ok(!valid({ ...body, events: Array(9).fill(e) }));
  assert.ok(!valid({ ...body, code: null }));
  assert.ok(!valid({ code: "bad" }));
  assert.ok(valid({ code: "a".repeat(32) }));
});

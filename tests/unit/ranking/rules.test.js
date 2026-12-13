import test from "node:test";
import assert from "node:assert/strict";
import { nickname, compare } from "../../../src/gameplay/rules.js";
test("normalize visible aliases before ranking", () => {
  assert.equal(nickname(" 星尘Ａ1 "), "星尘A1");
  for (const s of [
    null,
    {},
    "x",
    "___",
    "a b",
    "<b>",
    "换\n行",
    "a".repeat(13),
  ])
    assert.equal(nickname(s), null);
});
import { speedBonus } from "../../../src/gameplay/scoring.js";
test("combined points before time and stable ties", () => {
  assert.deepEqual([10000,11000,14999,15000,18000].map(speedBonus), [30000,24000,6,0,0]);
  const a = { score: 25000, cs: 11000 },
    b = { score: 30000, cs: 12000 },
    c = { score: 31000, cs: 12000 };
  assert.deepEqual([b, c, a].sort(compare), [a, c, b]);
  assert.equal(compare(a, a), 0);
});

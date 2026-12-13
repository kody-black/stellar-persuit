import test from "node:test";
import assert from "node:assert/strict";
import { nickname, compare } from "./rules.js";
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
test("points before time and stable ties", () => {
  const a = { score: 3, cs: 30 },
    b = { score: 2, cs: 20 },
    c = { score: 3, cs: 31 };
  assert.deepEqual([b, c, a].sort(compare), [a, c, b]);
  assert.equal(compare(a, a), 0);
});

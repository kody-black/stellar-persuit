import test from "node:test";
import assert from "node:assert/strict";
import { sensitive } from "../../../server/ranking/sensitive.js";

test("built-in lexicon accepts an ordinary nickname and rejects a listed one", () => {
  assert.equal(sensitive("星尘"), false);
  assert.equal(sensitive("法轮功"), true);
  assert.equal(sensitive("法_轮_功"), true);
});

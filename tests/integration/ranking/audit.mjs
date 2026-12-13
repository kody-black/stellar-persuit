import { tick, reset, finish } from "../../../src/gameplay/ride.js";
import { jumpAt } from "../../helpers/ridge-input.mjs";
import { recorder, endpoint, createToken } from "../../../src/services/client.js";
import { replay } from "../../../server/ranking/replay.js";
import assert from "node:assert/strict";
const scores = [];
let run;
for (let seed = 0; seed < 6; seed++)
  for (const mirror of [-1, 1]) {
    const log = recorder(),
      r = reset(mirror, seed);
    for (let i = 0; i < 15000 && r.d < finish; i++) {
      const a = {
        pedal: true,
        turn: 0,
        level: 3,
        auto: false,
        jump: jumpAt(r),
      };
      const dt = i % 2 ? 1 / 60 : 1 / 90;
      log.step(a, dt);
      tick(r, a, dt);
    }
    assert.equal(r.d, finish);
    run = log.finish(r);
    assert.deepEqual(replay(run), {
      score: r.score,
      cs: Math.round(r.elapsed * 100),
    });
    scores.push(r.score);
  }
console.log(
  "12 layouts replayed",
  Math.min(...scores),
  Math.max(...scores),
  "payload",
  JSON.stringify(run).length,
);
if (process.argv.includes("--cloud")) {
  const probe = async (payload) => {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://kody-black.github.io",
      },
      body: JSON.stringify(payload),
    });
    console.log(r.status, r.headers.get("access-control-allow-origin"));
    const data = await r.json();
    return data;
  };
  const body = {
    name: "星尘",
    token: createToken(),
    run: { ...run, score: -1 },
  };
  const invalid = await probe(body);
  assert.equal(invalid.error, "invalid");
  const board = await probe({});
  assert.ok(board.rows.length <= 100);
  console.log("Rejected invalid score, rows", board.rows.length);
}

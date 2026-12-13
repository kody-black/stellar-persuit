import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
import { tick, reset, finish } from "../../../src/gameplay/ride.js";
import { jumpAt } from "../../helpers/ridge-input.mjs";
import { valid } from "../../../server/analytics/server.js";
import { endpoint } from "../../../src/services/client.js";
test("one page, restart, pause, real full ride and rank acknowledgement", () => {
  const calls = [],
    listeners = {},
    window = {},
    storage = new Map();
  const addEventListener = (name, f) => (listeners[name] = f);
  const toggle = { closest: () => ({}), addEventListener };
  runInNewContext(readFileSync("public/telemetry.js", "utf8"), {
    window,
    addEventListener,
    document: {
      getElementById: () => toggle,
      body: { dataset: {}, classList: { contains: () => false } },
      addEventListener,
    },
    crypto,
    performance,
    URLSearchParams,
    location: new URL(
      "https://kody-black.github.io/stellar-persuit/?from=xhs&private=secret",
    ),
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    setTimeout: () => 1,
    clearTimeout() {},
    fetch: (url, { body }) => {
      calls.push({ url, body });
      return Promise.resolve();
    },
  });
  const c = window.usageStats;
  let r = reset();
  c.mode("ride", r);
  tick(r, { pedal: true, turn: 0 }, 1 / 60);
  c.mode("pause", r);
  c.mode("ride", r);
  r = reset();
  c.mode("ride", r);
  for (let i = 0; i < 15000 && r.d < finish; i++) {
    const before = r.hit;
    tick(r, { pedal: true, turn: 0, jump: jumpAt(r) }, 1 / 60);
    c.step(r, finish, r.hit > before);
  }
  assert.equal(r.d, finish);
  c.mode("end", r);
  listeners["stellar-ranked"]();
  listeners.pagehide();
  assert.equal(calls.length, 2);
  for (const { url, body } of calls) {
    assert.equal(url, endpoint);
    assert.ok(valid(JSON.parse(body).metrics));
    assert.doesNotMatch(body, /secret|token|name/);
  }
  const events = JSON.parse(calls[0].body).metrics.events;
  assert.deepEqual(
    events.map((e) => e.stage),
    [1, 2, 6],
  );
  assert.equal(events[2].seconds, Math.round(r.elapsed));
  const ranked = JSON.parse(calls[1].body).metrics.events[0];
  assert.ok(ranked.ranked);
  assert.equal(ranked.id, events[2].id);
});

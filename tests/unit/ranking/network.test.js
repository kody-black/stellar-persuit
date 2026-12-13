import test from "node:test";
import assert from "node:assert/strict";
import { networkTag, limiter } from "../../../server/ranking/network.js";
const headers = (ip, proxy = "1.1.1.1") => ({
  "x-forwarded-for": ip + ", " + proxy,
  "x-real-ip": proxy,
});
const tag = (ip, t = 0) => networkTag(headers(ip), "key", t);
test("only verified suffix, no private or ambiguous fallback", () => {
  for (const h of [
    {},
    { "x-real-ip": "8.8.8.8" },
    headers("1.1.1.1"),
    headers("127.0.0.1"),
    headers("bad"),
    headers("fe80::2"),
    headers("::ffff:192.168.0.1"),
    { ...headers("8.8.8.8"), "x-real-ip": "9.9.9.9" },
  ])
    assert.equal(networkTag(h, "key"), undefined);
  assert.ok(tag("8.8.8.8"));
  assert.deepEqual(tag("8.8.8.8"), tag("9.9.9.9, 8.8.8.8"));
  assert.deepEqual(tag("8.8.8.8"), tag("::ffff:8.8.8.8"));
  assert.ok(tag("2606:4700::1"));
  assert.deepEqual(tag("2606:4700::1"), tag("2606:4700:0:0::1"));
  assert.notEqual(tag("8.8.8.8", 57600000).hash, tag("8.8.8.8", 57599999).hash);
});
test("separate limits for shared connections, reset after one minute", () => {
  const limit = limiter(),
    a = tag("8.8.8.8");
  for (const [kind, max] of [
    ["submit", 30],
    ["read", 120],
    ["collect", 240],
    ["admin", 30],
  ]) {
    for (let i = 0; i < max; i++) assert.equal(limit(a, kind, 0), false);
    assert.equal(limit(a, kind, 1), true);
    assert.equal(limit(tag("9.9.9.9"), kind, 1), false);
    assert.equal(limit(undefined, kind, 1), false);
    assert.equal(limit(a, kind, 60000), false);
  }
});

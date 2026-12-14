import { guidance } from "../../src/ui/guidance.js";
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
test("four star routes preserve reward timing and value", () => {
  const key = (r) => r.pickups.map(({ at, lane, gate }) => [at, lane, gate]);
  const variants = new Set();
  for (let i = 1; i <= 4; i++) {
    const r = reset(1, i * 6);
    assert.deepEqual(key(r), key(reset()));
    variants.add(
      JSON.stringify(r.pickups.filter((p) => p.at >= 1350 && p.at <= 1390)),
    );
  }
  assert.equal(variants.size, 4);
});
test("both hazard arrangements guide riders onto the clear shoulder", () => {
  for (const seed of [6, 30]) {
    const r = reset(1, seed);
    for (const at of [314, 1420]) {
      const p = r.patterns.find((p) => p.at === at);
      const star = r.pickups.find((s) => s.at === at - (at === 314 ? 4 : 6));
      assert.ok(Math.abs(star.x - p.x) > p.width);
    }
    assert.deepEqual(
      r.pickups.filter((p) => p.at >= 1520 && p.at <= 1560),
      reset().pickups.filter((p) => p.at >= 1520 && p.at <= 1560),
    );
  }
});
test("event gates and moving obstacles share the safe line", () => {
  for (let i = 0; i < 32; i++) {
    const r = reset(1, 6 * (1 + i));
    assert.ok(
      r.pickups.find((p) => p.at === 1030).x *
        r.patterns.find((p) => p.kind === "gravel").x <
        0,
    );
    for (const at of [670, 1410]) {
      const gate = r.pickups.find((p) => p.gate && p.at === at);
      const p = r.patterns.find((p) => p.at > at);
      assert.ok(p.x * gate.x < 0);
      if (at === 670) assert.ok(r.rockSide * gate.x > 0);
    }
  }
});
test("ridge sequences keep ramps on vault side and stars on passing side", () => {
  for (const bits of [0, 32, 64, 96]) {
    const r = reset(1, (1 + bits) * 6);
    for (const [at, x] of r.hazards.filter(([at]) => at >= 2680)) {
      const stars = r.pickups.filter((p) => p.at >= at - 45 && p.at < at);
      assert.equal(stars.length, 5);
      assert.ok(stars.every((p) => p.x * x < 0));
      const pad = r.pads.find((p) => p.at === at - 16);
      if (pad) assert.ok(x * pad.x > 0);
    }
  }
});
test("crosswind guidance reverses with lateral force and preserves legacy direction", () => {
  for (const [seed, arrow] of [
    [0, "←"],
    [6, "←"],
    [54, "→"],
  ]) {
    const r = reset(-1, seed);
    assert.ok(guidance({ ...r, d: 1160 }, false).endsWith(arrow));
  }
});

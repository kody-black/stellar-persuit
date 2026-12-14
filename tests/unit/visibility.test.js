import test from "node:test";
import assert from "node:assert/strict";
import { visibility } from "../../src/rendering/visibility.js";
test("clear air extends scenery only, without exposing the chunk boundary", () => {
  for (const q of [0.88, 1, 1.28, 1.6, 2]) {
    for (const rain of [0, 0.3, 0.7, 1]) {
      const { fog, distance } = visibility(0.017, rain, q);
      assert.ok(distance >= 160 && distance <= 260);
      assert.ok(Math.exp(-((fog * distance) ** 2)) < 0.009);
    }
  }
  assert.equal(visibility(0.017, 1, 2).fog, 0.017);
  assert.equal(visibility(0.025, 0, 2).distance, 160);
  assert.ok(visibility(0.017, 0, 2).distance > 259);
});

import { BufferGeometry, Float32BufferAttribute } from "three";
import {
  crag,
  forestCards,
  slopeLOD,
} from "../../src/rendering/environment/verge.js";

test("distant slopes share attributes and retain the complete edge at both ends", () => {
  for (const rows of [21, 41]) {
    const geo = new BufferGeometry();
    geo.setAttribute(
      "position",
      new Float32BufferAttribute(new Float32Array(rows * 81 * 3), 3),
    );
    const far = slopeLOD(geo);
    assert.equal(far.attributes.position, geo.attributes.position);
    const indices = new Set(far.index.array);
    assert.equal(far.index.count, 80 * (rows - 1) * 3);
    assert.equal(Math.max(...indices), rows * 81 - 1);
    for (let i = 0; i < 81; i++) {
      assert.ok(indices.has(i));
      assert.ok(indices.has(i + (rows - 1) * 81));
    }
  }
});

test("forest cards retain the front plane and distant cliffs use fewer faces", () => {
  const cards = forestCards();
  assert.equal(cards.index.count, 18);
  for (let i = 0; i < 4; i++)
    assert.equal(Math.abs(cards.attributes.position.getZ(i)), 0);
  assert.ok(
    crag(1).attributes.position.count < crag().attributes.position.count,
  );
});

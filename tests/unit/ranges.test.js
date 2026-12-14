import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Texture } from "three";
import { ranges } from "../../src/rendering/environment/ranges.js";
import { cloudbank } from "../../src/rendering/effects/cloudbank.js";
import { center } from "../../src/world/mountain.js";

test("both lake ridges clear the road and meet the water", () => {
  const group = new Group();
  ranges(group, 640, 760, 2);
  assert.equal(group.children.length, 1);
  const pos = group.children[0].geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 2) {
    assert.equal(pos.getY(i), 2);
    assert.ok(pos.getY(i + 1) >= 2);
    assert.ok(pos.getX(i) - center(-pos.getZ(i)) > 6);
  }
});

test("cloud draw window expands and resets on replay without shrinking bounds", () => {
  const scene = new Group();
  const move = cloudbank(scene, () => new Texture());
  const valley = scene.children[2],
    layer = valley.children[0];
  const bounds = layer.boundingSphere.clone();
  move(1690);
  const start = layer.count;
  assert.ok(start > 0 && start < layer.instanceMatrix.count);
  move(2100);
  assert.equal(layer.count, layer.instanceMatrix.count);
  move(0);
  assert.equal(valley.visible, false);
  move(1690);
  assert.equal(layer.count, start);
  assert.ok(bounds.equals(layer.boundingSphere));
});

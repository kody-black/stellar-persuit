import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { meteorTail } from "../../src/rendering/character/tail.js";
import { quiet } from "../../src/world/route-length.js";

test("流星尾迹保留后轮历史，转向腾空只移动前端，重开与减弱动效清除历史", () => {
  const scene = new Scene();
  const tail = meteorTail(scene);
  const [mesh] = scene.children;
  const pos = mesh.geometry.attributes.position;
  const r = {
    d: 100,
    choices: [],
    x: 0,
    height: 0,
    lean: 0,
    vertical: 0,
    meteor: 1,
    elapsed: 5,
  };
  function step(reduced = false) {
    r.d += 0.25;
    tail.sample(r, reduced);
    tail.draw(r, reduced);
  }
  for (let i = 0; i < 40; i++) step();
  assert.ok(mesh.visible);
  const mid = (i) => (pos.getX(i) + pos.getX(i + 1)) / 2;
  const x = mid(0),
    oldCenter = mid(36),
    y = pos.getY(0);
  r.x = 1;
  r.d += 0.7; // With step(), advance exactly one quarter of the ribbon.
  r.height = 1;
  step();
  assert.ok(mid(0) > x + 0.5 && pos.getY(0) > y + 0.5);
  assert.ok(Math.abs(mid(pos.count - 2) - oldCenter) < 0.002);
  assert.ok(pos.getZ(pos.count - 2) > pos.getZ(0) + 3);
  assert.ok(pos.array.every(Number.isFinite));
  assert.equal(mesh.geometry.attributes.position, pos);
  tail.draw({ ...r }, false);
  assert.equal(mesh.visible, false);
  step(true);
  assert.equal(mesh.visible, false);
  step();
  assert.equal(mesh.visible, false);
  step();
  assert.ok(mesh.visible);
  r.d = quiet;
  step();
  assert.equal(mesh.visible, false);
});

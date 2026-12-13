import test from "node:test";
import assert from "node:assert/strict";
import { arrivalShot } from "../../src/rendering/camera/arrival.js";
test("finish matches incoming speed and passes above rider before results", () => {
  for (const speed of [0, 25, 36]) {
    let last = arrivalShot(0, speed);
    assert.equal(last.speed, speed);
    assert.equal(last.coast + last.push + last.pitch, 0);
    for (let i = 1; i <= 300; i++) {
      const next = arrivalShot(i / 60, speed);
      for (const k of ["push", "coast", "rise", "sky", "stars"])
        assert.ok(next[k] >= last[k]);
      assert.ok(next.opacity <= last.opacity);
      assert.ok(next.coast + next.push - last.coast - last.push < 0.65);
      if (next.push > 5) assert.ok(next.rise > 1);
      if (next.results) assert.equal(next.opacity, 0);
      last = next;
    }
    assert.equal(last.results, true);
    assert.equal(last.stars, 1);
    assert.ok(last.coast + last.push < 50);
  }
});
test("reduced motion goes straight to the sky", () => {
  const shot = arrivalShot(0, 36, true);
  assert.ok(shot.results && shot.stars === 1 && shot.opacity === 0);
});

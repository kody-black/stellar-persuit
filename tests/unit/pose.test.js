import { legPose } from "../../src/rendering/character/pose.js";
import test from "node:test";
import assert from "node:assert/strict";
test("knees stay forward and segments keep their lengths through a revolution", () => {
  for (let i = 0; i <= 360; i++)
    for (const side of [-1, 1]) {
      const { hip, knee, foot } = legPose((i * Math.PI) / 180, side);
      for (const p of [hip, foot])
        assert.ok(
          Math.abs(Math.hypot(...p.map((v, j) => v - knee[j])) - 0.398) < 1e-8,
        );
      assert.ok(knee[2] < hip[2]);
    }
});
import { posture } from "../../src/rendering/character/pose.js";
test("standing climbs and landings preserve reach across the pedal cycle", () => {
  for (let i = 0; i < 360; i++)
    for (const side of [-1, 1])
      for (const terrain of [
        [0.2, 0, 0],
        [-0.2, 1, 0],
        [0, 0, 1],
      ]) {
        const phase = (i * Math.PI) / 180;
        const { lift } = posture(
          phase,
          terrain[0],
          32,
          terrain[1],
          terrain[2],
          1,
          0,
        );
        const { hip, knee, foot } = legPose(phase, side, lift);
        for (const p of [hip, foot])
          assert.ok(
            Math.abs(Math.hypot(...p.map((v, j) => v - knee[j])) - 0.398) <
              1e-8,
          );
      }
});

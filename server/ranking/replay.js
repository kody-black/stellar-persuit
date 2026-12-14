import { seedCount } from "../../src/world/layout.js";
import { tick, finish, reset } from "../../src/gameplay/ride.js";
import {
  maxSteps,
  version,
  maxMask,
  decodeAction,
} from "../../src/gameplay/protocol.js";
export function replay(run) {
  if (
    run?.version !== version ||
    ![1, -1].includes(run.mirror) ||
    !Number.isInteger(run.seed) ||
    run.seed < 0 ||
    run.seed >= seedCount ||
    !Array.isArray(run.frames)
  )
    return null;
  let r = reset(run.mirror, run.seed),
    steps = 0;
  for (const frame of run.frames) {
    if (!Array.isArray(frame) || frame.length !== 5) return null;
    const [dt, turn, bits, level, count] = frame;
    if (
      !Number.isFinite(dt) ||
      dt <= 0 ||
      dt > 1 / 60 ||
      !Number.isFinite(turn) ||
      Math.abs(turn) > 1 ||
      !Number.isInteger(bits) ||
      bits < 0 ||
      bits > maxMask ||
      !Number.isInteger(level) ||
      level < 1 ||
      level > 5 ||
      !Number.isInteger(count) ||
      count < 1 ||
      (steps += count) > maxSteps
    )
      return null;
    const action = decodeAction(turn, level, bits);
    for (let i = 0; i < count; i++) {
      if (r.d >= finish) return null;
      tick(r, action, dt);
    }
  }
  if (r.d !== finish) return null;
  return { score: r.score, cs: Math.round(r.elapsed * 100) };
}

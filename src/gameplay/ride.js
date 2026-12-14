import {
  eventLine,
  layout,
  trail,
  ridgeSide,
  ridgeItem,
} from "../world/layout.js";
import { climate, windOffset } from "../world/weather.js";
import { edge, breach, overGap } from "../world/edges.js";
import { patterns, damage, lateral, safeLine } from "../world/stages.js";
import { barrierScale } from "../world/ridge.js";
import { reward, ignite, impactCost } from "./rewards.js";
import {
  forks,
  hazards,
  clamp,
  rewards,
  obstacleX,
  active,
  pickupX,
} from "../world/course.js";
export * from "../world/course.js";
import { journey, line } from "../world/journey.js";
import {
  rockAt,
  rockX,
  comet,
  catchComet,
  catchWind,
} from "../world/events.js";
import { brace, trick, breakChain } from "./tricks.js";
import { carve, lineLoss } from "./corners.js";
import { grade } from "../world/mountain.js";
import { checkpoints, recordSplit } from "./pace.js";
import { award } from "./badges.js";
import { slalom } from "../world/slalom.js";
import { jumps, airtime } from "./jumps.js";
export const finish = checkpoints.at(-1);
export const cruise = 25,
  sprint = 36;
export function reset(mirror = 1, seed = 0) {
  const { order, bits } = layout(seed);
  const course = journey(order);
  const pieces = patterns(seed, mirror);
  return {
    mirror,
    seed,
    course,
    rockSide: bits >= 0 ? (bits & 16 ? 1 : -1) : mirror,
    windSide: bits >= 0 ? (bits & 8 ? -1 : 1) : mirror,
    gustSide: bits >= 0 && bits & 8 ? -1 : 1,
    patterns: pieces,
    pads: jumps.map((p) => ridgeItem(p, bits)),
    hazards: [
      ...hazards.map((item) =>
        ridgeSide(item[0], bits) < 0 ? [item[0], -item[1]] : item,
      ),
      ...pieces.map((p) => [p.at, p.x, false, undefined, p]),
    ],
    comet: comet(order, mirror),
    caught: false,
    pickups: rewards.map((item) =>
      safeLine(
        eventLine(trail(ridgeItem(line(course, item), bits), bits), bits),
        pieces,
      ),
    ),
    badges: [],
    notice: 0,
    medal: "",
    flag: 0,
    chain: 0,
    courses: 0,
    magnet: 0,
    flagFlash: 0,
    flagHit: false,
    d: 0,
    x: 0,
    v: 0,
    lean: 0,
    hit: 0,
    skid: 0,
    choices: [],
    elapsed: 0,
    splits: [],
    stars: 0,
    combo: 0,
    best: 0,
    score: 0,
    meter: 0,
    meteor: 0,
    bursts: 0,
    energy: 0,
    boost: 0,
    flash: 0,
    gates: 0,
    bullseyes: 0,
    height: 0,
    vertical: 0,
    land: 0,
    wind: 0,
    jumps: 0,
    streak: 0,
    topStreak: 0,
    chainTime: 0,
    move: "",
    spark: 0,
    attempted: false,
    precision: false,
    perfect: false,
    precise: 0,
    vault: false,
    manual: false,
    freeLand: false,
    clears: 0,
    clearFlash: 0,
    carves: 0,
    carving: false,
    carveFlash: 0,
    launch: 0,
    paired: false,
    doubleLand: false,
    close: 0,
    passes: 0,
    buffer: 0,
    jumpQueue: 0,
  };
}
export function tick(r, input, dt) {
  if (r.d >= finish) return;
  dt = clamp(dt, 0, 0.1);
  if (r.elapsed || input.pedal || r.v) r.elapsed += dt;
  for (const key of [
    "magnet",
    "meteor",
    "carveFlash",
    "clearFlash",
    "chainTime",
    "spark",
    "flagFlash",
    "hit",
    "skid",
    "flash",
    "boost",
    "close",
    "land",
    "buffer",
    "jumpQueue",
  ])
    r[key] = Math.max(0, r[key] - dt);
  if (input.jump && !r.height && !r.vertical) r.jumpQueue = 0.14;
  if (input.brake || r.hit) r.jumpQueue = 0;
  if (input.boost) r.buffer = 0.36;
  if (input.brake) r.buffer = 0;
  const auto = input.auto && input.pedal && !input.brake && !r.hit;
  if ((r.buffer || auto) && r.energy >= 5 && !r.boost && !r.meteor) {
    r.buffer = 0;
    r.energy = 0;
    r.boost = 3;
  }
  if (input.brake) r.boost = 0;
  const descent = Math.max(0, -grade(r.d));
  const rushing = r.boost || r.meteor;
  const target = (rushing ? sprint : cruise + descent * 40) - lineLoss(r);
  if (input.brake) r.v = Math.max(0, r.v - 28 * dt);
  else if (input.pedal || rushing) {
    // Ease towards the line speed; never snap to it on a sudden steer.
    r.v =
      r.v > target
        ? Math.max(target, r.v - 10 * dt)
        : Math.min(target, r.v + (rushing ? 22 : 12) * dt);
  } else r.v = Math.max(0, r.v + (-4 + descent * 14) * dt);
  const wet = climate(r.course, r.d).rain * clamp((r.d - 150) / 100);
  const nextD = r.d + r.v * dt;
  if (r.x < edge(nextD, -1) && !r.height && r.v > 12)
    r.v = Math.max(0, r.v - 15 * dt);
  const speed = clamp((r.v - 25) / 11);
  const response = !input.turn
    ? 26
    : input.turn * r.lean < 0
      ? 19
      : 13 - speed * 2.4;
  r.lean +=
    (input.turn - r.lean) *
    (1 - Math.exp(-response * dt * (1 - wet * 0.08) * (r.skid ? 0.68 : 1)));
  r.x = clamp(
    r.x +
      windOffset(nextD, r.gustSide) -
      windOffset(r.d, r.gustSide) +
      r.lean *
        dt *
        Math.min([4.1, 4.9, 5.7, 6.5, 7.4][input.level - 1] ?? 5.7, r.v),
    edge(nextD, -1),
    edge(nextD, 1),
  );
  if (
    r.jumpQueue &&
    !r.vertical &&
    !r.height &&
    !r.land &&
    !r.hit &&
    !input.brake &&
    r.v >= 12 &&
    finish - r.d > 42
  ) {
    r.jumpQueue = 0;
    r.manual = true;
    r.vertical = 5.4;
  }
  if (input.jump && r.height) brace(r);
  airtime(r, dt);
  const before = r.d;
  r.d = Math.min(finish, r.d + r.v * dt);
  recordSplit(r, before);
  if (overGap(r.d) && r.x < breach.lip && !r.height) {
    if (!r.gapHit) {
      crash(r);
      r.gapHit = true;
    }
    r.x = breach.lip + 0.15;
  }
  slalom(r, before);
  const crossed = (at) => before < at && r.d >= at;
  for (const f of forks) if (crossed(f)) r.choices.push(r.x < 0 ? -1 : 1);

  for (const pad of r.pads) {
    if (!crossed(pad.at) || !active(r, pad.lane, pad.at)) continue;
    if (pad.pair === 1) r.paired = false;
    if (
      !r.vertical &&
      !r.height &&
      Math.abs(r.x - pad.x) <= 1.24 &&
      r.v >= 12 &&
      !input.brake
    ) {
      r.jumpQueue = 0;
      r.launch = pad.pair || 0;
      r.vertical = pad.bridge
        ? 5.8
        : pad.vault
          ? 5.6
          : 4.65 + (pad.pair ? descent * 4 : 0);
    }
  }

  for (const item of r.pickups) {
    const { at, lane, gate } = item;
    if (!crossed(at) || !active(r, lane, at)) continue;
    if (Math.abs(pickupX(r, item) - r.x) > (gate ? 1.65 : 1.1)) {
      if (!gate) r.combo = 0;
      continue;
    }
    if (gate) {
      r.boost = Math.max(2, r.boost);
      r.gates++;
      reward(r, "gate");
      if (Math.abs(item.x - r.x) <= 0.48) {
        r.bullseyes++;
        r.boost = Math.min(3, r.boost + 0.55);
        trick(r, "穿心");
      }
    } else {
      r.stars++;
      r.best = Math.max(++r.combo, r.best);

      reward(r, "star");
      r.flash = 0.32;
    }
  }
  catchComet(r, before);
  catchWind(r, before, input.brake);
  for (const item of r.hazards) {
    const [at, , odd, lane, piece] = item;
    if (!active(r, lane, at) || !crossed(at)) continue;
    const rock = at === rockAt;
    const gap =
      Math.abs(
        (piece
          ? lateral(piece, at)
          : rock
            ? rockX(at, r.rockSide)
            : obstacleX(item, r.elapsed)) - r.x,
      ) -
      (piece?.width ??
        (rock ? 0.92 : odd ? 1.22 : 0.25 + 1.3 * barrierScale(at)));
    if (piece?.kind === "water" || piece?.kind === "gravel") {
      if (gap < 0 && !r.height) {
        r.v *= piece.kind === "water" ? 0.82 : 0.68;
        r.skid = 0.55;
      }
      continue;
    }
    if (!odd && gap < 0 && r.height >= (piece?.kind === "log" ? 0.74 : 1.12)) {
      r.vault = true;
      trick(r, "越障");
      r.clears++;
      r.clearFlash = 0.75;
      reward(r, "vault");
    } else if (gap < 0) {
      crash(r);
    } else if (gap < 0.58 && r.v >= 15) {
      r.close = 0.85;
      trick(r, "擦身");
      r.passes++;
      reward(r, "pass");
    }
  }
  carve(r, before, input.brake);
  award(r, dt);
  ignite(r, input.brake);
  if (r.d === finish) {
    r.meteor = 0;
    r.v = 0;
    r.boost = 0;
  }
}

function crash(r) {
  if (!damage(r)) return;
  r.score = Math.max(0, r.score - impactCost);
  r.v *= 0.36;
  breakChain(r);
  r.meteor = 0;
  r.meter = Math.max(0, r.meter - 15);
  r.hit = 0.85;
  r.paired = false;
  r.combo = 0;
  r.boost = 0;
  r.buffer = 0;
}

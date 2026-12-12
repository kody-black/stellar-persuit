import { journey, line } from "./journey.js";
import { rockAt, rockX, comet, catchComet, catchWind } from "./events.js";
import { brace, trick, breakChain } from "./tricks.js";
import { carve, lineLoss } from "./corners.js";
import { grade } from "./mountain.js";
import { checkpoints, recordSplit } from "./pace.js";
import { award } from "./badges.js";
import { slalom, starX } from "./slalom.js";
import { jumps, airtime } from "./jumps.js";
export const finish = checkpoints.at(-1),
  forks = [395, 1130];
export const obstacles = [
  [155, 0],
  [278, -2],
  [492, 0, false, 1],
  [570, 1.8, true, -1],
  [786, 1, true],
  [965, -1],
  [1230, 0, true, -1],
  [1290, -2, false, 1],
  [1480, 0],
  [1600, 2, true],
];
const hazards = [...obstacles, [rockAt]];
export const clamp = (x, m = 0, M = 1) => Math.min(M, Math.max(m, x));
export const branchLength = 210;
// Ease out to two independent roads, hold the gap, then merge tangentially.
export function split(d) {
  for (const f of forks) {
    const u = Math.min(d - f, f + branchLength - d);
    if (u > 0) {
      const t = clamp(u / 72);
      return 17 * t * t * (3 - 2 * t);
    }
  }
  return 0;
}
export function route(d) {
  return forks.findIndex((f) => d >= f && d < f + branchLength);
}
export const cruise = 25,
  sprint = 36;
// Each trail describes a line through the road, not a random spawn.
const trails = [
  [32, 0, 0],
  [90, 0, 2.3],
  [185, 2.3, -1.4],
  [290, 1.5, 0],
  [426, -1, -2, -1],
  [468, -2, -1, -1],
  [526, -1, -2, -1],
  [610, 0, 2],
  [687, 2, -2.4],
  [800, -2, 1.5],
  [890, 2, 1],
  [1000, 1, -2],
  [1075, -2, 0],
  [1161, 0, -2, -1],
  [1200, -2, -2.7, -1],
  [1265, -2, 1, -1],
  [1350, 1, 2],
  [1440, 2, 2],
  [1520, 2, -2],
  [1610, -2, 0],
  [1715, 0, 0],
];
export const rewards = trails.flatMap(([start, x, end, lane]) =>
  Array.from({ length: 5 }, (_, i) => ({
    at: start + i * 10,
    x: x + ((end - x) * i) / 4,
    lane,
  })),
);
for (const [at, x, lane] of [
  [225, -1.5],
  [455, 2.3, 1],
  [528, -1.85, 1],
  [670, 2],
  [875, 2],
  [1180, 1.9, 1],
  [1245, -1.85, 1],
  [1410, 2],
  [1680, 0],
]) {
  rewards.push({ at, x, lane, gate: true });
}
rewards.sort((a, b) => a.at - b.at);

export const obstacleX = ([at, x, odd], t) =>
  odd ? clamp(x + Math.sin(t * 1.65 + at) * 1.65, -2.9, 2.9) : x;
export function reset(mirror = 1, seed = 0) {
  const course = journey(seed);
  return {
    mirror,
    seed,
    course,
    comet: comet(seed, mirror),
    caught: false,
    pickups: rewards.map((item) => line(course, item)),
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
    choices: [],
    elapsed: 0,
    splits: [],
    stars: 0,
    combo: 0,
    best: 0,
    score: 0,
    energy: 0,
    boost: 0,
    flash: 0,
    gates: 0,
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
  };
}
export function tick(r, input, dt) {
  if (r.d >= finish) return;
  dt = clamp(dt, 0, 0.1);
  if (r.elapsed || input.pedal || r.v) r.elapsed += dt;
  for (const key of [
    "magnet",
    "carveFlash",
    "clearFlash",
    "chainTime",
    "spark",
    "flagFlash",
    "hit",
    "flash",
    "boost",
    "close",
    "land",
    "buffer",
  ])
    r[key] = Math.max(0, r[key] - dt);
  if (input.boost) r.buffer = 0.36;
  if (input.brake) r.buffer = 0;
  const auto = input.auto && input.pedal && !input.brake && !r.hit;
  if ((r.buffer || auto) && r.energy >= 5 && !r.boost) {
    r.buffer = 0;
    r.energy = 0;
    r.boost = 3;
  }
  if (input.brake) r.boost = 0;
  const descent = Math.max(0, -grade(r.d));
  const target = (r.boost ? sprint : cruise + descent * 40) - lineLoss(r);
  if (input.brake) r.v = Math.max(0, r.v - 28 * dt);
  else if (input.pedal || r.boost) {
    // Ease towards the line speed; never snap to it on a sudden steer.
    r.v =
      r.v > target
        ? Math.max(target, r.v - 10 * dt)
        : Math.min(target, r.v + (r.boost ? 22 : 12) * dt);
  } else r.v = Math.max(0, r.v + (-4 + descent * 14) * dt);
  r.lean +=
    (input.turn - r.lean) * (1 - Math.exp((input.turn ? -13 : -22) * dt));
  r.x = clamp(
    r.x +
      r.lean *
        dt *
        Math.min([4.1, 4.9, 5.7, 6.5, 7.4][input.level - 1] ?? 5.7, r.v),
    -3.5,
    3.5,
  );
  if (
    input.jump &&
    !r.vertical &&
    !r.height &&
    !r.land &&
    !r.hit &&
    !input.brake &&
    r.v >= 12 &&
    finish - r.d > 42
  ) {
    r.manual = true;
    r.vertical = 5.4;
  }
  if (input.jump && r.height) brace(r);
  airtime(r, dt);
  const before = r.d;
  r.d = Math.min(finish, r.d + r.v * dt);
  recordSplit(r, before);
  slalom(r, before);
  const crossed = (at) => before < at && r.d >= at;
  for (const f of forks) if (crossed(f)) r.choices.push(r.x < 0 ? -1 : 1);
  const active = (lane, at) => !lane || lane === r.choices[route(at)];
  for (const pad of jumps) {
    if (!crossed(pad.at) || !active(pad.lane, pad.at)) continue;
    if (pad.pair === 1) r.paired = false;
    if (
      !r.vertical &&
      !r.height &&
      Math.abs(r.x - pad.x) <= 1.24 &&
      r.v >= 12 &&
      !input.brake
    ) {
      r.launch = pad.pair || 0;
      r.vertical = 4.65;
    }
  }

  for (const { at, x, lane, gate } of r.pickups) {
    if (!crossed(at) || !active(lane, at)) continue;
    if (
      Math.abs((gate ? x : starX(r, { at, x })) - r.x) > (gate ? 1.65 : 1.1)
    ) {
      if (!gate) r.combo = 0;
      continue;
    }
    if (gate) {
      r.boost = Math.max(2, r.boost);
      r.gates++;
      r.score += 250;
    } else {
      r.stars++;
      r.best = Math.max(++r.combo, r.best);
      r.energy = Math.min(5, r.energy + 1);
      r.score += 100 + 25 * Math.min(8, r.combo - 1);
      r.flash = 0.32;
    }
  }
  catchComet(r, before);
  catchWind(r, before, input.brake);
  for (const item of hazards) {
    const [at, , odd, lane] = item;
    if (!active(lane, at) || !crossed(at)) continue;
    const rock = at === rockAt;
    const gap =
      Math.abs(
        (rock ? rockX(at, r.mirror) : obstacleX(item, r.elapsed)) - r.x,
      ) - (rock ? 0.92 : odd ? 1.22 : 1.55);
    if (!odd && gap < 0 && r.height >= 1.12) {
      r.vault = true;
      trick(r, "越障");
      r.clears++;
      r.clearFlash = 0.75;
      r.score += 220;
    } else if (gap < 0) {
      r.v *= 0.36;
      breakChain(r);
      r.hit = 0.85;
      r.paired = false;
      r.combo = 0;
      r.boost = 0;
      r.buffer = 0;
    } else if (gap < 0.58 && r.v >= 15) {
      r.close = 0.85;
      trick(r, "擦身");
      r.passes++;
      r.score += 180;
      r.energy = Math.min(5, r.energy + 1);
    }
  }
  carve(r, before, input.brake);
  award(r, dt);
  if (r.d === finish) {
    r.v = 0;
    r.boost = 0;
  }
}

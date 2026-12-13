import test from "node:test";
import assert from "node:assert/strict";
import { tick, reset } from "./ride.js";
test("sprint taps are finer without sacrificing sustained reach", () => {
  function tap(v) {
    const r = { ...reset(), v, boost: v === 36 ? 2 : 0 };
    for (let i = 0; i < 6; i++) tick(r, { pedal: true, turn: 1 }, 1 / 60);
    return r.x;
  }
  assert.ok(tap(36) < tap(25));
});
test("ground tap survives last 100ms of landing recovery once; brake cancels", () => {
  for (const brake of [false, true]) {
    const r = { ...reset(), v: 25, land: 0.1 };
    for (let i = 0; i < 10; i++)
      tick(
        r,
        { pedal: true, jump: i === 0, turn: 0, brake: brake && i === 1 },
        1 / 60,
      );
    assert.equal(r.height > 0, !brake);
    assert.equal(r.jumpQueue, 0);
  }
});
test("new forest and bridge lines leave a safe exit at full speed", () => {
  for (const [at, x] of [
    [368, -2],
    [1082, -1],
  ]) {
    const r = { ...reset(), d: at - 22, v: 36, x, boost: 2 };
    while (r.d < at + 1) tick(r, { pedal: true, turn: 0, level: 1 }, 1 / 60);
    assert.equal(r.hit, 0);
  }
});
test("night descent links both ramps at minimum sensitivity and sprint speed", () => {
  const r = { ...reset(), d: 1470, v: 36, x: 2, boost: 5 };
  let peak = 0;
  while (r.d < 1598) {
    const target = r.d < 1510 ? 2 : -2;
    tick(
      r,
      {
        pedal: true,
        turn: Math.max(-1, Math.min(1, 3 * (target - r.x))),
        level: 1,
      },
      1 / 60,
    );
    peak = Math.max(r.height, peak);
    assert.equal(r.hit, 0);
  }
  assert.ok(peak > 1.24);
  assert.equal(r.doubleLand, true);
});
test("centred gate extends sprint once without duplicating gate points", () => {
  for (const x of [2, 2.65]) {
    const r = { ...reset(), v: 25, d: 669.8, x };
    for (let i = 0; i < 3; i++) tick(r, { pedal: true, turn: 0 }, 1 / 60);
    assert.equal(r.gates, 1);
    assert.equal(r.bullseyes, x === 2 ? 1 : 0);
    assert.equal(r.boost > 2, x === 2);
    assert.equal(r.score, 250);
  }
});
import { intensity } from "./accents.js";
test("meteor music tapers with distance and with remaining duration", () => {
  const level = (d, meteor = 3) => intensity({ d, meteor });
  assert.ok(level(1680) < level(1600));
  assert.ok(level(1600, 0.2) < level(1600));
  assert.equal(level(1710), 0);
});
import { trace } from "./ghost.js";
test("only complete personal bests replay and different layouts stay isolated", () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  };
  try {
    const r = reset(),
      g = trace(r, null);
    g.save();
    assert.equal(data.size, 0);
    while (r.d < 1800) {
      tick(r, { pedal: true, turn: 0 }, 1 / 60);
      g.record();
    }
    g.save();
    const next = trace(reset(), r.splits);
    assert.ok(next.at(10).d > 200);
    assert.ok(next.at(10.06).d > next.at(10).d);
    assert.equal(next.at(18).lane, 1);
    assert.equal(trace(reset(-1), r.splits).at(10), undefined);
    assert.equal(trace(reset(1, 1), r.splits).at(10), undefined);
    assert.ok([...data.values()][0].length < 20000);
  } finally {
    delete globalThis.localStorage;
  }
});
import { today, logbook } from "./logbook.js";
test("calendar repeats by local date; only completions enter offline journal", () => {
  const days = new Set();
  for (let i = 1; i <= 12; i++) {
    const d = today(new Date(2026, 11, i));
    assert.deepEqual(d, today(new Date(2026, 11, i, 23, 59)));
    days.add(d.seed + ":" + d.mirror);
  }
  assert.equal(days.size, 12);
  const book = logbook(),
    r = reset();
  book.finish(r, today());
  assert.match(book.summary()[0], /0 次完赛/);
  while (r.d < 1800) tick(r, { pedal: true, turn: 0 }, 1 / 60);
  assert.match(book.finish(r, today()), /今日最佳/);
  assert.match(book.summary()[0], /1.8 km/);
});

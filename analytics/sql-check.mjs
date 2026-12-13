// Run against a disposable PostgreSQL-compatible database, never production.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.PGLITE || "@electric-sql/pglite");
const db = new PGlite();
try {
  const sql = ["schema", "report"]
    .map((f) => readFileSync("analytics/" + f + ".sql", "utf8"))
    .join("\n")
    .replaceAll(
      "__DIGEST__",
      createHash("sha256").update("test").digest("hex"),
    );
  await db.exec("create role anon; create role authenticated;" + sql);
  const q = async (s, p = []) => (await db.query(s, p)).rows[0]?.v;
  const code = await q("select code as v from stellar_stats.access");
  const call = (data) =>
    q("select public.stellar_metrics('test',$1) as v", [JSON.stringify(data)]);
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from stellar_stats.visits"));
  await assert.rejects(db.query("select public.stellar_metrics('wrong','{}')"));
  assert.equal((await call({ code: "bogus" })).error, "denied");
  const visitor = crypto.randomUUID();
  const e = (stage, seconds = 0) => ({
    id: crypto.randomUUID(),
    stage,
    seconds,
    shares: false,
    ranked: false,
    load: 0,
    hits: 0,
    jumps: 0,
    stars: 0,
  });
  await assert.rejects(db.query("select * from stellar_stats.networks"));
  const network = {
    day: await q(
      "select to_char(now() at time zone 'Asia/Shanghai','YYYY-MM-DD') as v",
    ),
    hash: "a".repeat(64),
  };
  const post = (...events) =>
    call({ visitor, network, mobile: true, source: "xhs", events });
  const run = e(6, 110),
    page = e(1);
  await post(page, run);
  await post(page, { ...run, stage: 3, seconds: 30 }, e(2, 10));
  let [day] = (await call({ code })).days;
  assert.equal(day.ips, 1);
  assert.deepEqual(
    [
      day.pv,
      day.uv,
      day.active,
      day.fresh,
      day.runs,
      day.finished,
      day.seconds,
      day.repeat,
    ],
    [1, 1, 1, 1, 2, 1, 120, 1],
  );
  await db.exec(
    "reset role;update stellar_stats.networks set day=day-1;update stellar_stats.visits set day=day-1;update stellar_stats.players set first_day=first_day-1;delete from stellar_stats.daily",
  );
  await post(e(2));
  const days = (await call({ code })).days;
  assert.equal(days.length, 30);
  assert.equal(days[1].ips, 1);
  assert.equal(
    Number(await q("select count(*) as v from stellar_stats.networks")),
    1,
  );
  assert.deepEqual(
    [days[0].fresh, days[0].cohort, days[0].retained, days[1].finished],
    [0, 1, 1, 1],
  );
  await db.exec(
    "select stellar_stats.archive((now() at time zone 'Asia/Shanghai')::date+31)",
  );
  assert.equal(
    Number(await q("select count(*) as v from stellar_stats.visits")),
    0,
  );
  console.log("Postgres OK");
} finally {
  await db.close();
}

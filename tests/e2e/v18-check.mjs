import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { endpoint } from "../../src/services/client.js";
import { replay } from "../../server/ranking/replay.js";
import { jumping } from "../helpers/ridge-input.mjs";

const server = readFileSync("server/ranking/server.js", "utf8");
const table = readFileSync("server/ranking/schema.sql", "utf8").split(
  "create or replace",
)[0];
assert.match(server, /createHash\("sha256"\)\.update\(token\)/);
assert.doesNotMatch(table, /frames|replay|token/i);
const share = readFileSync("src/ui/share.js", "utf8");
assert.doesNotMatch(share, /fetch\(|tcloudbase|stellar-rank/);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
const rows = Array.from({ length: 100 }, (_, i) => ({
  name: "骑手" + i,
  score: 30000 - i,
  cs: 12000 + i,
}));

function watch(page) {
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(120000);
}

async function target(page, selector) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box, selector);
  assert.ok(
    box.width >= 44 && box.height >= 44,
    selector + " " + Math.round(box.width) + "x" + Math.round(box.height),
  );
  return box;
}

async function mockBoard(page, bodies) {
  await page.route("**/*tcloudbase.com/**", async (route) => {
    const data = route.request().postDataJSON() || {};
    bodies.push(data);
    await route.fulfill({ json: { rows } });
  });
}

try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  watch(page);
  const bodies = [];
  let failReads = 1;
  let failWrites = 1;
  await page.route("**/main.js*", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      response: res,
      body:
        jumping(await res.text()).replace(
          "requestAnimationFrame(frame);",
          "",
        ) +
        `
 window.complete=()=>{for(let i=0;i<12000&&mode==="ride";i++) simulate(1/60); for(let i=0;i<300;i++)simulate(1/60);render();return mode}`,
    });
  });
  await page.route("**/*tcloudbase.com/**", async (route) => {
    const data = route.request().postDataJSON() || {};
    bodies.push(data);
    if (data.run) {
      if (failWrites) {
        failWrites--;
        return route.abort();
      }
      return route.fulfill({
        json: {
          rows: [
            {
              name: data.name,
              mine: true,
              score: data.run.score,
              cs: data.run.cs,
            },
          ],
        },
      });
    }
    if (failReads) {
      failReads--;
      return route.abort();
    }
    await route.fulfill({ json: { rows } });
  });
  await page.goto("http://127.0.0.1:5173/");
  await page.waitForSelector("#trophy");
  await page.waitForFunction(() => !document.querySelector("#start").disabled);
  assert.equal(bodies.length, 0);
  await target(page, "#trophy");
  await target(page, "#start");
  await page.tap("#trophy");
  await page.getByText("暂时无法连接").waitFor();
  await target(page, "#rankRetry");
  await target(page, "#rankClose");
  await page.screenshot({ path: "/tmp/v18-retry-844.jpg" });
  await page.tap("#rankRetry");
  await page.waitForSelector(".rank-line");
  assert.equal(await page.locator(".rank-line").count(), 100);
  await page.keyboard.press("w");
  assert.equal(await page.getAttribute("body", "data-mode"), "home");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#board"));
  await page.tap("#start");
  assert.equal(await page.getAttribute("body", "data-mode"), "ride");
  assert.equal(await page.evaluate(() => window.complete()), "end");
  await page.waitForSelector("#invite");
  const result = await page.innerText("#stats");
  assert.match(result, /^[\d,]+ 分\n\d+:\d\d\.\d\d$/);
  await page.waitForSelector("#riderName");
  assert.match(await page.innerText("#joinBoard"), /公开昵称、分数与用时/);
  assert.match(await page.innerText("#autoRank"), /完赛自动提交/);
  assert.equal(await page.isChecked("#sendBest"), false);
  await target(page, "#riderName");
  await target(page, "#joinBoard button");
  await target(page, "#autoRank");
  await page.screenshot({ path: "/tmp/v18-join-844.jpg" });
  const writesBefore = bodies.filter((data) => data.run).length;
  await page.fill("#riderName", "x");
  await page.tap("#joinBoard button");
  await page.getByText("请用 2–12 位汉字、字母、数字或下划线").waitFor();
  assert.equal(bodies.filter((data) => data.run).length, writesBefore);
  await page.fill("#riderName", " 星尘Ａ1 ");
  await page.tap("#joinBoard button");
  await page.getByText("暂时无法连接").waitFor();
  await page.tap("#rankRetry");
  await page.waitForSelector(".mine", { state: "attached" });
  const writes = bodies.filter((data) => data.run);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].name, "星尘A1");
  assert.equal(writes[1].name, "星尘A1");
  assert.equal(writes[0].token, writes[1].token);
  assert.match(writes[1].token, /^[0-9a-f]{64}$/);
  assert.deepEqual(Object.keys(writes[1]).sort(), ["name", "run", "token"]);
  assert.deepEqual(Object.keys(writes[1].run).sort(), [
    "cs",
    "frames",
    "mirror",
    "score",
    "seed",
    "version",
  ]);
  assert.deepEqual(replay(writes[1].run), {
    score: writes[1].run.score,
    cs: writes[1].run.cs,
  });
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("stellar-ranking-v1")),
  );
  assert.deepEqual(Object.keys(saved).sort(), ["auto", "name", "token"]);
  assert.equal(saved.token, writes[1].token);
  assert.equal(saved.name, "星尘A1");
  assert.equal(saved.auto, false);
  assert.notEqual(
    createHash("sha256").update(saved.token).digest("hex"),
    saved.token,
  );
  assert.equal(JSON.stringify(saved).includes("frames"), false);
  const best = await page.evaluate(() => localStorage.getItem("stellar-best-v181"));
  assert.equal(Number(best), writes[1].run.score + 6 * Math.max(0,15000-writes[1].run.cs));
  assert.ok(Number(best) > 0);
  assert.equal(JSON.stringify(writes[1]).includes("stellar-best"), false);
  assert.ok(await page.isHidden("#invite"));
  assert.equal(await page.innerText("#stats"), result);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#trophy");
  const before = bodies.length;
  assert.equal(
    await page.evaluate(() => localStorage.getItem("stellar-ranking-v1")),
    null,
  );
  await page.tap("#trophy");
  await page.waitForSelector(".rank-line");
  assert.equal(bodies.length, before + 1);
  assert.equal(bodies.at(-1).token, undefined);
  assert.equal(await page.locator(".mine").count(), 0);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("stellar-best-v181")),
    null,
  );
  await page.screenshot({ path: "/tmp/v18-cleared-844.jpg" });

  for (const [width, height, touch, name] of [
    [390, 844, true, "390"],
    [1280, 720, false, "1280"],
  ]) {
    const view = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
    });
    watch(view);
    const seen = [];
    await mockBoard(view, seen);
    await view.goto("http://127.0.0.1:5173/");
    await view.waitForSelector("#trophy");
    assert.equal(seen.length, 0);
    await target(view, "#trophy");
    if (touch) await view.tap("#trophy");
    else await view.click("#trophy");
    await view.waitForSelector(".rank-line");
    assert.equal(await view.locator(".rank-line").count(), 100);
    await target(view, "#rankClose");
    await view.screenshot({ path: "/tmp/v18-board-" + name + ".jpg" });
    await view.close();
  }

  const offline = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  watch(offline);
  const leaked = [];
  await offline.route("**/*tcloudbase.com/**", async (route) => {
    leaked.push(route.request().url());
    await route.abort();
  });
  await offline.route("http://127.0.0.1:5173/", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      response: res,
      body: (await res.text()).replace("<body ", '<body data-offline="true" '),
    });
  });
  await offline.goto("http://127.0.0.1:5173/");
  await offline.waitForFunction(
    () => !document.querySelector("#start").disabled,
  );
  assert.equal(await offline.getAttribute("body", "data-offline"), "true");
  assert.ok(await offline.isHidden("#trophy"));
  assert.equal(leaked.length, 0);
  await offline.tap("#start");
  assert.equal(await offline.getAttribute("body", "data-mode"), "ride");
  await offline.screenshot({ path: "/tmp/v18-offline-844.jpg" });
  assert.deepEqual(errors, []);
  console.log("v18 acceptance passed", bodies.length, "ranking calls");
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import { endpoint } from "../../src/services/client.js";
import assert from "node:assert/strict";
import { replay } from "../../server/ranking/replay.js";
import { jumping } from "../helpers/ridge-input.mjs";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const rows = Array.from({ length: 100 }, (_, i) => ({
    name: ["晚风", "青岚", "山月"][i] || "骑手" + i,
    score: 31000 - 100 * i,
    cs: 10800 + i,
    mine: i === 79,
  }));
  let savedToken;
  let calls = 0,
    writes = 0;
  await page.route("**/main.js*", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      response: res,
      body:
        jumping(await res.text()).replace("requestAnimationFrame(frame);", "") +
        `
 window.complete=()=>{for(let i=0;i<12000&&mode==="ride";i++) simulate(1/60); for(let i=0;i<300;i++)simulate(1/60);render();return mode}`,
    });
  });
  await page.route(endpoint, async (route) => {
    const data = route.request().postDataJSON();
    calls++;
    if (data.run) {
      writes++;
      if (writes === 1) savedToken = data.token;
      assert.equal(data.token, savedToken);
      assert.deepEqual(replay(data.run), {
        score: data.run.score,
        cs: data.run.cs,
      });
      if (writes === 1) return route.fulfill({ json: { error: "taken" } });
      assert.equal(data.name, "星尘");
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
    await route.fulfill({ json: { rows } });
  });
  await page.goto("http://127.0.0.1:5173/");
  await page.waitForSelector("#trophy");
  assert.equal(calls, 0);
  await page.tap("#settings");
  await page.tap("#help");
  await page.waitForSelector("#guide");
  await page.screenshot({ path: "/tmp/guide.jpg" });
  await page.keyboard.press("Escape");
  await page.tap("#done");
  await page.tap("#trophy");
  await page.waitForSelector(".rank-line:visible");
  assert.equal(await page.locator(".rank-line").count(), 100);
  await page.waitForSelector(".mine");
  const visible = page.locator(".rank-line:visible");
  const size = await visible.count();
  assert.ok(size > 1 && size < 80);
  assert.equal(await page.innerText(".mine span:first-child"), "80");
  await page.tap("#prevPage");
  assert.ok(await page.isHidden(".mine"));
  await page.tap("#nextPage");
  await page.waitForSelector(".mine");
  await page.setViewportSize({width: 1080, height: 640});
  await page.waitForFunction(n => document.querySelectorAll(".rank-line:not([hidden])").length > n, size);
  await page.waitForSelector(".mine");
  await page.setViewportSize({width: 844, height: 390});
  await page.waitForFunction(n => document.querySelectorAll(".rank-line:not([hidden])").length === n, size);
  await page.screenshot({ path: "/tmp/board18.jpg" });
  await page.keyboard.press("w");
  assert.equal(await page.getAttribute("body", "data-mode"), "home");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#board"));
  await page.tap("#start");
  assert.equal(await page.evaluate(() => window.complete()), "end");
  assert.equal(writes, 0);
  await page.tap("#trophy");
  await page.waitForSelector("#joinBoard button:enabled");
  assert.equal(await page.isChecked("#sendBest"), false);
  await page.screenshot({ path: "/tmp/join18.jpg" });
  await page.fill("#riderName", "晚风");
  await page.tap("#joinBoard button");
  await page.getByText("昵称已占用").waitFor();
  await page.fill("#riderName", "星尘");
  await page.check("#sendBest");
  await page.tap("#joinBoard button");
  await page.waitForSelector(".mine");
  await page.tap("#rankClose");
  assert.match(await page.innerText("#stats"), /^[\d,]+ 分\n\d+:\d\d\.\d\d$/);
  await page.tap("#start");
  assert.equal(await page.evaluate(() => window.complete()), "end");
  await page.tap("#trophy");
  await page.getByText(/个人最佳 · 第 1 名/).waitFor();
  assert.equal(writes, 3);
  await page.uncheck("#sendBest");
  await page.tap("#rankClose");
  await page.tap("#start");
  assert.equal(await page.evaluate(() => window.complete()), "end");
  assert.equal(writes, 3);
  const name = page.locator("#riderName");
  assert.equal(await name.inputValue(), "星尘");
  assert.equal(await name.isEditable(), false);
  await page.tap("#trophy");
  await page.waitForSelector("#joinBoard button:enabled");
  assert.equal(await name.isEditable(), false);
  assert.equal(await page.isChecked("#sendBest"), false);
  await page.tap("#joinBoard button");
  await page.getByText(/个人最佳 · 第 1 名/).waitFor();
  assert.equal(writes, 4);
  assert.deepEqual(errors, []);
  console.log("board passed");
} finally {
  await browser.close();
}

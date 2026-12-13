import { barriers } from "../../src/world/ridge.js";
import { jumping } from "../helpers/ridge-input.mjs";
import { names, sceneLength } from "../../src/world/journey.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route("**/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        jumping(await response.text()).replace(
          "requestAnimationFrame(frame);",
          "",
        ) +
        `
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,mode,calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries}}`,
    });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.waitForSelector("#sky img:last-child.ready");
  await page.waitForSelector("#trophy");
  assert.equal(await page.locator(".ride-actions button:visible").count(), 2);
  await page.tap("#start");
  const go = (d, n = 12000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, n]);
  const shot = (name) =>
    page.screenshot({ path: "/tmp/journey-" + name + ".jpg" });
  const first = await go(0);
  for (const { kind, start } of first.course) {
    if (start === first.course[1].start) {
      await go(294);
      await shot("comet");
    }
    await go(start + 14);
    await shot(kind);
    await go(start + sceneLength - 10);
    const state = await go(0);
    assert.equal(await page.innerText("#area"), names[kind]);
    console.log(kind, start, await page.innerText("#area"));
  }
  await go(1200);
  await shot("gust");
  await go(1656);
  await shot("summit");
  const earned = await go(1740);
  assert.equal(earned.flag, 9);
  await page.evaluate(() => (window.jumpRidges = false));
  const crashed = await go(earned.d + 220, 5000);
  assert.equal(crashed.mode, "ride");
  assert.ok(crashed.score < earned.score);
  await page.evaluate(() => (window.jumpRidges = true));
  await page.keyboard.press("r");
  assert.equal((await go(0)).seed, first.seed);
  assert.equal(
    await page.evaluate(() =>
      Object.keys(localStorage).some(
        (k) => k.startsWith("stellar-time") || k === "stellar-best",
      ),
    ),
    false,
  );
  for (const at of [
    492,
    648,
    690,
    858,
    965,
    1082,
    1420,
    1480,
    ...barriers.map(([at]) => at),
  ]) {
    await go(at - 14);
    await page.tap("#jump");
  }
  const result = await go(3500);
  assert.equal(result.mode, "end");
  await go(3600, 320);
  await page.waitForSelector("#start");
  assert.deepEqual(
    await page
      .locator(".ride-actions button:visible")
      .evaluateAll((nodes) => nodes.map((node) => node.id)),
    ["start", "trophy"],
  );
  await page.tap("#start");
  assert.notEqual((await go(0)).seed, first.seed);
  assert.deepEqual(errors, []);
  console.log("journey passed");
} finally {
  await browser.close();
}

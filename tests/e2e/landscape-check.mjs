import { checkDownload } from "./photo-check.mjs";
import { jumping } from "../helpers/ridge-input.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => {
      throw new Error("unsupported");
    };
  });
  await page.route("**/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        jumping(await response.text()) +
        `
 window.rideTo=d=>{for(let i=0;i<12000&&r.d<d;i++)simulate(1/60);render();return {...r,mode}}`,
    });
  });
  await page.goto("http://127.0.0.1:5173/");
  const tap = (selector) => page.tap(selector);
  const ride = (d) => page.evaluate((d) => window.rideTo(d), d);
  await page.waitForSelector("body.rotated");
  await page.waitForFunction(
    () => document.querySelector("#weather").width === 844,
  );
  await tap("#settings");
  await tap("#levels button:nth-child(2)");
  await tap("#auto");
  await page.screenshot({ path: "/tmp/land-settings.jpg" });
  await tap("#defaults");
  await tap("#done");
  await tap("#start");
  await ride(510);
  await tap("#pause");
  await page.screenshot({ path: "/tmp/touch-pause.jpg" });
  await tap("#home");
  assert.equal((await ride(0)).mode, "home");
  await tap("#start");
  const fresh = await ride(0);
  assert.ok(fresh.d < 32);
  assert.deepEqual(fresh.choices, []);
  const client = await page.context().newCDPSession(page);
  assert.equal((await ride(77)).energy, 5);
  for (const [type, x] of [
    ["touchStart", 125],
    ["touchMove", 200],
  ])
    await client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ x, y: 425, id: 2 }],
    });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.ok((await ride(99)).boost > 0);
  for (const [type, y] of [
    ["touchStart", 350],
    ["touchMove", 475],
  ])
    await client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ x: 175, y, id: 1 }],
    });
  // Allow a full steering interval even when touch dispatch spans several frames.
  const dragStart = await ride(0);
  const dragged = await ride(dragStart.d + 36);
  assert.ok(dragged.x > 1, JSON.stringify({ dragStart, dragged }));
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  if (await page.locator("#full").isVisible()) await tap("#full");
  assert.equal(await page.locator("body").evaluate((b) => b.clientWidth), 844);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () => document.querySelector("#weather").width === 844,
  );
  await ride(971);
  await page.screenshot({ path: "/tmp/land-ride.jpg" });
  assert.equal((await ride(3500)).mode, "end");
  await page.waitForSelector("#share");
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("main")).opacity === "1",
  );
  await page.screenshot({ path: "/tmp/land-end.jpg" });
  assert.equal(await page.locator(".ride-actions button:visible").count(), 2);
  await tap("#share");
  await tap("#pictures");
  await checkDownload(page, "landscape-check", "#clean");
  await checkDownload(page, "final-scored", "#scored");
  await tap("#dismiss");
  assert.ok(await page.locator("main").isVisible());
  await tap("#start");
  assert.equal((await ride(0)).mode, "ride");
  await tap("#pause");
  await tap("#settings");
  await tap("#auto");
  await tap("#done");
  await tap("#start");
  const replay = await ride(79);
  assert.equal(replay.mirror, -1);
  assert.ok(replay.boost > 0);
  assert.deepEqual(errors, []);
  console.log(
    "Landscape fallback, drag, rotate, finale, photo and replay passed",
  );
} finally {
  await browser.close();
}

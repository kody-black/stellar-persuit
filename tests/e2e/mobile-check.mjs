import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  let release;
  const gate = new Promise((ok) => (release = ok));
  await page.route("**/main.js*", async (route) => {
    await gate;
    await route.continue();
  });
  await page.addInitScript(() => {
    let full = null;
    Object.defineProperty(document, "fullscreenEnabled", { value: true });
    Object.defineProperty(document, "fullscreenElement", { get: () => full });
    const change = (el) => {
      full = el;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    Element.prototype.requestFullscreen = async () =>
      change(document.documentElement);
    document.exitFullscreen = async () => change(null);
  });
  await page.goto("http://127.0.0.1:5173/?debug", { waitUntil: "commit" });
  await page.waitForSelector("#start");
  assert.ok(
    await page.evaluate(
      () => document.body.clientWidth > document.body.clientHeight,
    ),
  );
  release();
  await page.waitForFunction(
    () => document.querySelector("#start").onclick != null,
  );
  await page.tap("#start");
  await page.waitForFunction(() =>
    document.querySelector("#diagnostics")?.textContent.includes("FPS"),
  );
  await page.tap("#full");
  assert.equal(await page.getAttribute("#full", "aria-pressed"), "true");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [480, 320],
    [568, 320],
    [667, 320],
    [932, 430],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => document.body.clientWidth === Math.max(innerHeight, innerWidth),
    );
    await page.evaluate(() =>
      document.querySelector("#pad").style.setProperty("--gap", "52px"),
    );
    assert.ok(
      await page.evaluate(() => {
        const meter = document.querySelector("#distance"),
          area = document.querySelector("#area");
        return (
          Math.abs(meter.offsetTop - area.offsetTop) < 5 &&
          meter.offsetWidth + area.offsetWidth <=
            meter.parentElement.offsetWidth &&
          Number(document.querySelector("#speed").textContent) <= 52
        );
      }),
      "bike computer stays on one row at " + width,
    );
    const boxes = await page
      .locator("#pad button")
      .evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().toJSON()),
      );
    for (const [i, a] of boxes.entries()) {
      assert.ok(
        a.width >= 44 &&
          a.height >= 44 &&
          a.left >= 0 &&
          a.right <= width &&
          a.top >= 0 &&
          a.bottom <= height,
      );
      for (const b of boxes.slice(i + 1))
        assert.ok(
          a.right <= b.left ||
            a.left >= b.right ||
            a.top >= b.bottom ||
            a.bottom <= b.top,
        );
    }
    if (width === 844) {
      await page.screenshot({ path: "/tmp/full10.jpg" });
      const client = await page.context().newCDPSession(page);
      for (const pair of [
        ["left", "boost"],
        ["right", "jump"],
      ]) {
        const touchPoints = await Promise.all(
          pair.map(async (action, id) => {
            const b = await page
              .locator('[data-action="' + action + '"]')
              .boundingBox();
            return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: id + 1 };
          }),
        );
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints,
        });
        assert.equal(await page.locator("#pad .held").count(), 2);
        await client.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        assert.equal(await page.locator("#pad .held").count(), 0);
      }
    }
  }
  await page.tap("#full");
  assert.equal(await page.getAttribute("#full", "aria-pressed"), "false");
  assert.deepEqual(errors, []);
  console.log("Early landscape and four separate hit targets passed");
} finally {
  await browser.close();
}

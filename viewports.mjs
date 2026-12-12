import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
async function inspect(width, height, touch) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await page.route("**/dusk.png", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  const sky = page.locator("#sky img").first();
  assert.equal(await sky.evaluate((el) => getComputedStyle(el).opacity), "0");
  release();
  await page.waitForSelector("#sky img.ready");
  const bounds = await sky.boundingBox();
  const shot = async (name) =>
    page.screenshot({ path: "/tmp/" + name + width + ".jpg" });
  await shot("menu");
  await page.click("#start");
  assert.deepEqual(await sky.boundingBox(), bounds);
  await shot("road");
  await page.click("#pause");
  assert.deepEqual(await sky.boundingBox(), bounds);
  await page.close();
  console.log(width, "passed");
}
try {
  await inspect(1280, 720, false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

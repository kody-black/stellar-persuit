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
  await page.route("**/dusk.webp", async (route) => {
    await gate;
    if (width === 390)
      await route.fulfill({ contentType: "image/webp", body: "corrupt" });
    else await route.continue();
  });
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  const sky = page.locator("#sky img").first();
  assert.equal(await sky.evaluate((el) => getComputedStyle(el).opacity), "0");
  release();
  await page.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("#sky img")).opacity === "1",
  );
  if (width === 390)
    assert.ok((await sky.getAttribute("src")).endsWith("dusk.png"));
  assert.ok(
    await page.evaluate(
      () => document.body.clientWidth > document.body.clientHeight,
    ),
  );
  const bounds = await sky.boundingBox();
  const shot = async (name) =>
    page.screenshot({ path: "/tmp/" + name + width + ".jpg" });
  await shot("menu");
  if (touch) await page.tap("#start");
  else await page.click("#start");
  assert.deepEqual(await sky.boundingBox(), bounds);
  if (touch) {
    await page.waitForFunction(
      () => document.querySelector("progress").value > 0,
    );
    const client = await page.context().newCDPSession(page);
    const point = async (action, id) => {
      const box = await page
        .locator("[data-action=" + action + "]")
        .boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
    };
    const fingers = [await point("left", 1), await point("brake", 2)];
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: fingers,
    });
    await page.waitForFunction(
      () => document.querySelectorAll(".held").length === 2,
    );
    await page.waitForFunction(() =>
      document.querySelector("#distance").textContent.startsWith("0 km"),
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForFunction(() => !document.querySelector(".held"));
  }
  await shot("road");
  await page.click("#pause");
  assert.deepEqual(await sky.boundingBox(), bounds);
  if (touch) {
    await page.setViewportSize({ width: height, height: width });
    await page.tap("#start");
    await page.waitForFunction(
      () =>
        document.body.dataset.mode === "ride" &&
        !document.querySelector("#distance").textContent.startsWith("0 km"),
    );
  }
  await page.close();
  console.log(width, "passed");
}
try {
  await inspect(390, 844, true);
  await inspect(844, 390, true);
  await inspect(1280, 720, false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const url = "http://127.0.0.1:5173/";
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const moduleGate = Promise.withResolvers(),
    audioGate = Promise.withResolvers();
  await page.route("**/main.js*", async (route) => {
    await moduleGate.promise;
    await route.continue();
  });
  let loads = 0;
  await page.route("**/after-rain.mp3", async (route) => {
    loads++;
    await audioGate.promise;
    await route.continue();
  });
  await page.goto(url, { waitUntil: "commit" });
  const step = (n) =>
    page.waitForFunction(
      (n) =>
        Number(
          document
            .querySelector('[role="progressbar"]')
            ?.getAttribute("aria-valuenow"),
        ) >= n,
      n,
    );
  const progress = () =>
    page
      .locator('[role="progressbar"]')
      .getAttribute("aria-valuenow")
      .then(Number);
  await step(25);
  assert.ok(await page.isDisabled("#start"));
  await page.screenshot({ path: "/tmp/loader-25.jpg" });
  audioGate.resolve();
  await step(50);
  await page.keyboard.press("w");
  await page.evaluate(() => document.querySelector("#start").click());
  assert.equal(await page.getAttribute("body", "data-mode"), "home");
  assert.ok(await page.isDisabled("#start"));
  const before = await progress();
  await page.waitForFunction(
    (n) =>
      Number(
        document
          .querySelector('[role="progressbar"]')
          .getAttribute("aria-valuenow"),
      ) > n,
    before,
  );
  assert.ok((await progress()) < 100);
  await page.screenshot({ path: "/tmp/loader-50.jpg" });
  moduleGate.resolve();
  await step(100);
  await page.tap("#start");
  await page.waitForSelector('[data-playing="ride"]', { state: "attached" });
  assert.equal(loads, 1);
  assert.deepEqual(errors, []);
  await page.close();
  const fallback = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  await fallback.route("**/main.js*", (route) => route.abort(), { times: 1 });
  await fallback.route("**/*.mp3", (route) => route.fulfill({ status: 503 }));
  await fallback.route("**/night.*", (route) =>
    route.fulfill({ contentType: "image/webp", body: "broken" }),
  );
  await fallback.goto(url);
  await fallback.waitForSelector("#reload", { timeout: 5000 });
  assert.ok(await fallback.isDisabled("#start"));
  await fallback.click("#reload");
  await fallback.waitForSelector("#start:enabled");
  assert.doesNotMatch(await fallback.textContent("#loading"), /备用|暂缺|静音/);
  await fallback.keyboard.press("w");
  assert.equal(await fallback.getAttribute("body", "data-mode"), "ride");
  await fallback.close();
  const timeout = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  let requests = 0;
  const blocked = Promise.withResolvers();
  await timeout.route("**/after-rain.mp3", async (route) => {
    if (++requests === 1) await blocked.promise;
    await route.continue();
  });
  await timeout.goto(url, { waitUntil: "domcontentloaded" });
  await timeout.waitForSelector("#start:enabled");
  assert.equal(requests, 1);
  assert.equal(
    await timeout.evaluate(() => window.boot.audio.has("ride")),
    false,
  );
  blocked.resolve();
  await timeout.tap("#start");
  await timeout.waitForSelector('[data-playing="ride"]', { state: "attached" });
  assert.equal(requests, 2);
  console.log("Progress, input gate, audio reuse, retry and fallback passed");
} finally {
  await browser.close();
}

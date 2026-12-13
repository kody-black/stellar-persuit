import { endpoint } from "../../src/services/client.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1000,
      isMobile: width < 1000,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript((url) => {
      const fetch = window.fetch;
      window.fetch = (resource, options) => {
        if (resource === url) {
          window.offlineCheck = true;
          return Promise.reject(new TypeError("offline"));
        }
        return fetch(resource, options);
      };
    }, endpoint);
    await page.goto(
      (process.env.GAME_URL || "http://127.0.0.1:5188/") + "?debug",
    );
    await page.waitForSelector("#start:enabled");
    await page.waitForFunction(
      () =>
        document.querySelectorAll("#sky img.ready").length === 2 &&
        document.querySelector("#diagnostics")?.textContent,
    );
    console.log(width, await page.innerText("#diagnostics"));
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE + width + ".png" });
    const press = (id) => (width < 1000 ? page.tap(id) : page.click(id));
    if (width === 1280) {
      await press("#trophy");
      await page.waitForSelector("#rankRetry");
      assert.equal(await page.evaluate(() => window.offlineCheck), true);
      await press("#rankClose");
    }
    await press("#start");
    await page.waitForSelector('body[data-mode="ride"]');
    if (width < 1000) {
      await press('[data-action="left"]');
      await press("#jump");
    }
    await press("#pause");
    await press("#home");
    await page.waitForSelector('body[data-mode="home"]');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

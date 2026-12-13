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
      if (m.type() === "error" && !m.text().includes("ERR_FAILED"))
        errors.push(m.text());
    });
    await page.route("https://**", (route) => route.abort());
    await page.goto("http://127.0.0.1:5188/?debug");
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
    await press("#start");
    await page.waitForSelector('body[data-mode="ride"]');
    await press("#pause");
    await press("#home");
    await page.waitForSelector('body[data-mode="home"]');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

import { saveFinish } from "./photo-check.mjs";
import { jumping } from "../helpers/ridge-input.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [932, 430],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width === 844,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    // Hold the display clock between screenshots. Ride the full track with normal inputs.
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
window.stepShot=(seconds)=>{
 for(let n=0;n<seconds*60;n++){
 simulate(1/60);
 if(seconds===200&&mode==="end")break;
 }
 render();
 return {mode,d:r.d,score:r.score,elapsed:r.elapsed,z:camera.position.z,pitch:camera.rotation.x,alpha:getComputedStyle(renderer.domElement).opacity,sky:getComputedStyle(document.querySelector("#sky img:last-child")).objectPosition}
}`,
      });
    });

    let unblock;
    const gate = new Promise((ok) => (unblock = ok));
    await page.route("**/night.*", async (route) => {
      if (width === 844) await gate;
      if (width === 932)
        await route.fulfill({ contentType: "image/webp", body: "corrupt" });
      else await route.continue();
    });
    await page.goto("http://127.0.0.1:5173", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#sky img:first-of-type.ready");
    await page.click("#start");
    await page.keyboard.down("w");
    await page.evaluate(() => {
      window.stepShot(200);
      window.stepShot(3.8);
    });
    const opacity = (sel) =>
      page.locator(sel).evaluate((n) => getComputedStyle(n).opacity);
    assert.equal(await opacity("#sky img:first-of-type"), "0");
    assert.equal(await opacity("#night-backup"), "1");
    await page.screenshot({ path: "/tmp/backup" + width + ".jpg" });
    await page.evaluate(() => window.stepShot(1));
    await page.waitForSelector("#share");
    await saveFinish(page, "backup-" + width);
    unblock();
    if (width === 844) await page.waitForSelector("#sky img:last-child.ready");
    assert.equal(await opacity("#sky img:first-of-type"), "0");
    assert.deepEqual(errors, []);
    console.log(width, "night fallback passed");
    await page.close();
  }
} finally {
  await browser.close();
}

import { jumping } from "../helpers/ridge-input.mjs";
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
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:5173/");
    await page.waitForSelector("#sky img:last-child.ready");
    await page.click("#start");
    await page.keyboard.down("w");
    const step = (n) => page.evaluate((n) => window.stepShot(n), n);
    const start = await step(200);
    assert.equal(start.mode, "end");
    let previous = start;
    for (const [name, n] of [
      ["line", 0],
      ["glide", 1],
      ["lift", 1],
      ["stars", 1.8],
    ]) {
      const frame = await step(n);
      assert.equal(frame.elapsed, start.elapsed);
      assert.equal(frame.score, start.score);
      assert.equal(frame.d, 3500);
      if (n) {
        assert.ok(frame.z < previous.z);
        assert.ok(frame.pitch > previous.pitch);
      }
      assert.ok(await page.locator("main").isHidden());
      console.log(width, name, frame.z, frame.pitch, frame.sky, frame.alpha);
      await page.screenshot({ path: "/tmp/" + name + width + ".jpg" });
      previous = frame;
    }
    assert.notEqual(previous.sky, start.sky);
    assert.equal(previous.alpha, "0");
    await step(1.5);
    await page.waitForSelector("#start");
    await page.keyboard.up("w");
    await page.click("#start");
    const fresh = await step(0);
    assert.equal(fresh.d, 0);
    assert.equal(fresh.alpha, "1");
    assert.equal(fresh.sky, start.sky);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.down("w");
    assert.equal((await step(200)).alpha, "0");
    assert.ok(await page.locator("main").isVisible());
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

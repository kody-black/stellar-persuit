import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import { endpoint } from "../../../src/services/client.js";
const origin = "https://kody-black.github.io/stellar-persuit/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [1280, 720],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1000,
    });
    const errors = [],
      events = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", async (route) => {
      const req = route.request();
      if (req.url().includes(".tcloudbaseapp.com/")) return route.abort();
      if (req.url() === endpoint) {
        const data = req.postDataJSON().metrics;
        assert.ok(!("source" in data));
        events.push(...data.events);
        return route.abort();
      }
      assert.ok(req.url().startsWith(origin));
      const path =
        "dist/" +
        (req.url().slice(origin.length).split("?")[0] || "index.html");
      return route.fulfill({ path });
    });
    await p.goto(origin + "?from=xhs");
    await p.waitForSelector("#start:enabled");
    await p.click("#settings");
    await p.click("#about");
    await p.waitForSelector("#usage");
    assert.ok(await p.isChecked("#usage"));
    const box = await p.locator("#usage").boundingBox();
    assert.ok(
      box.x >= 0 &&
        box.x + box.width <= width &&
        box.y >= 0 &&
        box.y + box.height <= height,
    );
    await p.click("#credits .sheet-back");
    await p.click("#done");
    await p.click("#start");
    await p.keyboard.down("w");
    await p.waitForTimeout(1600);
    await p.click("#pause");
    await p.click("#settings");
    await p.click("#about");
    await p.uncheck("#usage");
    assert.equal(
      await p.evaluate(() => localStorage.getItem("stellar-visit-v1")),
      null,
    );
    assert.ok(
      events.some((e) => e.stage === 1) && events.some((e) => e.stage === 2),
    );
    const n = events.length;
    await p.reload();
    await p.waitForSelector("#start:enabled");
    await p.waitForTimeout(1600);
    assert.equal(events.length, n);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { endpoint } from "../ranking/client.js";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Content Security Policy")) errors.push(m.text());
  });
  const days = Array.from({ length: 30 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 11, 13 - i)).toISOString().slice(0, 10),
    active: 20 - (i % 10),
    fresh: 15,
    uv: 32,
    ips: i ? null : 27,
    runs: 40,
    finished: 30,
    seconds: 3600,
    retained: 4,
    cohort: 8,
    repeat: 10,
    q1: 38,
    q2: 35,
    q3: 32,
    hits: 5,
    jumps: 20,
    stars: 120,
    mobile: 10,
    pv: 44,
    ready: 40,
    loading: 40000,
    shares: 2,
    ranked: 5,
    xhs: 4,
    github: 1,
    bilibili: 3,
  }));
  await page.route(endpoint, async (route) => {
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "Content-Type",
      "access-control-allow-methods": "POST",
    };
    const req = route.request();
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (req.postDataJSON().metrics.code === "bad")
      return route.fulfill({ status: 403, json: { error: "denied" }, headers });
    return route.fulfill({ headers, json: { days } });
  });
  await page.goto("http://127.0.0.1:4193/admin/");
  await page.fill("input", "bad");
  await page.click("form button");
  await page.getByText("访问码无效").waitFor();
  assert.ok(await page.isHidden("main"));
  await page.fill("input", "a".repeat(32));
  await page.click("form button");
  await page.waitForSelector("main");
  assert.equal(await page.locator("#chart button").count(), 7);
  assert.match(await page.innerText("#cards"), /75.0%/);
  assert.match(await page.innerText("#more"), /独立公网 IP（估算）\s*27/);
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.selectOption("#range", "30");
    assert.equal(await page.locator("#chart button").count(), 30);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "/tmp/stats-" + width + ".png",
      fullPage: true,
    });
  }
  await page.click("#logout");
  await page.waitForSelector("form");
  assert.ok(await page.isHidden("main"));
  assert.deepEqual(errors, []);
  console.log("admin passed");
} finally {
  await browser.close();
}

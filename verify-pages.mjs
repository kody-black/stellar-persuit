import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  const response = await page.goto(process.argv[2]);
  assert.ok(response.ok(), String(response.status()));
  await page.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  await page.click("#start");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => document.querySelector("progress").value > 1,
  );
  await page.keyboard.up("w");
  assert.deepEqual(errors, []);
  console.log("Verified ride", page.url(), await page.innerText("#distance"));
} finally {
  await browser.close();
}

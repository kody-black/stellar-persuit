import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { checkDownload } from "./photo-check.mjs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:5173/");
  await page.tap("#start");
  await page.waitForFunction(
    () => document.querySelector("progress").value > 5,
  );
  assert.equal(await page.locator("nav button:visible").count(), 2);
  await page.screenshot({ path: "/tmp/ride-L3.jpg" });
  await page.tap("#pause");
  await page.tap("#share");
  const mode = () => page.getAttribute("body", "data-mode");
  assert.equal(await mode(), "pause");
  for (const [id, url] of [
    ["gameLink", "https://kody-black.github.io/stellar-persuit/"],
    ["repoLink", "https://github.com/kody-black/stellar-persuit"],
  ]) {
    await page.tap("#" + id);
    await page.waitForFunction(
      (id) => document.getElementById(id).textContent === "已复制",
      id,
    );
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      url,
    );
  }
  await page.tap("#pictures");
  await page.screenshot({ path: "/tmp/share.jpg" });
  for (const id of ["clean", "scored"])
    await checkDownload(page, "ride-" + id, "#" + id);
  await page.keyboard.press("Escape");
  assert.equal(await mode(), "pause");
  await page.tap("#share");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.tap("#gameLink");
  assert.equal(
    await page.inputValue("#sharing input"),
    "https://kody-black.github.io/stellar-persuit/",
  );
  await page.tap("#dismiss");
  assert.equal(await mode(), "pause");
  assert.deepEqual(errors, []);
  console.log("Share checks passed");
} finally {
  await browser.close();
}

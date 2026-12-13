import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const origin = "https://kody-black.github.io/stellar-persuit/";
const cloud =
  "https://stellar-persuit-d2frxw6of236b868-1309831678.tcloudbaseapp.com/media/4480b71/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  const files = [],
    local = [],
    errors = [];
  const html = readFileSync("dist/index.html", "utf8")
    .replace(/<script[^>]*src=[^>]*><\/script>/g, "")
    .replace(/<link[^>]*>/g, "");
  page.on("pageerror", (e) => errors.push(e.message));
  let mode = "cold";
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url === origin)
      return route.fulfill({ body: html, contentType: "text/html" });
    if (url.startsWith(cloud)) {
      const name = url.slice(cloud.length);
      files.push(name);
      if (mode === "offline") return route.abort();
      if (process.env.LIVE_MEDIA) return route.continue();
      if (name === "loader.html")
        return route.fulfill({ path: "server/media/loader.html" });
      return route.fulfill({ path: "public/" + name });
    }
    assert.ok(url.startsWith(origin));
    const name = url.slice(origin.length);
    local.push(name);
    return route.fulfill({ path: "public/" + name });
  });
  for (mode of ["cold", "warm", "offline", "muted"]) {
    files.length = local.length = 0;
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
      boot.done("course");
      boot.done("firstFrame");
    });
    await page.waitForSelector("#start:enabled", { state: "attached" });
    await page.waitForFunction(
      () => document.querySelectorAll("#sky img.ready").length === 2,
    );
    const durations = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      for (const image of document.querySelectorAll("#sky img"))
        canvas.getContext("2d").drawImage(image, 0, 0);
      canvas.toDataURL();
      return Promise.all(
        [...boot.audio.values()].map(async (p) => (await p).duration),
      );
    });
    console.log(mode, files, local, durations);
    assert.equal(durations.length, mode === "muted" ? 0 : 2);
    assert.ok(durations.every((x) => x > 1));
    assert.equal(local.length, mode === "offline" ? 4 : 0);
    assert.equal(
      files.length,
      { cold: 5, warm: 0, offline: 1, muted: 3 }[mode],
    );
    if (mode === "cold")
      await page.waitForFunction(
        async () =>
          (await (await caches.open("stellar-media-v1")).keys()).length === 4,
      );
    if (mode === "warm")
      await page.evaluate(() => caches.delete("stellar-media-v1"));
    if (mode === "offline")
      await page.evaluate(() => localStorage.setItem("stellar-sound", "off"));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

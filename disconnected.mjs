import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 667, height: 320 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("unavailable");
      },
    }),
  );
  await p.route("**/*", (r) =>
    r.request().isNavigationRequest()
      ? r.fulfill({
          contentType: "text/html",
          body: readFileSync("dist/Stellar-Pursuit.html"),
        })
      : r.abort(),
  );
  await p.goto("http://127.0.0.1:5173/offline");
  await p.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  await p.tap("#archive");
  for (const id of ["#start", "#daily", "#archive"]) {
    const box = await p.locator(id).boundingBox();
    assert.ok(
      box.height >= 44 && box.y + box.height <= 320 && box.x + box.width <= 667,
    );
  }
  await p.tap("#daily");
  await p.waitForFunction(() => document.body.dataset.mode === "ride");
  assert.deepEqual(errors, []);
  console.log("Offline daily ride with blocked storage passed");
} finally {
  await b.close();
}

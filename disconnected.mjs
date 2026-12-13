import { checkDownload } from "./photo-check.mjs";
import { barriers } from "./ridge.js";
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
  // Optional full offline ride. Drive the same frame callback with a faster clock.
  if (process.argv.includes("--photo"))
    await p.addInitScript((gates) => {
      let now = performance.now(),
        direction = "";
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) =>
        raf(() => {
          const d = document.querySelector("progress")?.value || 0;
          if (document.body?.dataset.mode === "ride" && d > 1720) {
            const gate = gates.find(([at]) => at > d);
            const key = gate ? (gate[1] > 0 ? "KeyA" : "KeyD") : "";
            if (key !== direction) {
              if (direction)
                dispatchEvent(new KeyboardEvent("keyup", { code: direction }));
              if (key)
                dispatchEvent(new KeyboardEvent("keydown", { code: key }));
              direction = key;
            }
          }
          callback((now += 250));
        });
    }, barriers);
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
  assert.equal(await p.locator(".ride-actions button:visible").count(), 1);
  const box = await p.locator("#start").boundingBox();
  assert.ok(
    box.height >= 44 && box.y + box.height <= 320 && box.x + box.width <= 667,
  );
  await p.tap("#start");
  await p.waitForFunction(() => document.body.dataset.mode === "ride");
  if (process.argv.includes("--photo")) {
    await p.waitForSelector(
      '[data-mode="end"] #save, [data-mode="failed"] #retry',
      { timeout: 300000 },
    );
    assert.equal(await p.getAttribute("body", "data-mode"), "end");
    await checkDownload(p, "offline-photo");
    console.log("Offline photo passed");
  }
  assert.deepEqual(errors, []);
  console.log("Offline ride with blocked storage passed");
} finally {
  await b.close();
}

import { jumping } from "./ridge-input.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route("**/main.js*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        jumping(await response.text())
          .replace("requestAnimationFrame(frame);", "")
          .replace("reset(1, nextSeed())", "reset(1, 0)") +
        `
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,mode,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}`,
    });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  await page.tap("#start");
  const go = (d, n = 8000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, n]);
  const [label, ...points] = process.argv.slice(2);
  const scores = {
    55: 375,
    192: 1225,
    350: 2255,
    626: 2480,
    695: 2630,
    860: 3230,
    986: 3555,
    1450: 5050,
    1740: 6050,
  };
  for (const at of points) {
    const state = await go(Number(at));
    assert.equal(state.seed, 0);
    assert.ok(state.d >= Number(at));
    console.log(at, state.calls, state.triangles, state.score);
    assert.ok(state.calls < 300);
    if (Object.hasOwn(scores, at)) assert.equal(state.score, scores[at]);
    if (Number(at) > 760) await page.waitForTimeout(600);
    await page.screenshot({
      path: "/tmp/art" + label + "-" + at + ".jpg",
      quality: 92,
    });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

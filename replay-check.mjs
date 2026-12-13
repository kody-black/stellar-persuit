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
        (await response.text())
          .replace("requestAnimationFrame(frame);", "")
          .replace("reset(1, nextSeed())", "reset(1, 0)") +
        `
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,ghost:scene.getObjectByName("personal-best")?.visible,mode,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}`,
    });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  const go = (d, n = 8000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, n]);
  await page.tap("#start");
  await go(1800);
  await go(1900, 320);
  await page.tap("#retry");
  await go(50);
  await page.keyboard.down("a");
  await page.keyboard.down("s");
  await go(100, 16);
  await page.keyboard.up("s");
  await page.keyboard.up("a");
  const next = await go(78);
  assert.ok(next.ghost);
  console.log(next.calls, next.d);
  await page.screenshot({ path: "/tmp/art84-ghost.jpg" });
  assert.equal((await go(1740)).ghost, false);
  await page.reload();
  await page.tap("#archive");
  assert.match(await page.innerText("#tag"), /1 次完赛/);
  await page.screenshot({ path: "/tmp/art85-home.jpg" });
  await page.tap("#daily");
  const first = await go(10);
  await page.keyboard.press("r");
  assert.equal((await go(10)).seed, first.seed);
  await go(1800);
  await go(1900, 320);
  assert.match(await page.innerText("#tag"), /今日最佳/);
  await page.reload();
  await page.tap("#archive");
  assert.match(await page.innerText("#tag"), /2 次完赛/);
  await page.tap("#daily");
  const second = await go(10);
  assert.equal(first.seed, second.seed);
  assert.equal(first.mirror, second.mirror);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

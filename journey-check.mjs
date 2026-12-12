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
        (await response.text()).replace("requestAnimationFrame(frame);", "") +
        `
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,mode,calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries}}`,
    });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.waitForSelector("#sky img:last-child.ready");
  await page.tap("#start");
  const go = (d, n = 8000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, n]);
  const shot = (name) =>
    page.screenshot({ path: "/tmp/journey-" + name + ".jpg" });
  const first = await go(0);
  for (const { kind, start } of first.course) {
    if (start === 680) {
      await go(294);
      await shot("comet");
    }
    await go(start + 14);
    await shot(kind);
    console.log(kind, start, await page.innerText("#area"));
  }
  await go(1200);
  await shot("gust");
  await go(1590);
  await page.keyboard.down("d");
  assert.ok((await go(1626)).secret);
  await page.keyboard.up("d");
  await page.keyboard.down("a");
  await go(1640);
  await page.keyboard.up("a");
  await go(1656);
  await shot("moon");
  assert.ok((await go(1740)).secret);
  await page.keyboard.press("r");
  assert.equal((await go(0)).seed, first.seed);
  await go(1800);
  await go(1900, 320);
  await page.tap("#start");
  assert.notEqual((await go(0)).seed, first.seed);
  assert.deepEqual(errors, []);
  console.log("journey passed");
} finally {
  await browser.close();
}

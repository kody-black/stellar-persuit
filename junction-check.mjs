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
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,targets:scene.children.filter(g=>g.visible&&g.userData.target).map(g=>g.userData.target),mode,calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries}}`,
    });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.waitForSelector("#sky img:last-child.ready");
  await page.tap("#start");
  const go = (d, n = 8000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, n]);
  const shot = (name) =>
    page.screenshot({ path: "/tmp/journey-" + name + ".jpg" });

  for (const lane of [-1, 1]) {
    for (const [index, f] of [395, 1130].entries()) {
      await go(f - 50);
      const key = lane < 0 ? "a" : "d";
      await page.keyboard.down(key);
      const preview = await go(f - 12);
      await shot("fork" + f + "-" + lane);
      const chosen = await go(f + 2);
      await page.keyboard.up(key);
      assert.equal(chosen.choices[index], lane);
      assert.ok(preview.targets.length >= 3);
      for (const at of preview.targets)
        if (at > chosen.d)
          assert.ok(chosen.targets.includes(at), "lost " + at + " after " + f);
      await go(f + 42);
      await shot("branch" + f + "-" + lane);
      await go(f + 95);
      await shot("inside" + f + "-" + lane);
    }
    await page.keyboard.press("r");
  }
  assert.deepEqual(errors, []);
  console.log("Junction previews persisted on both routes");
} finally {
  await browser.close();
}

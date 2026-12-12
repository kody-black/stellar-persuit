import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Fast-forward only the simulation clock with 60 Hz steps, keeping actual input and collisions.
  await page.route("**/main.js*", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      response: res,
      body:
        (await res.text()) +
        `
window.advance=(seconds)=>{for(let i=0;i<seconds*60;i++)simulate(1/60);render();return {...r,mode}}`,
    });
  });
  await page.goto("http://127.0.0.1:5173");
  const advance = (s) => page.evaluate((s) => window.advance(s), s);
  const shot = async (name) => {
    await page.screenshot({ path: "/tmp/" + name + ".jpg" });
    console.log(name);
  };
  await page.waitForFunction(() => window.advance !== undefined);
  await shot("home");
  await page.click("#start");
  await page.mouse.move(420, 350);
  await page.mouse.down();
  await page.mouse.move(320, 350);
  assert.ok((await advance(2)).x < 0);
  await page.mouse.up();
  await page.keyboard.press("Escape");
  const paused = await advance(0);
  assert.equal(paused.mode, "pause");
  assert.equal((await advance(2)).d, paused.d);
  await page.keyboard.press("Escape");
  await page.keyboard.down("w");
  await advance(20);
  await shot("ride");
  const left = await advance(9);
  assert.equal(left.choices[0], -1);
  await shot("fork");
  await page.keyboard.down("d");
  await advance(2);
  await page.keyboard.up("d");
  await advance(12);
  await shot("sunset");
  const right = await advance(40);
  assert.equal(right.choices[1], 1);
  await shot("night");
  const end = await advance(50);
  assert.equal(end.mode, "end");
  assert.equal(end.d, 1800);
  await shot("end");
  await page.keyboard.up("w");
  await page.click("#start");
  assert.equal((await advance(0)).d, 0);
  assert.deepEqual(errors, []);
  console.log("Ride, pause, branches, finish and replay passed");
} finally {
  await browser.close();
}

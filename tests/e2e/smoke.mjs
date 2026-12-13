import { saveFinish } from "./photo-check.mjs";
import { jumping } from "../helpers/ridge-input.mjs";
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
        jumping(await res.text())
          .replace("reset(1, nextSeed())", "reset(1, 0)")
          .replace("nextSeed(r.seed)", "1 - r.seed") +
        `
window.goTo=(d)=>{for(let i=0;i<12000&&r.d<d;i++)simulate(1/60);render();return {...r,mode}}; window.advance=(seconds)=>{for(let i=0;i<seconds*60;i++)simulate(1/60);render();return {...r,mode}}`,
    });
  });
  await page.goto("http://127.0.0.1:5173");
  const advance = (s) => page.evaluate((s) => window.advance(s), s);
  const shot = async (name) => {
    await page.screenshot({ path: "/tmp/" + name + ".jpg" });
    console.log(name);
  };
  await page.waitForFunction(() => window.advance !== undefined);
  await page.waitForSelector("#sky img.ready");
  const horizon = () => page.locator("#sky img").first().boundingBox();
  const initial = await horizon();
  await page.waitForSelector("#settings");
  await shot("home");
  await page.click("#settings");
  await page.click("#levels button:first-child");
  await page.click("#auto");
  await shot("settings");
  await page.reload();
  await page.waitForFunction(() => !!window.advance);
  await page.click("#settings");
  assert.equal(await page.getAttribute("#auto", "aria-pressed"), "true");
  assert.equal(await page.innerText("#levels [aria-pressed=true]"), "1");
  await page.click("#defaults");
  await page.click("#done");
  await page.click("#start");
  await page.click("#pause");
  await page.click("#settings");
  assert.equal((await advance(1)).mode, "pause");
  await page.keyboard.press("Escape");
  assert.equal((await advance(0)).mode, "pause");
  await page.click("#start");
  assert.equal((await advance(0)).mode, "ride");
  await page.keyboard.down("w");
  await advance(6);
  await page.click("#pause");
  await page.click("#settings");
  await page.keyboard.press("r");
  assert.equal((await advance(0)).mode, "pause");
  await page.click("#done");
  await page.keyboard.up("w");
  await shot("pause");
  await page.click("#home");
  const fresh = await advance(1);
  assert.equal(fresh.d, 0);
  assert.equal(fresh.score, 0);
  assert.equal(fresh.mode, "home");
  await page.click("#start");
  assert.equal((await advance(0)).mode, "ride");
  await page.mouse.move(420, 350);
  await page.mouse.down();
  await page.mouse.move(320, 350);
  const dragged = await advance(2);
  assert.equal(dragged.x, fresh.x);
  assert.equal(dragged.d, 0);
  await page.mouse.up();
  await page.keyboard.down("a");
  await page.keyboard.down("w");
  assert.ok((await advance(2)).x < 0);
  await page.keyboard.up("a");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  const paused = await advance(0);
  assert.equal(paused.mode, "pause");
  assert.equal((await advance(2)).d, paused.d);
  await page.keyboard.press("Escape");
  await page.keyboard.down("w");
  const rideTo = (d) => page.evaluate((d) => window.goTo(d), d);
  await rideTo(79);
  await shot("slalom");
  await rideTo(310);
  await shot("ride");
  const left = await rideTo(485);
  assert.equal(left.choices[0], -1);
  assert.match(await page.innerText("#timer"), /第 1 段/);
  await shot("fork");
  await page.keyboard.down("d");
  await advance(2);
  await page.keyboard.up("d");
  await rideTo(725);
  await shot("sunset");
  await rideTo(928);
  await shot("bridge");
  await rideTo(986);
  await shot("arches");
  const right = await rideTo(1380);
  assert.equal(right.choices[1], 1);
  await shot("night");
  await rideTo(1420);
  await shot("cliff");
  const end = await advance(120);
  assert.equal(end.mode, "end");
  assert.equal(end.d, 3500);
  assert.deepEqual(await horizon(), initial);
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("#world")).opacity === "0",
  );
  await page.waitForSelector("#share");
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("main")).opacity === "1",
  );
  await page.waitForSelector("[data-playing=finale]");
  await shot("end");
  assert.match(await page.innerText("#stats"), /^[\d,]+ 分\n\d+:\d\d\.\d\d$/);
  await saveFinish(page, "smoke", "#scored");
  assert.ok(await page.locator("main").isVisible());
  await page.keyboard.up("w");
  await page.click("#start");
  await page.waitForSelector("[data-playing=ride]", { state: "attached" });
  const restarted = await advance(0);
  assert.equal(restarted.d, 0);
  assert.equal(restarted.score, 0);
  assert.equal(restarted.mirror, -1);
  assert.deepEqual(restarted.badges, []);
  assert.deepEqual(await horizon(), initial);
  await page.keyboard.down("w");
  const chain = await rideTo(80);
  assert.equal(chain.energy, 5);
  await page.keyboard.press("Shift");
  assert.ok((await advance(0.6)).boost > 0);
  await shot("boost");
  await page.keyboard.press("r");
  const retry = await advance(1);
  assert.equal(retry.mirror, -1);
  assert.equal(retry.boost, 0);
  assert.equal(retry.d, 0);
  await page.keyboard.up("w");
  await page.keyboard.down("w");
  await rideTo(3500);
  await page.keyboard.up("w");
  await page.click("#start");
  assert.equal((await advance(1)).mirror, 1);
  await page.keyboard.down("w");
  await rideTo(480);
  assert.match(await page.innerText("#delta"), /快|慢|持平/);
  await shot("delta");
  assert.deepEqual(errors, []);
  console.log("Ride, pause, branches, finish and replay passed");
} finally {
  await browser.close();
}

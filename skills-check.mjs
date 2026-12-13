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
window.rideUntil=(d,frames)=>{for(let i=0;r.d<d&&i<frames;i++)simulate(1/60);render();return {...r,mode,calls:renderer.info.render.calls,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}}`,
    });
  });
  await page.addInitScript(() => {
    window.notes = [];
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function (...args) {
      if (Math.abs(this.buffer.duration - 19.2) < 0.01)
        window.accent = args[0].gain;
      return connect.apply(this, args);
    };
    const play = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (t) {
      window.notes.push([this.frequency.value, t]);
      return play.call(this, t);
    };
  });
  await page.goto("http://127.0.0.1:5173/");
  await page.waitForSelector("#sky img:last-child.ready");
  const go = (d, frames = 8000) =>
    page.evaluate(([d, n]) => window.rideUntil(d, n), [d, frames]);
  const shot = (name) => page.screenshot({ path: "/tmp/v9-" + name + ".jpg" });
  await page.tap("#start");
  await page.waitForSelector("[data-playing=ride]", { state: "attached" });
  await go(302);
  await page.keyboard.down("a");
  await go(330, 21);
  await page.keyboard.up("a");
  const turn = await go(350);
  assert.equal(turn.carves, 1);
  assert.ok(turn.boost > 1);
  await shot("carve");
  await page.keyboard.press("r");
  assert.equal((await go(0)).carves, 0);
  await go(141);
  await page.tap("#jump");
  const air = await go(156);
  assert.equal(air.clears, 1);
  assert.ok(air.height > 1);
  await shot("jump");
  await go(164.6);
  assert.equal(await page.innerText("#jump span"), "跳跃");
  assert.equal(await page.innerText("aside"), "");
  await page.tap("#jump");
  const landed = await go(170);
  assert.equal(landed.precise, 1);
  assert.equal(landed.streak, 2);
  await shot("landing");
  const notes = await page.evaluate(() => window.notes.slice(-2));
  assert.equal(notes[0][0], 659);
  assert.ok(notes[1][1] > notes[0][1]);
  const burst = await go(310);
  assert.ok(burst.meteor > 0);
  assert.equal(await page.innerText("#meteor.active span"), "流星");
  await shot("meteor");
  await page.waitForFunction(() => window.accent?.value > 0.04);
  await page.tap("#pause");
  await page.tap("#settings");
  await page.tap("#sound");
  await page.tap("#done");
  await page.tap("#start");
  const count = await page.evaluate(() => window.notes.length);
  await page.keyboard.press("r");
  await go(20);
  await page.keyboard.press("j");
  assert.ok((await go(24)).height > 0);
  assert.equal(await page.evaluate(() => window.notes.length), count);
  const rock = await go(626);
  console.log("draw calls", rock.calls);
  assert.ok(rock.calls < 330);
  await shot("rock");
  assert.equal(await page.innerText("aside"), "");
  assert.ok((await go(649)).hit);
  await go(773);
  await shot("barrier");
  await go(987);
  await shot("gust");
  assert.match(await page.innerText("aside"), /风带/);
  const previous = await go(1060);
  await page.keyboard.press("r");
  const repeated = await go(1060);
  assert.equal(previous.geometries, repeated.geometries);
  for (let i = 1; i < 20; i++) {
    await page.keyboard.press("r");
    const sample = await go(1060);
    assert.equal(sample.geometries, previous.geometries);
    assert.equal(sample.textures, previous.textures);
  }
  console.log("replayed geometries", repeated.geometries);
  assert.deepEqual(errors, []);
  console.log("skills passed");
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: [
    "--enable-unsafe-swiftshader",
    process.argv[3] === "blocked"
      ? "--autoplay-policy=document-user-activation-required"
      : "--autoplay-policy=no-user-gesture-required",
  ],
});
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Probe the actual audio bus without modifying the sound heard by the player.
  await page.addInitScript((blocked) => {
    let locked = blocked && location.protocol !== "about:";
    window.addEventListener(
      "click",
      () => {
        locked = false;
      },
      { capture: true, once: true },
    );
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor(...args) {
        super(...args);
        window.context = this;
        // Headless Chromium can grant autoplay even under restrictive flags.
        if (locked) {
          this.suspend();
          this.resume = () =>
            locked
              ? Promise.reject(
                  new DOMException("Gesture required", "NotAllowedError"),
                )
              : super.resume();
        }
        window.bands = [];
        const createBand = this.createBiquadFilter.bind(this);
        this.createBiquadFilter = () => {
          const band = createBand();
          window.bands.push(band);
          return band;
        };
        const meter = this.createAnalyser();
        const makeGain = this.createGain.bind(this);
        this.createGain = () => {
          const gain = makeGain();
          gain.connect(meter);
          return gain;
        };
        window.level = () => {
          const data = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(data);
          return Math.max(...data);
        };
      }
    };
  }, process.argv[3] === "blocked");
  const audible = () =>
    page.waitForFunction(
      () => window.context?.state === "running" && window.level() > 0.006,
    );
  const playing = (key) =>
    page.waitForSelector(`[data-playing="${key}"]`, { state: "attached" });
  const silent = () =>
    page.waitForFunction(() => window.context?.state === "suspended");
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  // Evaluating JS through CDP can itself activate the page.
  await page.waitForSelector("#start:enabled");
  if (process.argv[3] === "blocked") {
    await silent();
    assert.equal(await page.getAttribute("#sound", "data-playing"), null);
    await page.tap("#settings");
    await page.tap("#done");
  }
  await playing("home");
  await audible();
  await page.tap("#start");
  await playing("ride");
  await page.tap("#pause");
  await page.tap("#home");
  await playing("home");
  await audible();
  await page.tap("#start");
  await playing("ride");
  await audible();
  await page.waitForFunction(() => window.bands?.[0]?.frequency.value === 3400);
  await page.tap("#pause");
  await silent();
  await page.tap("#start");
  await audible();
  await page.tap("#pause");
  await page.tap("#sound");
  await page.tap("#start");
  await silent();
  await page.tap("#pause");
  await page.tap("#sound");
  await page.tap("#start");
  await audible();
  assert.equal(await page.evaluate(() => window.bands.length), 2);
  await page.goto("about:blank");
  await page.context().setOffline(true);
  await page.setContent(readFileSync("dist/Stellar-Pursuit.html", "utf8"));
  await page.tap("#start");
  await page.waitForSelector("[data-playing=ride]", { state: "attached" });
  await page.waitForFunction(
    () => document.querySelectorAll("#sky img.ready").length === 2,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Music output, pause, mute, resume and offline soundtrack passed",
  );
} finally {
  await browser.close();
}

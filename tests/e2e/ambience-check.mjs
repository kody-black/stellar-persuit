import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5173/src/audio/ambience.js");
  const result = await page.evaluate(async () => {
    const { ambience } = await import("/src/audio/ambience.js");
    const ctx = new OfflineAudioContext(2, 44100 * 6, 44100);
    const play = ambience(ctx);
    play({ v: 0, d: 0 }, 1);
    const dry = ctx.suspend(2);
    const quiet = ctx.suspend(4);
    const data = ctx.startRendering();
    await dry;
    play({ v: 36, d: 1380, boost: 3 }, 0);
    await ctx.resume();
    await quiet;
    play({ v: 36, d: 1700, boost: 3 }, 0);
    await ctx.resume();
    const pcm = (await data).getChannelData(0);
    return [1, 3, 5].map((t) =>
      Math.sqrt(
        pcm
          .slice(t * 44100, (t + 1) * 44100)
          .reduce((sum, x) => sum + x * x, 0) / 44100,
      ),
    );
  });
  console.log("RMS rain / dry sprint / summit", result);
  assert.ok(
    result[0] > 0.001 &&
      result[1] > 0 &&
      result[1] < result[0] &&
      result[2] < 0.00001,
  );
} finally {
  await browser.close();
}

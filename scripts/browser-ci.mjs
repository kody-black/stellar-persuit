import { createServer, preview } from "vite";

// Check the production build first. The camera test instruments the source
// module to advance the simulation without changing the player's inputs.
await import("../tests/e2e/media-check.mjs");
const host = "127.0.0.1";
const site = await preview({ preview: { host, port: 5196 } });
try {
  process.env.GAME_URL = site.resolvedUrls.local[0];
  await import("../tests/e2e/browser-smoke.mjs");
} finally {
  await site.close();
}
const dev = await createServer({ server: { host, port: 5197, hmr: false } });
try {
  await dev.listen();
  process.env.GAME_URL = dev.resolvedUrls.local[0];
  await import("../tests/e2e/arrival-check.mjs");
} finally {
  await dev.close();
}

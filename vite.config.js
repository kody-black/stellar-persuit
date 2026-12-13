import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [
    {
      name: "inline-media-bootstrap",
      transformIndexHtml(html) {
        return html.replace("/* media-bootstrap */", () =>
          readFileSync(new URL("./src/core/media.js", import.meta.url), "utf8"),
        );
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/three/build/three.core.js")) return "three-core";
          if (id.endsWith("/three/build/three.module.js")) return "three-webgl";
        },
      },
    },
  },
});

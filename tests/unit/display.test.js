import test from "node:test";
import assert from "node:assert/strict";
import { display, point } from "../../src/ui/display.js";
for (const support of [true, false])
  test(
    "landscape is independent of fullscreen, request succeeds: " + support,
    async () => {
      const attrs = {},
        button = { setAttribute: (k, v) => (attrs[k] = v) };
      let rotated = false;
      const doc = {
        fullscreenEnabled: true,
        body: {
          classList: {
            toggle: (_, v) => (rotated = v),
            contains: () => rotated,
          },
        },
        querySelector: () => button,
        addEventListener() {},
        documentElement: {
          async requestFullscreen() {
            if (!support) throw Error();
            doc.fullscreenElement = true;
          },
        },
        async exitFullscreen() {
          doc.fullscreenElement = false;
        },
      };
      Object.assign(globalThis, {
        document: doc,
        innerWidth: 390,
        innerHeight: 844,
        addEventListener() {},
        ResizeObserver: class {
          observe() {}
        },
      });
      display(
        true,
        () => {},
        () => {},
      );
      assert.ok(rotated);
      assert.deepEqual(point({ clientX: 50, clientY: 330 }), {
        x: 330,
        y: 340,
      });
      await button.onclick();
      assert.equal(attrs["aria-pressed"], String(support));
      if (support) await button.onclick();
      assert.ok(rotated);
      assert.equal(attrs["aria-pressed"], "false");
    },
  );

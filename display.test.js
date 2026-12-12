import test from "node:test";
import assert from "node:assert/strict";
import { display } from "./display.js";
for (const support of [true, false])
  test(
    "fullscreen requests landscape and restores orientation, lock supported: " +
      support,
    async () => {
      const calls = [],
        events = {},
        button = { setAttribute() {} };
      const doc = {
        querySelector: () => button,
        body: { classList: { toggle: (key, value) => value } },
        documentElement: {
          requestFullscreen: async () => {
            doc.fullscreenElement = true;
          },
        },
        exitFullscreen: async () => {
          doc.fullscreenElement = false;
          events.fullscreenchange();
        },
        addEventListener: (type, cb) => (events[type] = cb),
      };
      Object.assign(globalThis, {
        document: doc,
        innerWidth: 390,
        innerHeight: 844,
        addEventListener: () => {},
        ResizeObserver: class {
          observe() {}
        },
        screen: {
          orientation: {
            lock: async (value) => {
              calls.push(value);
              if (!support) throw Error("unsupported");
            },
            unlock: () => calls.push("unlock"),
          },
        },
      });
      display(
        true,
        () => {},
        () => {},
      );
      await button.onclick();
      await button.onclick();
      assert.deepEqual(
        calls,
        support ? ["landscape", "unlock"] : ["landscape"],
      );
    },
  );

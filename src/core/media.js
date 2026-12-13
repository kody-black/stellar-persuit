// Inlined before the module graph so downloads overlap the Three.js bundle.
function mediaSource() {
  if (
    location.origin !== "https://kody-black.github.io" ||
    !location.pathname.startsWith("/stellar-persuit/") ||
    document.body.dataset.offline ||
    !window.crypto?.subtle
  )
    return null;
  const base =
    "https://stellar-persuit-d2frxw6of236b868-1309831678.tcloudbaseapp.com/media/4480b71/";
  const origin = new URL(base).origin;
  const hashes = {
    "dusk.webp":
      "474074e266300bf95ceb8cb925c85e86831d40b49c36861299dee35c82955cb6",
    "night.webp":
      "72b611d9f9555fda96cb7c8c5f365bbc32159bbcade9e53c2f029f4597eb167a",
    "after-rain.mp3":
      "54e3446709f76a6b7d314716cbcb5e7566b14b03dcd40d6c699524355636c876",
    "twin-lights.mp3":
      "a70c87a25a7c746f0f9dd5a4b482cc3e9a873133fa4c98b27a30c4714f6a8eff",
  };
  const pending = new Map();
  let connected;
  function connect() {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.referrerPolicy = "no-referrer";
    frame.src = base + "loader.html";
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        window.removeEventListener("message", receive);
        frame.remove();
        resolve(null);
      }, 3500);
      function receive({ origin: from, source, data }) {
        if (from !== origin || source !== frame.contentWindow) return;
        if (data === "ready") {
          clearTimeout(timer);
          resolve(source);
        } else pending.get(data?.file)?.(data.bytes);
      }
      window.addEventListener("message", receive);
      document.body.append(frame);
    });
  }
  async function valid(bytes, file) {
    if (!(bytes instanceof ArrayBuffer)) return false;
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return (
      Array.from(new Uint8Array(hash), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("") === hashes[file]
    );
  }
  return async (path) => {
    const file = path.replace(/^\.\//, "");
    if (!Object.hasOwn(hashes, file)) return null;
    let cache;
    const key = base + file;
    try {
      cache = await caches.open("stellar-media-v1");
      const hit = await cache.match(key);
      if (hit) {
        const bytes = await hit.arrayBuffer();
        if (await valid(bytes, file)) return bytes;
        await cache.delete(key);
      }
    } catch {}
    const loader = await (connected ??= connect());
    if (!loader) return null;
    const bytes = await new Promise((resolve) => {
      function finish(value) {
        clearTimeout(timer);
        pending.delete(file);
        resolve(value);
      }
      const timer = setTimeout(() => finish(null), 12000);
      pending.set(file, finish);
      loader.postMessage(file, origin);
    });
    if (!(await valid(bytes, file))) return null;
    cache?.put(key, new Response(bytes.slice(0))).catch(() => {});
    return bytes;
  };
}

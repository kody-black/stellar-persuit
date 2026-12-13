// Independent of the rendering module graph. Late loading must not block play.
(() => {
  if (
    location.origin !== "https://kody-black.github.io" ||
    !location.pathname.startsWith("/stellar-persuit/") ||
    document.body.dataset.offline
  )
    return;
  const toggle = document.getElementById("usage");
  const key = "stellar-visit-v1",
    off = "stellar-usage-off";
  let visitor,
    page,
    ride,
    current,
    queue = new Map(),
    timer;
  const from = new URLSearchParams(location.search).get("from");
  const source = ["github", "xhs", "bilibili"].includes(from)
    ? from
    : from
      ? "other"
      : "direct";
  const mobile = document.body.classList.contains("touch");
  const uuid = () => crypto.randomUUID();
  const snapshot = (stage) => ({
    stage,
    id: uuid(),
    seconds: 0,
    load: 0,
    hits: 0,
    jumps: 0,
    stars: 0,
    shares: false,
    ranked: false,
  });
  function flush() {
    clearTimeout(timer);
    timer = null;
    if (!visitor || !queue.size) return;
    const events = Array.from(queue.values());
    queue.clear();
    try {
      if (localStorage.getItem(off) || localStorage.getItem(key) !== visitor)
        return;
      fetch(
        "https://stellar-persuit-d2frxw6of236b868-1309831678.ap-shanghai.app.tcloudbase.com/stellar-rank",
        {
          method: "POST",
          body: JSON.stringify({
            metrics: { visitor, source, mobile, events },
          }),
          keepalive: true,
          credentials: "omit",
          referrerPolicy: "no-referrer",
        },
      ).catch(() => {});
    } catch {}
  }
  function save(s) {
    queue.set(s.id, s);
    if (queue.size >= 8) flush();
    else timer ??= setTimeout(flush, 1400);
  }
  function ready() {
    if (!page || page.stage) return;
    page.stage = 1;
    page.load = Math.min(120000, Math.round(performance.now()));
    save(page);
  }
  function update() {
    if (!current) return;
    current.seconds = Math.min(3600, Math.round(ride.elapsed));
    current.stars = ride.stars;
    current.jumps = ride.jumps;
    save(current);
  }
  function stop() {
    visitor = page = ride = current = null;
    queue.clear();
    clearTimeout(timer);
    timer = null;
  }
  function init() {
    stop();
    try {
      toggle.checked = !localStorage.getItem(off);
      if (toggle.checked) {
        visitor = localStorage.getItem(key) || uuid();
        localStorage.setItem(key, visitor);
        page = snapshot(0);
        save(page);
        if (!document.body.classList.contains("loading")) ready();
      }
      toggle.closest("div").hidden = false;
    } catch {
      stop();
      toggle.closest("div").hidden = true;
    }
  }
  toggle.onchange = () => {
    try {
      if (toggle.checked) localStorage.removeItem(off);
      else {
        stop();
        localStorage.setItem(off, "1");
        localStorage.removeItem(key);
      }
      init();
    } catch {
      stop();
    }
  };
  addEventListener("storage", (e) => {
    if (e.key === off || e.key === null) init();
  });
  addEventListener("stellar-ready", ready);
  addEventListener("stellar-ranked", () => {
    if (current?.stage === 6) {
      current.ranked = true;
      save(current);
    }
  });
  document.getElementById("share").addEventListener("click", () => {
    if (page) {
      page.shares = true;
      save(page);
    }
  });
  function leave() {
    update();
    flush();
  }
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });
  window.usageStats = {
    mode(next, r) {
      if (!visitor) return;
      if (next === "ride" && ride !== r) {
        update();
        ride = r;
        current = snapshot(2);
        save(current);
      } else if (next === "home") {
        update();
        current = ride = null;
      } else if (next === "pause") update();
      else if (next === "end" && current) {
        current.stage = 6;
        update();
        flush();
      }
    },
    step(r, finish, hit) {
      if (!current || ride !== r) return;
      if (hit) current.hits++;
      const stage = 2 + Math.min(3, Math.floor((4 * r.d) / finish));
      if (stage > current.stage) {
        current.stage = stage;
        update();
      }
    },
  };
  init();
})();

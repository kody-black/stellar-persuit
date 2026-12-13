import { beatPosition } from "./pulse.js";
import { accents, intensity } from "./accents.js";
import { ambience } from "./ambience.js";
// On-demand audio. The ride and stargazing arrangements share a motif.
export function soundtrack(button) {
  let ctx,
    environment,
    motif,
    current,
    ready = false,
    enabled = true,
    mode = "home",
    pending = 0;
  const buffers = new Map();
  try {
    enabled = localStorage.getItem("stellar-sound") !== "off";
  } catch {}
  function refresh() {
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "静音" : "开启音乐");
  }
  function load(key) {
    if (!buffers.has(key)) {
      const stored = window.boot.audio.get(key);
      window.boot.audio.delete(key);
      const data = (
        stored
          ? Promise.resolve(stored)
          : fetch(button.dataset[key]).then((response) => {
              if (!response.ok) throw Error("Soundtrack unavailable");
              return response.arrayBuffer();
            })
      )
        .then((bytes) => ctx.decodeAudioData(bytes))
        .catch((error) => {
          buffers.delete(key);
          throw error;
        });
      buffers.set(key, data);
    }
    return buffers.get(key);
  }
  async function sync(id) {
    if (!ready || !enabled || mode === "pause" || document.hidden) {
      if (ctx?.state === "running") await ctx.suspend();
      return;
    }
    ctx ??= new AudioContext();
    const home = mode === "home";
    const key = home ? "home" : mode === "end" ? "finale" : "ride";
    if (ctx.state !== "running") await ctx.resume();
    if (id !== pending) return;
    environment ??= ambience(ctx);
    if (home) environment(null);
    if (current?.key === key) return;
    const buffer = await load(home ? "finale" : key);
    if (id !== pending) return;
    if (key === "ride") motif ??= accents(ctx);
    const now = ctx.currentTime,
      fade = current || home ? 1.65 : 0.55;
    if (current) {
      const volume = current.gain.gain;
      volume.cancelScheduledValues(now);
      volume.setValueAtTime(volume.value, now);
      volume.linearRampToValueAtTime(0, now + fade);
      current.source.stop(now + fade);
      current.layer?.stop(now + fade);
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(home ? 0.099 : 0.33, now + fade);
    source.connect(gain).connect(ctx.destination);
    const start = ctx.currentTime;
    source.start(start);
    let layer, level;
    if (key === "ride") {
      layer = ctx.createBufferSource();
      level = ctx.createGain();
      level.gain.value = 0;
      layer.buffer = motif;
      layer.loop = true;
      layer.playbackRate.value = (4 * motif.duration) / buffer.duration;
      layer.connect(level).connect(gain);
      layer.start(start);
    }
    current = { source, gain, key, layer, level, start };
    button.dataset.playing = key;
  }
  function update() {
    const id = ++pending;
    sync(id).catch((error) => {
      if (id !== pending || error.name === "NotAllowedError" || mode === "home")
        return;
      enabled = false;
      refresh();
      ctx?.suspend();
    });
  }
  window.addEventListener(
    "stellar-ready",
    () => {
      ready = true;
      update();
    },
    { once: true },
  );
  // Some browsers leave resume() pending until a trusted gesture.
  function unlock() {
    if (ready && enabled && mode !== "pause" && ctx?.state !== "running")
      update();
  }
  for (const event of ["pointerdown", "click", "keydown"])
    window.addEventListener(event, unlock, true);
  button.onclick = () => {
    enabled = !enabled;
    try {
      localStorage.setItem("stellar-sound", enabled ? "on" : "off");
    } catch {}
    refresh();
    update();
  };
  document.addEventListener("visibilitychange", () => {
    if (ready) update();
  });
  refresh();
  return {
    change(next) {
      if (next === "end") environment?.({ v: 0 });
      if (next !== "pause" && current?.level)
        current.level.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      mode = next;
      update();
    },
    ride(r, rain) {
      if (enabled && mode === "ride" && ctx?.state === "running") {
        environment?.(r, rain);
        current?.level?.gain.setTargetAtTime(
          intensity(r),
          ctx.currentTime,
          0.13,
        );
      }
    },
    beat(elapsed) {
      return enabled && current?.key === "ride"
        ? beatPosition(
            ctx.currentTime - current.start,
            current.source.buffer.duration,
          )
        : elapsed / 0.6;
    },
    get audio() {
      return enabled ? ctx : null;
    },
  };
}

const $ = (id) => document.getElementById(id);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
export function results(r) {
  let record = "";
  try {
    const best = Number(localStorage.getItem("stellar-best") || 0);
    if (r.score > best) localStorage.setItem("stellar-best", r.score);
    record = r.score > best ? " · 新纪录" : " · 最佳 " + best;
  } catch {}
  $("stats").textContent =
    r.score +
    " 分" +
    record +
    "\n" +
    r.elapsed.toFixed(1) +
    " 秒  ·  " +
    r.stars +
    " 星尘  ·  " +
    r.best +
    " 连击";
}
export function hud(r, touch, auto) {
  $("score").textContent = "✦ " + r.score.toLocaleString();
  $("combo").textContent = r.magnet
    ? "磁吸 " + r.magnet.toFixed(1) + " s"
    : r.combo > 1
      ? "× " + r.combo + " 连击"
      : "";
  $("scoreboard").classList.toggle("pulse", r.flash > 0.16);
  $("charge").firstElementChild.style.width =
    (r.boost ? r.boost / 3 : r.energy / 5) * 100 + "%";
  $("boost").classList.toggle("charged", r.energy === 5 || !!r.boost);
  if (touch) {
    const label = r.boost
      ? r.boost.toFixed(1) + " s"
      : r.energy === 5
        ? "冲刺"
        : r.energy + " / 5";
    const text = $("boost").querySelector("span");
    if (text.textContent !== label) text.textContent = label;
    $("boost").style.setProperty("--fill", r.energy * 20 + "%");
  }
  $("hint").textContent = r.boost
    ? "疾风冲刺 " + r.boost.toFixed(1) + " s"
    : r.energy === 5
      ? auto
        ? "自动冲刺就绪"
        : touch
          ? "轻触冲刺"
          : "Shift 冲刺"
      : "星尘 " + r.energy + " / 5";
}
export function chime(audio, pitch) {
  if (audio?.state !== "running") return;
  const osc = audio.createOscillator(),
    amp = audio.createGain(),
    now = audio.currentTime;
  osc.frequency.value = pitch;
  amp.gain.setValueAtTime(0.065, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  osc.connect(amp).connect(audio.destination);
  osc.start();
  osc.stop(now + 0.29);
}
export function trails(ctx, r) {
  if (motion.matches) return;
  const { width: w, height: h } = ctx.canvas;
  if (r.boost || r.hit) {
    ctx.save();
    ctx.translate(w / 2, h * 0.52);
    const a = r.hit ? "255,95,45" : "89,234,255";
    const tint = ctx.createRadialGradient(
      0,
      0,
      0,
      0,
      0,
      Math.hypot(w, h) * 0.55,
    );
    tint.addColorStop(0.44, "transparent");
    tint.addColorStop(1, "rgba(" + a + ",.42)");
    ctx.fillStyle = tint;
    ctx.fillRect(-w / 2, -h * 0.52, w, h);
    if (r.boost) {
      ctx.strokeStyle = "#d9ffff90";
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const u = 0.34 + ((r.elapsed * 1.1 + i * 0.763) % 1) * 0.45;
        const x = w * Math.cos(i * 2.4),
          y = h * Math.sin(i * 2.4);
        ctx.moveTo(x * u, y * u);
        ctx.lineTo(x * (u + 0.06), y * (u + 0.06));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  if (r.flash) {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.69);
    ctx.fillStyle = "#ffdc80";
    for (let i = 0; i < 12; i++) {
      const a = 2.4 * i,
        b = (0.32 - r.flash) * 390;
      ctx.fillRect(
        Math.cos(a) * b,
        Math.sin(a) * b,
        12 * r.flash,
        12 * r.flash,
      );
    }
    ctx.restore();
  }
}

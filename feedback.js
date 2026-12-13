import { quiet } from "./route-length.js";
import { speedBonus } from "./scoring.js";
const $ = (id) => document.getElementById(id);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
export function results(r, time) {
  const bonus = speedBonus(Math.round(r.elapsed * 100));
  const points = r.score + bonus;
  let record = "";
  try {
    const key = "stellar-best-v181";
    const best = Number(localStorage.getItem(key) || 0);
    if (points > best) localStorage.setItem(key, points);
    record = points > best ? " · 新纪录" : "";
  } catch {}
  $("stats").textContent =
    `${points.toLocaleString()} 分${record}\n星尘与技巧 ${r.score.toLocaleString()} · 竞速 +${bonus.toLocaleString()}\n${time}`;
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
  $("boost").classList.toggle(
    "charged",
    r.energy === 5 || !!r.boost || !!r.meteor,
  );
  if (touch) {
    const label = r.meteor
      ? r.meteor.toFixed(1) + " s"
      : r.boost
        ? r.boost.toFixed(1) + " s"
        : r.energy === 5
          ? "冲刺"
          : r.energy + " / 5";
    const text = $("boost").querySelector("span");
    if (text.textContent !== label) text.textContent = label;
    $("boost").style.setProperty("--fill", r.energy * 20 + "%");
  }
  $("hint").textContent = touch
    ? ""
    : r.meteor
      ? "流星 " + r.meteor.toFixed(1) + " s"
      : r.boost
        ? "冲刺 " + r.boost.toFixed(1) + " s"
        : r.energy === 5
          ? auto
            ? "自动冲刺就绪"
            : "Shift 冲刺"
          : "星尘 " + r.energy + " / 5";
}
export function chime(audio, pitch, delay = 0) {
  if (audio?.state !== "running") return;
  const osc = audio.createOscillator(),
    amp = audio.createGain(),
    now = audio.currentTime + delay;
  osc.frequency.value = pitch;
  amp.gain.setValueAtTime(0.065, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.29);
}
export function flourish(audio, level) {
  const root = [523, 659, 784, 880, 1047][level - 1];
  chime(audio, root);
  chime(audio, root * 1.5, 0.085);
  if (level >= 3) chime(audio, root * 2, 0.17);
}
function sparks(ctx, r, w, h) {
  const age = 1 - r.spark / 0.48;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(0.5 * w, 0.865 * h);
  ctx.globalAlpha = (1 - age) ** 0.8;
  ctx.lineWidth = Math.max(1, h / 375);
  for (let i = 0; i < 12 + 4 * r.streak; i++) {
    const dir = i % 2 ? 1 : -1;
    const x = dir * h * (0.035 + age * (0.13 + 0.38 * ((i * 0.618) % 1)));
    const y = h * (age * age * 0.32 - age * (0.12 + (i % 7) * 0.069));
    ctx.strokeStyle = i % 3 ? "#6df5fc" : "#ffc36e";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dir * h * 0.024, y + h * 0.013);
    ctx.stroke();
  }
  ctx.restore();
}
export function trails(ctx, r) {
  if (r.d >= quiet) return;
  if (motion.matches) return;
  const { width: w, height: h } = ctx.canvas;
  if (r.spark) sparks(ctx, r, w, h);
  if (r.boost || r.meteor || r.hit) {
    ctx.save();
    ctx.translate(w / 2, h * 0.52);
    const a = r.hit ? "255,95,45" : r.meteor ? "167,129,255" : "89,234,255";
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
    if (r.boost || r.meteor) {
      ctx.strokeStyle = "#d9ffff90";
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const u = 0.34 + ((r.d * 0.046 + i * 0.763) % 1) * 0.45;
        const x = w * Math.cos(i * 2.4),
          y = h * Math.sin(i * 2.4);
        ctx.moveTo(x * u, y * u);
        ctx.lineTo(x * (u + 0.085), y * (u + 0.085));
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
// Short pitched sweep, independent of the weather buses.
export function sweep(ctx, pass = false) {
  if (!ctx) return;
  const osc = ctx.createOscillator(),
    level = ctx.createGain(),
    t = ctx.currentTime;
  osc.frequency.setValueAtTime(pass ? 560 : 147, t);
  osc.frequency.exponentialRampToValueAtTime(pass ? 110 : 587, t + 0.22);
  level.gain.setValueAtTime(0, t);
  level.gain.linearRampToValueAtTime(0.042, t + 0.045);
  level.gain.exponentialRampToValueAtTime(0.0001, t + 0.29);
  osc.connect(level).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.3);
}

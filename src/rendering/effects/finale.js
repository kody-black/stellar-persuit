import { ridePhoto } from "../../ui/share.js";
import { lakeside } from "../environment/lakeside.js";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const twins = [
  [0.555, 0.116],
  [0.624, 0.084],
  [0.58, 0.179],
  [0.649, 0.151],
  [0.552, 0.228],
  [0.614, 0.217],
  [0.686, 0.167],
  [0.61, 0.31],
  [0.659, 0.291],
  [0.682, 0.347],
  [0.737, 0.285],
];
const links = [
  [0, 2],
  [1, 3],
  [2, 4],
  [2, 5],
  [3, 5],
  [3, 6],
  [2, 7],
  [5, 8],
  [3, 9],
  [6, 10],
];
function glow(ctx, x, y, r) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.16, "#9ce8ff99");
  gradient.addColorStop(1, "#60aaff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// Mirror the same 350 / 480 vertical compression as the shoreline panorama.
function reflection(ctx, x, y, tx, ty, w, h, t, warm) {
  const shore = 730 / 1080;
  ctx.fillStyle = warm ? "#ffbc77" : "#88caff";
  const alpha = ctx.globalAlpha;
  for (let j = 0; j < 24; j++) {
    const u = j / 24;
    const v = shore + ((shore - (y + (ty - y) * u) / h) * 350) / 480;
    if (v > 1) break;
    const ripple = Math.sin(j * 74 + t * 1.7);
    const length = w * (0.003 + 0.009 * Math.abs(ripple));
    ctx.globalAlpha = alpha * (1 - u) * (0.27 + 0.14 * ripple);
    ctx.fillRect(
      x + (tx - x) * u + w * 0.008 * ripple - length / 2,
      h * v,
      length,
      Math.max(1, h * 0.0016),
    );
  }
}
export function shower(ctx, time, shot) {
  const { width: w, height: h } = ctx.canvas,
    ending = !!shot;
  const t = reduced.matches ? 3.8 : time;
  const reveal = shot?.stars ?? 0;
  ctx.save();
  if (ending) {
    ctx.globalAlpha = reveal;
    if (reveal > 0) ctx.drawImage(lakeside(nightSource()), 0, 0, w, h);
    for (let i = 0; i < 75; i++) {
      const u = i / 75;
      ctx.fillStyle =
        "rgba(255,209,163," + (0.05 + 0.045 * Math.sin(1.6 * t + i * 4)) + ")";
      ctx.fillRect(
        w * (0.76 + Math.sin(i * 73) * (0.016 + u * 0.05)),
        h * (0.68 + u * 0.19),
        w * (0.001 + 0.009 * u),
        0.7,
      );
    }
    ctx.strokeStyle = "#bde2ff38";
    ctx.lineWidth = Math.max(0.65, h / 1200);
    const point = ([x, y]) => [
      0.64 * w + (x - 0.64) * Math.min(w, h * 1.62),
      h * y,
    ];
    ctx.beginPath();
    for (const [a, b] of links) {
      const [x, y] = point(twins[a]),
        [endX, endY] = point(twins[b]);
      ctx.moveTo(x, y);
      ctx.lineTo(x + (endX - x) * reveal, y + (endY - y) * reveal);
    }
    ctx.stroke();
    twins.forEach((p, i) => {
      const [x, y] = point(p);
      glow(ctx, x, y, ((i < 2 ? 16 : 7) * h) / 850 + 0.7 * Math.sin(t + i));
      if (i < 2) {
        const r = h * (0.013 + 0.002 * Math.sin(t + i));
        ctx.strokeStyle = i ? "#cff7ff99" : "#ffe7b599";
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r * 1.45);
        ctx.lineTo(x, y + r * 1.45);
        ctx.stroke();
      }
      ctx.fillStyle = i === 0 ? "#ffd998" : "white";
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        (i < 2 ? 2.2 : 1.1) * Math.max(0.68, h / 800),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
  }
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < (ending ? 27 : 3); i++) {
    // Even phase spacing keeps several meteors visible at any shutter time.
    const a = (t * 0.246 + (i * 10) / 27) % 1;
    if (a > 0.31) continue;
    const dx = (i % 2 ? 1 : -1) * (0.18 + 0.31 * ((i * 0.27183) % 1)),
      dy = 0.15 + 0.32 * ((i * 0.61803) % 1);
    const distance = 0.24 + a * 3.2 + (i % 3) * 0.058;
    const x = w * (0.61 + dx * distance),
      y = h * (0.08 + dy * distance);
    const length = Math.min(distance, 0.18 + (i % 5) * 0.066);
    const tx = x - w * dx * length,
      ty = y - h * dy * length;
    const g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.22, i % 5 ? "#91ddff" : "#ffcf92");
    g.addColorStop(1, "transparent");
    const horizon = 0.58 - 0.35 * Math.abs(x / w - 0.52);
    const skyFade = Math.max(0, Math.min(1, (horizon - y / h) / 0.08));
    ctx.globalAlpha =
      skyFade * Math.sin((Math.PI * a) / 0.31) * (i < 3 ? 1 : reveal);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(0.65, h / 850) * (i % 4 ? 0.9 : 1.7);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth *= 4;
    ctx.stroke();
    ctx.globalAlpha *= 3.4;
    glow(ctx, x, y, Math.max(4, h / 120) * (i % 4 ? 1 : 1.6));
    if (ending && x > 0.13 * w && x < 0.87 * w && skyFade > 0) {
      ctx.globalAlpha *= reveal;
      reflection(ctx, x, y, tx, ty, w, h, t, i % 5 === 0);
    }
  }
  ctx.restore();
}

export function nightSource() {
  const img = document.querySelector("#sky img:last-child");
  return img.classList.contains("ready")
    ? img
    : document.querySelector("#night-backup");
}
export function savePhoto(button, time, scored, capture) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const c = canvas.getContext("2d");
  const label = button.querySelector("span");
  const original = label.textContent;
  button.disabled = true;
  function finish(ok) {
    label.textContent = ok ? "已生成" : "重试保存";
    setTimeout(() => {
      button.disabled = false;
      label.textContent = original;
    }, 1300);
  }
  try {
    if (capture) ridePhoto(c, capture());
    else shower(c, time, { stars: 1 });
    if (scored) drawResults(c);
    canvas.toBlob((blob) => {
      if (!blob) return finish(false);
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = "Geminids-" + Date.now() + ".png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      finish(true);
    }, "image/png");
  } catch {
    finish(false);
  }
}

// Read the same title, record and split text as the finish screen. Layout offsets
// stay in game coordinates even when the phone rotates the whole document.
function drawResults(c) {
  const main = document.querySelector("main");
  const { width, height } = c.canvas;
  const scale = Math.min(
    height / document.body.clientHeight,
    (width / main.offsetWidth) * 0.83,
  );
  c.save();
  const shade = c.createLinearGradient(0, height, width * 0.19, height * 0.48);
  shade.addColorStop(0, "#040f22bf");
  shade.addColorStop(1, "transparent");
  c.fillStyle = shade;
  c.fillRect(0, 0, width, height);
  c.translate(
    (width * main.offsetLeft) / document.body.clientWidth,
    (height * main.offsetTop) / document.body.clientHeight,
  );
  c.scale(scale, scale);
  const rule = main.querySelector(".label i");
  c.fillStyle = getComputedStyle(rule).color;
  c.fillRect(rule.offsetLeft, rule.offsetTop, rule.offsetWidth, 1);
  c.save();
  c.translate(rule.offsetLeft + rule.offsetWidth, rule.offsetTop + 0.5);
  c.rotate(Math.PI / 4);
  c.fillRect(-3.5, -3.5, 7, 7);
  c.restore();
  for (const el of main.querySelectorAll("#eyebrow,h1,#stats")) {
    const style = getComputedStyle(el);
    c.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    c.letterSpacing = style.letterSpacing;
    c.fillStyle = style.color;
    c.textBaseline = "middle";
    const lines = el.innerText.split("\n");
    const lineHeight = el.offsetHeight / lines.length;
    lines.forEach((line, i) =>
      c.fillText(line, el.offsetLeft, el.offsetTop + (i + 0.5) * lineHeight),
    );
  }
  c.restore();
}

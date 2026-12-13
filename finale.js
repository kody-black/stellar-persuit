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
export function shower(ctx, time, shot) {
  const { width: w, height: h } = ctx.canvas,
    ending = !!shot;
  const t = reduced.matches ? 3.8 : time;
  const reveal = shot?.stars ?? 0;
  ctx.save();
  if (ending) {
    ctx.globalAlpha = reveal;
    const water = ctx.createLinearGradient(0, 0.68 * h, 0, h);
    water.addColorStop(0, "#182d5300");
    water.addColorStop(0.25, "#122949");
    water.addColorStop(1, "#040f20");
    ctx.fillStyle = water;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    for (let i = 1; i <= 155; i++) {
      const u = i / 155,
        x = w * (0.65 + Math.sin(i * 99) * (0.045 + 0.17 * u));
      ctx.fillStyle =
        "rgba(114,195,255," + (0.09 + 0.08 * Math.cos(t * 2 + i)) + ")";
      ctx.fillRect(x, h * (0.759 + u * 0.24), w * (0.013 + 0.034 * u), 0.8);
    }
    ctx.strokeStyle = "#c3ebff88";
    ctx.lineWidth = 0.9;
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
      glow(ctx, x, y, (i < 2 ? 16 : 7) + 1.4 * Math.sin(t + i));
      ctx.fillStyle = i === 0 ? "#ffd998" : "white";
      ctx.beginPath();
      ctx.arc(x, y, i < 2 ? 2.5 : 1.45, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < (ending ? 27 : 3); i++) {
    const a = (t * (0.22 + (i % 4) * 0.027) + i * 0.618) % 1;
    if (a > 0.31) continue;
    const dx = (i % 2 ? 1 : -1) * (0.18 + 0.31 * ((i * 0.37) % 1)),
      dy = 0.16 + 0.31 * ((i * 0.73) % 1);
    const distance = 0.24 + a * 3.2;
    const x = w * (0.6 + dx * distance),
      y = h * (0.08 + dy * distance);
    const tx = x - w * dx * 0.41,
      ty = y - h * dy * 0.41;
    const g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.22, i % 5 ? "#91ddff" : "#ffcf92");
    g.addColorStop(1, "transparent");
    ctx.globalAlpha = Math.sin((Math.PI * a) / 0.31) * (i < 3 ? 1 : reveal);
    ctx.strokeStyle = g;
    ctx.lineWidth = i % 4 ? 1 : 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();
    glow(ctx, x, y, 6);
  }
  ctx.restore();
}

export function nightSource() {
  const img = document.querySelector("#sky img:last-child");
  return img.classList.contains("ready")
    ? img
    : document.querySelector("#night-backup");
}
export function savePhoto(button, time) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const c = canvas.getContext("2d");
  const label = button.querySelector("span");
  button.disabled = true;
  function finish(ok) {
    label.textContent = ok ? "已生成" : "重试保存";
    setTimeout(() => {
      button.disabled = false;
      label.textContent = "保存截图";
    }, 1300);
  }
  try {
    c.drawImage(nightSource(), 0, 0, canvas.width, canvas.height);
    shower(c, time, { stars: 1 });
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

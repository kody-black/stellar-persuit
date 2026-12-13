// Generate once per sky source. Mirror the actual mountain colours in the lake.
let cached, source;
export function lakeside(image) {
  if (source === image) return cached;
  const canvas = document.createElement("canvas");
  const w = (canvas.width = 1920),
    h = (canvas.height = 1080),
    shore = 730;
  const c = canvas.getContext("2d");
  c.drawImage(image, 0, 0, w, h);
  let seed = 721;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function bank(side, extent, y, rise, color, trees) {
    c.fillStyle = color;
    const edge = side === 1 ? 0 : w;
    const top = (u) =>
      y -
      rise *
        (1 - u) ** 1.4 *
        (0.89 + 0.12 * Math.sin(u * 16 + side) + 0.042 * Math.sin(62 * u));
    c.beginPath();
    c.moveTo(edge, y);
    for (let i = 0; i <= extent; i++)
      c.lineTo(edge + i * side, top(i / extent) - random() * 2);
    c.closePath();
    c.fill();
    c.beginPath();
    for (let i = 0; i < extent; i += 1 + random() * 2) {
      const u = i / extent,
        x = edge + side * i,
        b = top(u) + 2;
      const size = trees * (1 - u) * (0.15 + random() ** 2);
      c.moveTo(x, b - size);
      for (let k = 1; k <= 6; k++) {
        c.lineTo(x + size * k * 0.026, b - size * (1 - k / 6));
        c.lineTo(x + size * k * 0.012, b - size * (1 - (k - 0.86) / 6));
      }
      c.lineTo(x, b);
      c.lineTo(x - size * 0.16, b);
      c.closePath();
    }
    c.fill();
  }
  bank(1, 880, shore, 95, "#142950", 19);
  bank(-1, 560, shore, 62, "#17294b", 21);
  bank(1, 670, shore, 55, "#081c39", 31);
  bank(-1, 365, shore, 49, "#081c39", 34);
  for (const anchor of [460, 542, 696, 1430, 1490, 1620]) {
    for (let i = 0; i < 18; i++) {
      const x = anchor + (random() - random()) * 65,
        y = shore - 3 - random() ** 2 * 11;
      const g = c.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, "#ffad693a");
      g.addColorStop(1, "#ff9f5900");
      c.fillStyle = g;
      c.fillRect(x - 7, y - 7, 14, 14);
      c.fillStyle = random() > 0.3 ? "#ffd898" : "#f9fbff";
      c.fillRect(x, y, 1 + random() * 2, 1.5);
    }
  }
  // Ripples lengthen toward the viewer. Sample only pixels above the waterline.
  c.fillStyle = "#06172f";
  c.fillRect(0, shore, w, h - shore);
  for (let y = shore; y < h; y++) {
    const v = (y - shore) / (h - shore);
    const shift = (random() - 0.5) * (5 + v * 38) + Math.sin(y * 0.29) * v * 11;
    const sy = shore - 2 - Math.floor(v * (460 + random() * 40));
    c.globalAlpha = 0.78 - 0.31 * v + random() * 0.09;
    c.drawImage(canvas, 0, sy, w, 1, shift - 25, y, w + 50, 1);
  }
  for (let i = 0; i < 5400; i++) {
    const v = random();
    c.globalAlpha = random() * 0.16;
    c.fillStyle = random() < 0.35 ? "#86a9da" : "#010b25";
    c.fillRect(
      random() * w,
      shore + v * (h - shore),
      random() * (10 + 60 * v),
      0.5 + random(),
    );
  }
  c.globalAlpha = 1;
  bank(-1, 470, h, 149, "#040d1d", 153);
  bank(1, 390, h, 85, "#040d1d", 80);
  const shade = c.createRadialGradient(
    w * 0.55,
    h * 0.42,
    h * 0.3,
    w * 0.55,
    h * 0.42,
    w * 0.62,
  );
  shade.addColorStop(0, "#01091a00");
  shade.addColorStop(1, "#01091a88");
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  source = image;
  cached = canvas;
  return canvas;
}

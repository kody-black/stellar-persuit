// Only reveal a complete frame. A rejected decode can still be a valid loaded image.
async function prepare(image) {
  const loaded = new Promise((resolve) => {
    if (image.complete) return resolve();
    for (const event of ["load", "error"])
      image.addEventListener(event, resolve, { once: true });
  });
  try {
    await image.decode();
  } catch {
    await loaded;
  }
  if (!image.naturalWidth && image.dataset.fallback) {
    image.src = image.dataset.fallback;
    delete image.dataset.fallback;
    return prepare(image);
  }
  if (image.naturalWidth) image.classList.add("ready");
}
// Independent of image requests and decoding. A late night texture can fade
// over this star field without ever revealing the overcast layer again.
function starField() {
  const sky = document.createElement("canvas");
  sky.width = 1280;
  sky.height = 720;
  const c = sky.getContext("2d"),
    g = c.createLinearGradient(0, 0, 0, 720);
  for (const [y, color] of [
    [0, "#020622"],
    [0.32, "#182355"],
    [0.56, "#28618a"],
    [0.68, "#bb8396"],
    [0.79, "#132746"],
    [1, "#031124"],
  ])
    g.addColorStop(y, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 720);
  let seed = 74;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) {
    const x = random() * 1280,
      y =
        i < 1900
          ? random() * 468
          : 80 + x * 0.2 + (random() + random() - 1) * 140;
    c.fillStyle = i % 4 ? "#caedff" : "#ffe9da";
    c.globalAlpha = 0.12 + random() * 0.8;
    c.beginPath();
    c.arc(x, y, random() ** 5 * 1.45 + 0.22, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ["#24385b", "#122546", "#09182c"][j];
    c.beginPath();
    c.moveTo(0, 720);
    for (let x = 0; x <= 1280; x += 4)
      c.lineTo(
        x,
        490 +
          j * 26 -
          Math.abs(x - 630) * 0.2 +
          20 * Math.sin(x * 0.019 + j) +
          9 * Math.sin(x * 0.08) +
          random() * 8,
      );
    c.lineTo(1280, 720);
    c.fill();
  }
  sky.id = "night-backup";
  sky.style.opacity = 0;
  document.querySelector("#sky").prepend(sky);
  return sky;
}
export function createSky() {
  const layers = [...document.querySelectorAll("#sky img")];
  const backup = starField();
  layers.forEach(prepare);
  let previous = -1;
  return (night) => {
    if (previous === night) return;
    previous = night;
    layers[0].style.setProperty("--mix", 1 - night);
    backup.style.opacity = night;
    layers[1].style.setProperty("--mix", night);
  };
}

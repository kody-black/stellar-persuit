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
export function createSky() {
  const layers = [...document.querySelectorAll("#sky img")];
  layers.forEach(prepare);
  let previous = -1;
  return (night) => {
    if (previous === night) return;
    previous = night;
    layers[1].style.setProperty("--mix", night);
  };
}

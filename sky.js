// Keep both horizons in the same viewport. Never expose a partial image decode.
export function createSky() {
  const layers = [...document.querySelectorAll("#sky img")];
  for (const image of layers) {
    image
      .decode()
      .then(() => image.classList.add("ready"))
      .catch(() => image.remove());
  }
  let previous = -1;
  return (night) => {
    if (previous === night) return;
    previous = night;
    layers[1].style.setProperty("--mix", night);
  };
}

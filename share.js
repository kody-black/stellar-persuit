import { clock } from "./pace.js";
const $ = (id) => document.getElementById(id);
export function sharing(mode, setMode, save) {
  const panel = $("sharing"),
    formats = $("formats"),
    fallback = panel.querySelector("input");
  const background = [...document.body.children].filter((el) => el !== panel);
  let resume = false;
  function expand(show) {
    formats.hidden = !show;
    $("pictures").setAttribute("aria-expanded", show);
  }
  $("share").onclick = () => {
    resume = mode() === "ride";
    if (resume) setMode("pause");
    expand(false);
    fallback.hidden = true;
    panel.hidden = false;
    background.forEach((el) => (el.inert = true));
    $("gameLink").focus();
  };
  function close() {
    panel.hidden = true;
    background.forEach((el) => (el.inert = false));
    if (resume && !document.hidden) setMode("ride");
    $("share").focus();
  }
  $("dismiss").onclick = close;
  panel.onclick = (e) => {
    if (e.target === panel) close();
  };
  document.addEventListener("keydown", (e) => {
    if (!panel.hidden && e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  });
  for (const [id, url] of [
    ["gameLink", "https://kody-black.github.io/stellar-persuit/"],
    ["repoLink", "https://github.com/kody-black/stellar-persuit"],
  ]) {
    const button = $(id),
      label = button.textContent;
    button.onclick = async () => {
      fallback.hidden = true;
      button.disabled = true;
      try {
        await navigator.clipboard.writeText(url);
        button.textContent = "已复制";
        setTimeout(() => {
          button.textContent = label;
          button.disabled = false;
        }, 1100);
      } catch {
        button.disabled = false;
        if (panel.hidden) return;
        fallback.hidden = false;
        fallback.value = url;
        fallback.focus();
        fallback.select();
      }
    };
  }
  $("pictures").onclick = () => expand(formats.hidden);
  for (const id of ["clean", "scored"])
    $(id).onclick = () => save($(id), id === "scored");
}

// Composite only scene layers. Crop to 16:9 around the rider without stretching.
export function ridePhoto(c, weather) {
  const { width: w, height: h } = weather;
  const scale = Math.max(c.canvas.width / w, c.canvas.height / h);
  c.save();
  c.translate(
    (c.canvas.width - w * scale) / 2,
    (c.canvas.height - h * scale) / 2,
  );
  c.scale(scale, scale);
  c.fillStyle = "#203951";
  c.fillRect(0, 0, w, h);
  const sky = $("sky");
  for (const layer of [
    sky.querySelector("img"),
    $("night-backup"),
    sky.querySelector("img:last-child"),
  ]) {
    c.globalAlpha = Number(getComputedStyle(layer).opacity);
    if (layer instanceof HTMLImageElement) {
      if (!layer.naturalWidth || !layer.classList.contains("ready")) continue;
      const k = Math.max(
        w / layer.naturalWidth,
        (h * 0.94) / layer.naturalHeight,
      );
      const width = layer.naturalWidth * k,
        height = layer.naturalHeight * k;
      c.drawImage(
        layer,
        (w - width) * 0.6,
        (h * 0.94 - height) * 0.59 -
          h * (document.body.classList.contains("touch") ? 0.12 : 0.1),
        width,
        height,
      );
    } else c.drawImage(layer, 0, 0, w, h);
  }
  const strip = sky.firstElementChild;
  const style = getComputedStyle(strip);
  c.globalAlpha = Number(style.opacity);
  c.drawImage(
    strip,
    -0.05 * w +
      new DOMMatrix(style.transform === "none" ? undefined : style.transform).e,
    0.43 * h,
    1.1 * w,
    0.57 * h,
  );
  c.globalAlpha = 1;
  c.drawImage($("world"), 0, 0, w, h);
  c.drawImage(weather, 0, 0, w, h);
  c.restore();
}
export function stamp(c, r) {
  c.save();
  const shade = c.createLinearGradient(0, 790, 0, 1080);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(1, "#031125e6");
  c.fillStyle = shade;
  c.fillRect(0, 790, 1920, 290);
  c.fillStyle = "#ffdf9f";
  c.font = "bold 72px sans-serif";
  c.fillText("✦ " + r.score.toLocaleString() + " 分", 84, 954);
  c.fillStyle = "white";
  c.font = "36px sans-serif";
  c.fillText(Math.floor(r.d) + " m   ·   " + clock(r.elapsed), 90, 1015);
  c.restore();
}

export const axis = (e) =>
  document.body.classList.contains("rotated") ? e.clientY : e.clientX;

export function display(touch, clear, resize) {
  const button = document.querySelector("#full");
  let immersive = false,
    locked = false;
  function layout() {
    const rotated = touch && immersive && innerHeight > innerWidth;
    if (document.body.classList.toggle("rotated", rotated)) clear();
    button.setAttribute("aria-pressed", String(immersive));
    button.setAttribute("aria-label", immersive ? "退出全屏" : "全屏");
    resize();
  }
  function reset() {
    immersive = false;
    if (locked) {
      screen.orientation.unlock();
      locked = false;
    }
    clear();
    layout();
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) reset();
    else layout();
  });
  addEventListener("resize", layout);
  new ResizeObserver(resize).observe(document.body);
  if (!touch && !document.fullscreenEnabled) button.hidden = true;
  button.onclick = async () => {
    if (immersive) {
      if (document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      reset();
      return;
    }
    immersive = true;
    clear();
    layout();
    try {
      await document.documentElement.requestFullscreen({
        navigationUI: "hide",
      });
      if (touch && immersive && screen.orientation?.lock) {
        await screen.orientation.lock("landscape");
        if (!immersive) screen.orientation.unlock();
        else locked = true;
      }
    } catch {
      // iOS and embedded browsers may only allow the rotated CSS stage.
      if (!touch && !document.fullscreenElement) reset();
    }
    layout();
  };
}

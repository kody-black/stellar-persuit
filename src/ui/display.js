export function point(e) {
  return document.body.classList.contains("rotated")
    ? { x: e.clientY, y: innerWidth - e.clientX }
    : { x: e.clientX, y: e.clientY };
}
export const axis = (e) => point(e).x;

export function display(touch, clear, resize) {
  const button = document.querySelector("#full");
  function layout() {
    const rotated = touch && innerHeight > innerWidth;
    if (document.body.classList.contains("rotated") !== rotated) clear();
    document.body.classList.toggle("rotated", rotated);
    const full = !!document.fullscreenElement;
    button.setAttribute("aria-pressed", String(full));
    button.setAttribute("aria-label", full ? "退出全屏" : "全屏");
    resize();
  }
  document.addEventListener("fullscreenchange", layout);
  addEventListener("resize", layout);
  new ResizeObserver(resize).observe(document.body);
  button.hidden = !document.fullscreenEnabled;
  button.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else
        await document.documentElement.requestFullscreen({
          navigationUI: "hide",
        });
    } catch {
      // A rejected browser request must never toggle the stage orientation.
      button.hidden = !document.fullscreenElement;
    }
    layout();
  };
  layout();
}

export function settings(mode, setMode) {
  const $ = (id) => document.getElementById(id),
    panel = $("options"),
    levels = [...$("levels").children];
  const prefs = { level: 3, auto: false };
  const key = "stellar-controls";
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (levels.some((b) => Number(b.textContent) === saved?.level))
      prefs.level = saved.level;
    prefs.auto = saved?.auto === true;
  } catch {}
  function update(level, auto) {
    Object.assign(prefs, { level, auto });
    levels.forEach((b, i) => b.setAttribute("aria-pressed", level === i + 1));
    $("feel").textContent = ["舒缓", "柔和", "标准", "灵敏", "极速"][level - 1];
    $("auto").setAttribute("aria-pressed", auto);
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {}
  }
  let resume = false;
  const background = [...document.body.children].filter((el) => el !== panel);
  $("settings").onclick = () => {
    resume = mode() === "ride";
    if (resume) setMode("pause");
    panel.querySelector(".settings-title").append($("sound"));
    panel.hidden = false;
    background.forEach((el) => (el.inert = true));
    levels[prefs.level - 1].focus();
  };
  levels.forEach((b, i) => (b.onclick = () => update(i + 1, prefs.auto)));
  $("defaults").onclick = () => update(3, false);
  $("auto").onclick = () => update(prefs.level, !prefs.auto);
  function close() {
    $("full").before($("sound"));
    panel.hidden = true;
    background.forEach((el) => (el.inert = false));
    $("settings").focus();
    if (resume && !document.hidden) setMode("ride");
  }
  $("done").onclick = close;
  function guide(open) {
    panel.firstElementChild.hidden = open;
    $("guide").hidden = !open;
    $(open ? "back" : "help").focus();
  }
  $("help").onclick = () => guide(true);
  $("back").onclick = () => guide(false);
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if ($("guide").hidden) close();
      else guide(false);
    }
  };
  update(prefs.level, prefs.auto);
  return prefs;
}

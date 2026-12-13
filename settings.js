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
  const background = [...document.body.children].filter(
    (el) => el !== panel && el.tagName !== "HEADER",
  );
  function showSheet(id) {
    for (const sheet of panel.querySelectorAll(":scope > .sheet"))
      sheet.hidden = sheet.id !== id;
    panel.querySelector(`#${id} button`)?.focus();
  }
  $("settings").onclick = () => {
    resume = mode() === "ride";
    if (resume) setMode("pause");
    showSheet("prefs");
    panel.hidden = false;
    background.forEach((el) => (el.inert = true));
    levels[prefs.level - 1].focus();
  };
  levels.forEach((b, i) => (b.onclick = () => update(i + 1, prefs.auto)));
  $("defaults").onclick = () => update(3, false);
  $("auto").onclick = () => update(prefs.level, !prefs.auto);
  function close() {
    panel.hidden = true;
    background.forEach((el) => (el.inert = false));
    $("settings").focus();
    if (resume && !document.hidden) setMode("ride");
  }
  $("done").onclick = close;
  $("help").onclick = () => showSheet("guide");
  $("about").onclick = () => showSheet("credits");
  for (const button of panel.querySelectorAll(".sheet-back"))
    button.onclick = () => showSheet("prefs");
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if ($("prefs").hidden) showSheet("prefs");
      else close();
    }
  };
  update(prefs.level, prefs.auto);
  return prefs;
}

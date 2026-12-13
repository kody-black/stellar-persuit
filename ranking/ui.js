import { clock } from "../pace.js";
import { identity, request } from "./client.js";
const $ = (id) => document.getElementById(id);
export function leaderboard() {
  const panel = $("board"),
    list = $("rankList"),
    button = $("trophy"),
    status = $("rankState"),
    retry = $("rankRetry");
  const background = [...document.body.children].filter((el) => el !== panel);
  if (document.body.dataset.offline || location.protocol === "file:") return;
  button.hidden = false;
  function show(rows) {
    list.replaceChildren();
    rows.forEach((row, i) => {
      const line = document.createElement("div");
      line.className = "rank-line" + (row.mine ? " mine" : "");
      for (const text of [
        i + 1,
        row.name,
        row.score.toLocaleString(),
        clock(row.cs / 100),
      ]) {
        const cell = document.createElement("span");
        cell.textContent = text;
        line.append(cell);
      }
      list.append(line);
    });
    status.textContent = rows.length ? "" : "暂无成绩";
  }
  async function load() {
    status.textContent = "加载中";
    retry.hidden = true;
    try {
      show(await request({ token: identity().token }));
    } catch {
      status.textContent = "暂时无法连接";
      retry.hidden = false;
    }
  }
  function close() {
    panel.hidden = true;
    background.forEach((el) => (el.inert = false));
    button.focus();
  }
  button.onclick = () => {
    panel.hidden = false;
    background.forEach((el) => (el.inert = true));
    $("rankClose").focus();
    list.scrollTop = 0;
    load();
  };
  $("rankClose").onclick = close;
  panel.onclick = (e) => {
    if (e.target === panel) close();
  };
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };
  retry.onclick = load;
}

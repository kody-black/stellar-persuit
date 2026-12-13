import { clock } from "../pace.js";
import { total } from "../scoring.js";
import { nickname } from "./rules.js";
import {
  identity,
  request,
  recorder,
  remember,
  createToken,
} from "./client.js";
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
  let anchor = 0;
  function paginate(direction = 0) {
    if (panel.hidden) return;
    const size = Math.max(1, Math.floor(list.clientHeight / 42));
    const count = Math.ceil(rows.length / size);
    if (direction) anchor = Math.floor(anchor / size) * size + direction * size;
    anchor = Math.max(0, Math.min(rows.length - 1, anchor));
    const page = Math.floor(anchor / size);
    const mine = rows.findIndex(row => row.mine);
    if (Math.floor(mine / size) === page) anchor = mine;
    $("pages").hidden = count < 2;
    $("pageNumber").textContent = `${page + 1} / ${count}`;
    $("prevPage").disabled = page === 0;
    $("nextPage").disabled = page >= count - 1;
    Array.from(list.children).forEach((line, i) => {
      line.hidden = Math.floor(i / size) !== page;
    });
  }
  const locate = () => {
    anchor = Math.max(0, rows.findIndex(row => row.mine));
    paginate();
  };
  new ResizeObserver(() => paginate()).observe(list);
  $("prevPage").onclick = () => paginate(-1);
  $("nextPage").onclick = () => paginate(1);
  function show(rows) {
    list.replaceChildren();
    rows.forEach((row, i) => {
      const line = document.createElement("div");
      line.className = "rank-line" + (row.mine ? " mine" : "");
      for (const text of [
        i + 1,
        row.name,
        total(row).toLocaleString(),
        clock(row.cs / 100),
      ]) {
        const cell = document.createElement("span");
        cell.textContent = text;
        line.append(cell);
      }
      list.append(line);
    });
    locate();
  }
  const log = recorder(),
    form = $("joinBoard"),
    field = $("riderName"),
    check = $("sendBest");
  let profile = identity(),
    run = null,
    rows = [],
    pending = false,
    submitted = false,
    epoch = 0,
    base = "",
    failure = "",
    retryWrite = false;
  const invite = $("invite"), auto = $("autoRank");
  let skipped = false;
  function placeForm() {
    const inline = panel.hidden && run && !submitted && !skipped;
    invite.hidden = !inline;
    if (inline && !invite.contains(form)) {
      $("entrySlot").append(form, auto, status, retry);
    } else if (!inline && invite.contains(form)) {
      list.before(form, auto);
      list.after(status, retry);
    }
  }
  $("skipRank").onclick = () => {
    skipped = true;
    placeForm();
    button.focus();
  };
  function render() {
    placeForm();
    form.hidden = !run || submitted;
    $("autoRank").hidden = !run && !profile.name;
    field.disabled = pending && retryWrite;
    form.querySelector("button").disabled = pending;
    check.disabled = pending;
    const retryFocused = document.activeElement === retry;
    retry.hidden =
      !failure ||
      failure === "昵称已占用" ||
      failure.startsWith("请用") ||
      failure.includes("核验") ||
      failure.includes("过长");
    if (retryFocused && retry.hidden && !panel.hidden) $("rankClose").focus();
    const i = rows.findIndex((r) => r.mine);
    let standing = i < 0 ? "未进入前 100 名" : "个人最佳 · 第 " + (i + 1) + " 名";
    if (submitted) {
      const target = i < 0 ? rows[99] : rows[i - 1];
      if (target) {
        const gap = total(target) - total(rows[i] ?? run);
        standing += ` · 距${i < 0 ? "百强" : "上一名"}${gap > 0 ? `差 ${gap} 分` : "同分，比较用时与先后"}`;
      }
      const current = i >= 0 && rows[i].score === run.score && rows[i].cs === run.cs;
      $("stats").textContent = base + "\n" + (current ? standing.replace("个人最佳 · 第", "全球第") : standing);
    }
    status.textContent =
      failure ||
      (pending
        ? "同步中"
        : submitted
          ? standing
          : rows.length
            ? ""
            : invite.hidden ? "暂无成绩" : "");
  }
  async function load(write = false) {
    if (pending) return;
    const current = epoch;
    const name = nickname(field.value);
    if (write && (!name || !run)) {
      failure = "请用 2–12 位汉字、字母、数字或下划线";
      render();
      return;
    }
    retryWrite = write;
    failure = "";
    pending = true;
    render();
    try {
      if (write && !profile.token) {
        // Persist the credential before the request: a lost response must not orphan a name.
        profile.token = identity().token || createToken();
        remember(profile);
      }
      const next = await request(
        write ? { token: profile.token, name, run } : { token: profile.token },
      );
      if (current !== epoch) return;
      rows = next;
      show(rows);
      if (write) {
        submitted = true;
        const i = rows.findIndex((row) => row.mine);
        profile = {
          token: profile.token,
          name: i < 0 ? name : rows[i].name,
          auto: check.checked,
        };
        if (!remember(profile)) failure = "仅本次有效，浏览器无法保存身份";
        if (i >= 0 && rows[i].score === run.score && rows[i].cs === run.cs) {
          $("stats").textContent = base + " · 全球第 " + (i + 1) + " 名";
        }
      }
    } catch (error) {
      if (current !== epoch) return;
      failure =
        {
          taken: "昵称已占用",
          slow: "请稍后重试",
          long: "本局过长，无法核验",
          invalid: "成绩未通过核验",
        }[error.message] || "暂时无法连接";
      if (error.message === "taken") {
        profile.auto = false;
        remember(profile);
        check.checked = false;
      }
    } finally {
      if (current === epoch) {
        pending = false;
        render();
      }
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    load(true);
  };
  check.checked = profile.auto === true;
  check.onchange = () => {
    if (profile.name) {
      profile.auto = check.checked;
      remember(profile);
    }
  };
  function close() {
    panel.hidden = true;
    skipped = true;
    background.forEach((el) => (el.inert = false));
    button.focus();
  }
  document.addEventListener("keydown", (e) => {
    if (panel.hidden || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    close();
  });
  button.onclick = () => {
    panel.hidden = false;
    background.forEach((el) => (el.inert = true));
    $("rankClose").focus();
    render();
    locate();
    if (!submitted && !failure) load();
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
  retry.onclick = () => load(retryWrite);
  return {
    step: log.step,
    reset() {
      skipped = false;
      invite.hidden = true;
      epoch++;
      log.reset();
      pending = false;
      submitted = false;
      failure = "";
      run = null;
      rows = [];
      show(rows);
    },
    finish(r) {
      epoch++;
      skipped = false;
      pending = false;
      failure = "";
      run = log.finish(r);
      base = $("stats").textContent;
      field.value = profile.name || "";
      const saved = identity();
      if (saved.token === profile.token && saved.name) {
        profile = saved;
        check.checked = profile.auto === true;
        field.value = profile.name;
      }
      if (!run) failure = "本局过长，无法核验";
      else if (profile.auto && profile.name) {
        skipped = true;
        load(true).then(() => {
          if (failure && run && !submitted) {
            skipped = false;
            render();
          }
        });
      } else render();
    },
  };
}

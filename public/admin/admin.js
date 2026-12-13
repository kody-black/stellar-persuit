const $ = (s) => document.querySelector(s);
let data = [],
  code = "";
function el(tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + "%" : "—");
const avg = (a, b) => (b ? (a / b).toFixed(1) : "—");
function show() {
  const d = data[$("select").selectedIndex];
  $("#cards").replaceChildren();
  for (const [name, val] of Object.entries({
    独立访客: d.uv,
    活跃玩家: d.active,
    新增玩家: d.fresh,
    开局: d.runs,
    平均每局: d.runs ? Math.round(d.seconds / d.runs) + " 秒" : "—",
    完赛率: pct(d.finished, d.runs),
    再玩率: pct(d.repeat, d.active),
    次日留存: pct(d.retained, d.cohort),
  })) {
    const card = el("div", name);
    card.append(el("strong", val));
    $("#cards").append(card);
  }
  function rows(id, items) {
    $(id).replaceChildren();
    for (const [key, value] of Object.entries(items)) {
      const line = el("div", key);
      line.className = "row";
      line.append(el("b", value));
      $(id).append(line);
      if (id === "#funnel") {
        const bar = el("meter", "");
        bar.max = d.runs || 1;
        bar.value = value;
        bar.setAttribute("aria-label", key);
        $(id).append(bar);
      }
    }
  }
  rows("#funnel", {
    开始: d.runs,
    "25%": d.q1,
    "50%": d.q2,
    "75%": d.q3,
    完赛: d.finished,
  });
  rows("#more", {
    "页面访问 / 就绪": d.pv + " / " + d.ready,
    "独立公网 IP（估算）": d.ips ?? "—",
    平均加载: d.ready ? avg(d.loading / 1000, d.ready) + " 秒" : "—",
    触屏访问: d.mobile,
    "小红书 / GitHub / B站": [d.xhs, d.github, d.bilibili].join(" / "),
    打开分享的页面: d.shares,
    提交成功的局数: d.ranked,
    "局均碰撞 / 跳跃 / 星尘": [d.hits, d.jumps, d.stars]
      .map((x) => avg(x, d.runs))
      .join(" / "),
  });
  const list = data.slice(0, +$("#range").value).reverse(),
    max = Math.max(1, ...list.map((x) => x.active));
  $("#chart").replaceChildren();
  for (const item of list) {
    const bar = el("button", "");
    bar.title = item.day + " · " + item.active + " 人";
    bar.setAttribute("aria-label", bar.title);
    bar.style.height = Math.max(2, (item.active / max) * 100) + "%";
    if (d === item) bar.className = "current";
    if (list.length <= 7 || d === item) bar.append(el("span", item.active));
    bar.onclick = () => {
      $("select").value = item.day;
      show();
    };
    $("#chart").append(bar);
  }
  $("#dates").replaceChildren(
    el("span", list[0].day),
    el("span", list.at(-1).day),
  );
}
let pending;
async function load() {
  const field = $("input"),
    key = code || field.value.trim(),
    day = $("select").value;
  pending?.abort();
  const ctrl = (pending = new AbortController());
  const timer = setTimeout(() => ctrl.abort(), 15000);
  $("p").textContent = "正在读取…";
  try {
    const res = await fetch(
      "https://stellar-persuit-d2frxw6of236b868-1309831678.ap-shanghai.app.tcloudbase.com/stellar-rank",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metrics: { code: key } }),
        cache: "no-store",
        credentials: "omit",
        signal: ctrl.signal,
      },
    );
    const result = await res.json();
    if (pending !== ctrl) return;
    if (!res.ok || result.days?.length !== 30) {
      $("p").textContent = [400, 403].includes(res.status)
        ? "访问码无效"
        : "统计暂不可用";
      return;
    }
    data = result.days;
    code = key;
    field.value = "";
    $("form").hidden = true;
    $("main").hidden = $("#logout").hidden = false;
    $("select").replaceChildren(...data.map((x) => new Option(x.day, x.day)));
    if (data.some((x) => x.day === day)) $("select").value = day;
    $("p").textContent =
      "北京时间 · " +
      new Date().toLocaleTimeString("zh-CN", { timeZone: "Asia/Shanghai" }) +
      " 更新";
    show();
  } catch {
    if (pending === ctrl) $("p").textContent = "无法读取，请重试";
  } finally {
    clearTimeout(timer);
  }
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  load();
};
$("#logout").onclick = () => location.reload();
$("#refresh").onclick = load;
$("select").onchange = $("#range").onchange = show;

import { forecast } from "./events.js";
import { landingWindow } from "./tricks.js";
import { curvature, bendAt } from "./corners.js";
import { arrivalShot } from "./arrival.js";
import { elevation, grade, center } from "./mountain.js";
import { bestRun, clock, compare, finishTime } from "./pace.js";
import { objectives } from "./badges.js";
import { direction } from "./slalom.js";
import { soundtrack } from "./music.js";
import { jumps } from "./jumps.js";
import { display } from "./display.js";
import { shower } from "./finale.js";
import { hud, trails, chime, results, flourish } from "./feedback.js";
import { controls, touch } from "./controls.js";
import { createSky } from "./sky.js";
const drawSky = createSky();
import * as T from "three";
import { reset, tick, finish, forks, clamp, route } from "./ride.js";
import { cyclist } from "./rider.js";
import { landscape, path, halo } from "./landscape.js";
const $ = (s) => document.querySelector(s);
const renderer = new T.WebGLRenderer({
  canvas: $("#world"),
  antialias: true,
  alpha: true,
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(52, 1, 0.05, 175);
const mist = new T.FogExp2(0x819daf, 0.017);
scene.fog = mist;
const sun = new T.DirectionalLight(0xffd0a0, 3),
  skyLight = new T.HemisphereLight(0xe0f5ff, 0x8596bb, 1.85);
sun.position.set(3, 2, -10);
scene.add(sun, skyLight);
const drawTerrain = landscape(scene),
  { bike, pedal } = cyclist();
scene.add(bike);
const light = new T.PointLight(0xff3215, 1, 2);
bike.add(light);
light.position.set(0, 0.58, 0.63);
halo(bike, 0, 0.83, 0.36, 0.68, 0.46, 0xff3512);
const shadow = new T.Mesh(
  new T.CircleGeometry(1, 32),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, color: 0x020716 }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.scale.set(0.31, 1.25, 1);
scene.add(shadow);
const ctx = $("#weather").getContext("2d");
let quality = 1,
  slowFrames = 0,
  dirty = true;
function resize() {
  dirty = true;
  renderer.setPixelRatio(
    quality * Math.min(devicePixelRatio, touch ? 1.2 : 1.5),
  );
  renderer.setSize(
    document.body.clientWidth,
    document.body.clientHeight,
    false,
  );
  camera.aspect = document.body.clientWidth / document.body.clientHeight;
  camera.fov = camera.aspect < 0.85 ? 66 : 52;
  camera.updateProjectionMatrix();
  ctx.canvas.width = document.body.clientWidth;
  ctx.canvas.height = document.body.clientHeight;
}
resize();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let follow = 0,
  arrival = 0,
  finishSpeed = 0,
  phase = 0,
  tuck = 0;
let r = reset(),
  reference = bestRun(r.mirror),
  time = 0,
  mode = "home";
const input = controls(
  () => r,
  () => mode === "ride",
  () => {
    if (mode === "ride") setMode("pause");
  },
  play,
  retry,
);
function setMode(next) {
  mode = document.body.dataset.mode = next;
  music.change(mode);
  dirty = true;
  input.clear();
  document.body.classList.remove("watching", "revealing");
  if (mode !== "end") {
    renderer.domElement.style.opacity = "";
    $("#sky").style.removeProperty("--lift");
  }
  if (mode === "end") {
    arrival = time;
    document.body.classList.add("revealing");
    results(r, finishTime(r, reference));
    $("#stats").textContent += "\n" + objectives(r);
    chime(music.audio, 659);
  } else $("#stats").textContent = next === "pause" ? objectives(r) : "";
  if (mode === "ride") return;
  const end = mode === "end";
  $("h1").textContent = end ? "如约而至" : "旅途暂停";
  $("#eyebrow").textContent = end ? "GEMINIDS · 12.14" : "PAUSED";
  $("#tag").textContent = end
    ? "双子座流星雨 · 观星峰  1,800 m"
    : touch
      ? "轻触下方按钮继续"
      : "Esc 继续 · R 重新开始";
  $("#start span").textContent = end ? "下一挑战" : "继续骑行";
  $("#retry").textContent = end ? "同线重试" : "重新开始";
}
function freshRide(layout) {
  r = reset(layout);
  reference = bestRun(layout);
  follow = phase = tuck = arrival = 0;
  $("#watch").textContent = "静静观星";
  setMode("ride");
}
function retry() {
  freshRide(r.mirror);
}
$("#retry").onclick = retry;
function play() {
  if (mode === "end") freshRide(-r.mirror);
  else setMode("ride");
}
$("#start").onclick = play;
$("#pause").onclick = () => setMode("pause");
display(touch, input.clear, resize);
$("#watch").onclick = () => {
  const watching = document.body.classList.toggle("watching");
  $("#watch").textContent = watching ? "显示成绩" : "静静观星";
};
const music = soundtrack($("#sound"));
import { settings } from "./settings.js";
const preferences = settings(() => mode, setMode);
$("#stats").textContent = objectives(r);
function simulate(dt) {
  if (mode !== "pause") time += dt;

  if (mode !== "ride") return;
  const { v, stars, boost, hit, spark, courses, flag, vertical } = r;
  const action = input.read();
  tick(r, Object.assign(action, preferences), dt);
  follow += (r.x - follow) * (1 - Math.exp(-10 * dt));
  if (!r.vertical && !action.brake && (r.boost || action.pedal))
    phase += dt * Math.min(r.boost ? 13 : 10.4, r.v * 0.68);
  tuck += ((r.boost ? 1 : 0) - tuck) * (1 - Math.exp(-6 * dt));
  if (r.hit > hit) chime(music.audio, 85);
  else if (r.spark > spark) flourish(music.audio, r.streak);
  else if (r.courses > courses) chime(music.audio, 1568);
  else if (r.flag > flag && r.flagHit) chime(music.audio, 1046);
  else if (!vertical && r.vertical > 0) chime(music.audio, 784);
  else if (r.boost > boost) chime(music.audio, 988);
  else if (r.stars > stars)
    chime(music.audio, [523, 587, 659, 784, 880][(r.combo - 1) % 5]);
  if (r.d === finish) {
    finishSpeed = v;
    setMode("end");
  }
}
function weather(rain, night, shot) {
  const w = document.body.clientWidth,
    h = document.body.clientHeight;
  ctx.clearRect(0, 0, w, h);
  if (rain) {
    ctx.strokeStyle = "rgba(197,233,255," + 0.23 * rain + ")";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 390; i++) {
      const y = (i * 313 + time * (550 + i)) % h,
        x = (i * 927.78 - y * 0.16 + w) % w;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y + 12);
    }
    ctx.stroke();
  }
  if (night > 0.7) shower(ctx, time, shot);
}
const haze = new T.Color(0x829cb2),
  dusk = new T.Color(0xf5ac79),
  valleyFog = new T.Color(0x446896),
  nightFog = new T.Color(0x28365f);
function render() {
  const shot =
    mode === "end"
      ? arrivalShot(time - arrival, finishSpeed, reduced.matches)
      : null;
  if (shot) {
    renderer.domElement.style.opacity = shot.opacity;
    $("#sky").style.setProperty("--lift", shot.sky);
    document.body.classList.toggle("revealing", !shot.results);
  }
  const velocity = shot?.speed ?? r.v;
  const lean = r.lean * (shot ? Math.exp(-(time - arrival) * 4) : 1);
  const home = mode === "home" && camera.aspect > 0.85,
    d = r.d + (shot?.coast ?? 0),
    side = r.choices[route(d)] || 1,
    x = path(d, side) + r.x;
  const night = clamp((d - 760) / 610),
    rain = clamp(1 - d / 470);
  drawSky(night);
  document.body.style.backgroundColor = "#102136";
  mist.color
    .copy(haze)
    .lerp(dusk, (1 - rain) * 0.62)
    .lerp(valleyFog, clamp((d - 790) / 140))
    .lerp(nightFog, night);
  skyLight.intensity = 1.8 - night * 0.83;
  sun.intensity = 3.3 + 1.2 * (1 - rain) - night * 3.6;
  const ground = elevation(d),
    slope = grade(d),
    heading = Math.atan((path(d + 1, side) - path(d - 1, side)) / 2);
  bike.position.set(x, ground + r.height, -d);
  bike.rotation.order = "YXZ";
  bike.rotation.x = Math.atan(slope * Math.cos(heading)) + r.vertical * 0.038;
  shadow.material.opacity = 0.6 / (1 + r.height * 2);
  const turn = curvature(d);
  const bank = clamp(turn * velocity * velocity * 0.022, -0.24, 0.24);
  bike.rotation.z = -bank - 0.122 * lean + 0.017 * Math.sin(phase);
  bike.rotation.y = -heading - 0.15 * lean;
  shadow.position.set(x, ground + 0.017, -d);
  shadow.rotation.x = -Math.PI / 2 + Math.atan(slope);
  shadow.rotation.z = -heading;
  pedal(phase, tuck, lean);
  if (!shot || shot.opacity > 0) drawTerrain(shot ? { ...r, d } : r, time);
  const angle =
    0.035 + Math.atan((elevation(d + 14) - elevation(d - 6)) / 20) * 0.85;
  const speed = reduced.matches ? 0 : clamp((velocity - 25) / 11);
  const kick = reduced.matches
    ? 0
    : Math.sin((r.land * Math.PI) / 0.32) * 0.085;
  const fov = (camera.aspect < 0.85 ? 66 : 52) + speed * 6;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.position.set(
    x +
      (follow - r.x) * 0.65 -
      (home ? 1.33 : 0) -
      (home ? 1.5 : 5.6) * Math.tan(heading),
    elevation(d - 6) +
      (home ? 2.03 : camera.aspect < 0.85 ? 2.35 : 2.06) +
      r.height * 0.36 -
      kick,
    -d + (home ? 6.36 : 6.1),
  );
  camera.rotation.order = "YXZ";
  camera.rotation.y = home
    ? -0.18
    : -Math.atan((center(d + 12) - center(d) + 5.6 * Math.tan(heading)) / 18) -
      lean * 0.038;
  if (shot) {
    camera.position.x += Math.tan(heading) * shot.push;
    camera.position.y += shot.rise;
    camera.position.z -= shot.push;
  }
  camera.rotation.x = angle + (shot?.pitch ?? 0);
  camera.rotation.z = reduced.matches ? 0 : -bank * 0.14;
  if (dirty || mode === "ride" || shot?.opacity > 0) {
    renderer.render(scene, camera);
    dirty = false;
  }
  weather(rain, night, shot);
  if (mode === "ride") {
    hud(r, touch, preferences.auto);
    const ready = landingWindow(r) && (!r.manual || r.vault);
    $("#jump").textContent = ready
      ? "↓ 落地"
      : r.precision
        ? "已锁定"
        : "↑ 跳跃";
    $("#jump").classList.toggle("ready", ready);
    $("#streak").textContent = r.chainTime
      ? r.move +
        " ×" +
        r.streak +
        (r.streak > 1 ? " · +" + 100 * (r.streak - 1) : "")
      : "";

    $("#medal").textContent = r.notice ? r.medal : "";
    trails(ctx, r);
    const count = r.splits.length;
    $("#area").textContent = ["雾松山谷", "暮光风场", "蓝调高地", "观星峰"][
      count
    ];
    const lastSplit = r.splits.at(-1);
    const splitVisible = count && r.elapsed - lastSplit < 3.5;
    $("#timer").textContent = splitVisible
      ? "第 " + count + " 段 · " + clock(lastSplit)
      : clock(r.elapsed);
    $("#delta").textContent = splitVisible
      ? compare(lastSplit, reference?.[count - 1])
      : "";
    $("progress").value = d;
    $("#distance").textContent =
      Math.round(r.v * 3.6) + " km/h · " + Math.ceil(finish - d) + " m";
    const bend = bendAt(d);
    const fork = forks.find((f) => f > d && f - d < 95);
    const ramp = jumps.find(
      (p) =>
        p.at > d &&
        p.at - d < 56 &&
        (!p.lane || r.choices[route(p.at)] === p.lane),
    );
    $("aside").textContent = r.hit
      ? "碰撞减速"
      : r.land && r.perfect
        ? "精准落地 +250 · 提速"
        : ready
          ? touch
            ? "点按落地"
            : "按 J 落地"
          : r.clearFlash
            ? "飞跃障碍 +220"
            : r.close
              ? "擦身而过  +180"
              : r.vertical || r.height
                ? "腾空"
                : r.land
                  ? r.freeLand
                    ? "平稳落地"
                    : r.doubleLand
                      ? "双跳落地 +800 · 加速"
                      : "落地  +300"
                  : r.carveFlash
                    ? "完美压弯 +350 · 提速"
                    : r.carving
                      ? "保持内线"
                      : bend && d < bend.at + 10 && r.v > 12
                        ? bend.side < 0
                          ? "← 左弯 · 靠左保速"
                          : "右弯 · 靠右保速 →"
                        : forecast(r) ||
                          direction(r) ||
                          (ramp
                            ? Math.abs(ramp.x - r.x) < 1.24
                              ? "金色跳台"
                              : ramp.x < r.x
                                ? "← 跳台"
                                : "跳台 →"
                            : fork
                              ? r.x < 0
                                ? "← 山道双跳 · 风门 →"
                                : "← 双跳 · 谷道风门 →"
                              : route(d) >= 0
                                ? side < 0
                                  ? "左线 · 连续跳台"
                                  : "右线 · 交替风门"
                                : r.v === 0
                                  ? touch
                                    ? "松开刹车继续"
                                    : "按住 W 或鼠标前进"
                                  : slope < -0.11
                                    ? "下坡 · 顺势加速"
                                    : "");
  }
}
let last = performance.now();
function frame(now) {
  let dt = clamp((now - last) / 1000, 0, 0.25);
  last = now;
  // Lower fill cost only after sustained slow frames on a touch screen.
  if (touch && mode === "ride" && quality === 1) {
    slowFrames = Math.max(0, slowFrames + (dt > 0.042 ? 1 : -1));
    if (slowFrames >= 32) {
      quality = 0.78;
      resize();
    }
  }
  while (dt > 0) {
    const step = Math.min(dt, 1 / 60);
    simulate(step);
    dt -= step;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

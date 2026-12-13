import { leaderboard } from "./ranking/ui.js";
import { sharing } from "./share.js";
import { retryPass } from "./ridge.js";
import { stops, stage } from "./stages.js";
let entry = null;
import { quiet, metres } from "./route-length.js";
import { wildlife } from "./wildlife.js";
import { lighting } from "./lighting.js";
import { resolution } from "./resolution.js";
const scale = resolution();
import { rideHud } from "./hud.js";
import { rideView, chase } from "./view.js";
import { advance } from "./timing.js";
import { diagnostics } from "./diagnostics.js";
const sample = diagnostics();
import { climate, clearNight } from "./weather.js";
import { nextSeed } from "./journey.js";
import { arrivalShot } from "./arrival.js";
import { bestRun, finishTime } from "./pace.js";
import { objectives } from "./badges.js";

import { soundtrack } from "./music.js";

import { display } from "./display.js";
import { shower, savePhoto } from "./finale.js";
import { chime, results, flourish, sweep } from "./feedback.js";
import { controls, touch } from "./controls.js";
import { createSky } from "./sky.js";
const drawSky = createSky();
import * as T from "three";
import { reset, tick, finish, clamp } from "./ride.js";
import { cyclist } from "./rider.js";
import { landscape, halo } from "./landscape.js";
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
const sceneryEvents = wildlife(scene);
const light = new T.PointLight(0xff3215, 1, 2);
bike.add(light);
light.position.set(0, 0.58, 0.63);
halo(bike, 0, 0.83, 0.36, 0.68, 0.46, 0xff3512);
const contact = document.createElement("canvas");
contact.width = 128;
contact.height = 256;
const brush = contact.getContext("2d");
for (const [y, w, h] of [
  [128, 62, 126],
  [76, 20, 47],
  [180, 20, 47],
]) {
  brush.save();
  brush.translate(64, y);
  brush.scale(w, h);
  const falloff = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
  falloff.addColorStop(0, "#030818");
  falloff.addColorStop(1, "#03081800");
  brush.fillStyle = falloff;
  brush.fillRect(-1, -1, 2, 2);
  brush.restore();
}
const shadow = new T.Mesh(
  new T.PlaneGeometry(1.42, 2.7),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(contact),
    transparent: true,
    depthWrite: false,
  }),
);
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);
const ctx = $("#weather").getContext("2d");
let quality = 1,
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
const positionView = rideView({ bike, shadow, pedal, camera, reduced });
let pace = 0,
  follow = 0,
  arrival = 0,
  finishSpeed = 0,
  phase = 0,
  tuck = 0;
let r = reset(1, nextSeed()),
  reference = bestRun(r.mirror, r.seed),
  time = 0,
  mode = "home";
const ranks = leaderboard();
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
  music.change(mode === "failed" ? "pause" : mode);
  dirty = true;
  input.clear();
  document.body.classList.remove("revealing");
  if (mode !== "end") {
    renderer.domElement.style.opacity = "";
    $("#sky").style.removeProperty("--lift");
  }
  if (mode === "end") {
    arrival = time;
    document.body.classList.add("revealing");
    results(r, finishTime(r, reference));
    ranks?.finish(r);

    chime(music.audio, 659);
  } else $("#stats").textContent = next === "pause" ? objectives(r) : "";
  if (mode === "ride") return;
  if (mode === "failed") {
    $("h1").textContent = "未能登顶";
    $("#eyebrow").textContent = "GEMINIDS · " + Math.floor(metres(r.d)) + " m";
    $("#tag").textContent = "跟随星尘绕行，或起跳越障。";
    $("#stats").textContent =
      stage(entry.d) + " · " + Math.floor(entry.d) + " m · 用时累计";
    $("#start span").textContent = "从检查点重试";
    return;
  }
  const end = mode === "end";
  $("h1").textContent = end ? "如约而至" : "旅途暂停";
  $("#eyebrow").textContent = end ? "GEMINIDS · 12.14" : "PAUSED";
  $("#tag").textContent = end ? "" : touch ? "" : "Esc 继续 · R 重新开始";
  $("#start span").textContent = end ? "再骑一次" : "继续骑行";
}
function freshRide(layout) {
  entry = null;
  ranks?.reset();
  const seed = layout === r.mirror ? r.seed : nextSeed(r.seed);
  r = reset(layout, seed);
  reference = bestRun(layout, r.seed);
  pace = follow = phase = tuck = arrival = 0;

  setMode("ride");
}
function retry() {
  freshRide(r.mirror);
}
$("#retry").onclick = retry;
function play() {
  if ($("#start").disabled) return;
  if (mode === "failed") {
    r = retryPass(entry, r);
    follow = r.x;
    pace = phase = tuck = 0;
    setMode("ride");
    return;
  }
  if (mode === "end") {
    freshRide(-r.mirror);
  } else setMode("ride");
}
$("#start").onclick = play;
$("#pause").onclick = () => setMode("pause");
display(touch, input.clear, resize);
const music = soundtrack($("#sound"));
import { settings } from "./settings.js";
sharing(
  () => mode,
  setMode,
  (button, scored) => {
    savePhoto(
      button,
      time,
      scored && mode === "end",
      mode === "end"
        ? null
        : () => {
            renderer.render(scene, camera);
            return ctx.canvas;
          },
    );
  },
);
const preferences = settings(() => mode, setMode);

function simulate(dt) {
  if (mode !== "pause" && mode !== "failed") time += dt;

  if (mode !== "ride") return;
  const { v, stars, boost, hit, spark, courses, flag, vertical } = r;
  const action = input.read();
  Object.assign(action, preferences);
  ranks?.step(action, dt);
  tick(r, action, dt);
  if (stops.some((at) => r.d >= at && (!entry || entry.d < at)))
    entry = structuredClone(r);
  if (r.failed) {
    setMode("failed");
    return;
  }
  follow += (r.x - follow) * (1 - Math.exp(-10 * dt));
  pace = chase(pace, r, dt);
  if (!r.vertical && !action.brake && (r.meteor || r.boost || action.pedal))
    phase += dt * Math.min(r.meteor || r.boost ? 13 : 10.4, r.v * 0.68);
  tuck += ((r.meteor || r.boost ? 1 : 0) - tuck) * (1 - Math.exp(-6 * dt));
  if (r.hit > hit) chime(music.audio, 85);
  else if (r.spark > spark) {
    if (r.move === "擦身") sweep(music.audio, true);
    flourish(music.audio, r.streak);
  } else if (r.courses > courses) chime(music.audio, 1568);
  else if (r.flag > flag && r.flagHit) chime(music.audio, 1046);
  else if (!vertical && r.vertical > 0) chime(music.audio, 784);
  else if (r.boost > boost && r.d < quiet) sweep(music.audio);
  else if (r.stars > stars)
    chime(
      music.audio,
      [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][
        Math.min(8, r.combo - 1)
      ],
    );
  if (r.d === finish) {
    finishSpeed = v;
    setMode("end");
  }
}
function weather(rain, night, shot, drift) {
  const w = document.body.clientWidth,
    h = document.body.clientHeight;
  ctx.clearRect(0, 0, w, h);
  if (rain) {
    ctx.strokeStyle = "rgba(197,233,255," + 0.23 * rain + ")";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 390; i++) {
      const y = (i * 313 + time * (550 + i)) % h,
        x = (i * 927.78 - y * drift + w) % w;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 12 * drift, y + 12);
    }
    ctx.stroke();
  }
  if (clearNight(night, rain)) shower(ctx, time, shot);
}
renderer.toneMapping = T.AgXToneMapping;
const illuminate = lighting({ mist, sun, skyLight, renderer });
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
  const d = r.d + (shot?.coast ?? 0);
  const night = clamp((d - 760) / 610),
    { rain, density, drift } = climate(r.course, d);
  illuminate(r, d, night, rain, density);
  sceneryEvents(r, reduced.matches);
  drawSky(night, d, rain, reduced.matches);
  document.body.style.backgroundColor = "#102136";
  positionView({
    r,
    shot,
    time,
    arrival,
    mode,
    phase,
    tuck,
    follow,
    pace,
  });
  if (!shot || shot.opacity > 0)
    drawTerrain(
      shot ? { ...r, d } : r,
      time,
      rain,
      bike,
      night,
      music.beat(r.elapsed),
      reduced.matches,
    );
  if (dirty || mode === "ride" || shot?.opacity > 0) {
    renderer.render(scene, camera);
    dirty = false;
  }
  weather(rain, night, shot, drift);
  if (mode === "ride") {
    music.ride(r, rain);
    rideHud(r, touch, preferences.auto, ctx, reference);
  }
}
window.boot.done("course");
let last = performance.now();
let firstFrame = true;
function frame(now) {
  let dt = clamp((now - last) / 1000, 0, 0.25);
  last = now;
  if (touch && mode === "ride") {
    const next = scale(dt);
    if (next !== quality) {
      quality = next;
      resize();
    }
  }
  advance(dt, simulate);
  render();
  if (firstFrame) {
    firstFrame = false;
    requestAnimationFrame(() => window.boot.done("firstFrame"));
  }
  sample?.(r, renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

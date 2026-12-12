import { hud, trails, chime, results } from "./feedback.js";
import { controls, touch } from "./controls.js";
import { createSky } from "./sky.js";
const drawSky = createSky();
import * as T from "three";
import { reset, tick, finish, forks, clamp, route } from "./ride.js";
import { cyclist } from "./rider.js";
import { landscape, path, center, halo } from "./landscape.js";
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
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.85 ? 66 : 52;
  camera.updateProjectionMatrix();
  ctx.canvas.width = innerWidth;
  ctx.canvas.height = innerHeight;
}
resize();
addEventListener("resize", resize);
let r = reset(),
  time = 0,
  mode = "home";
const input = controls(
  () => r,
  () => mode === "ride",
  () => {
    if (mode === "ride") setMode("pause");
  },
  play,
);
function setMode(next) {
  mode = document.body.dataset.mode = next;
  dirty = true;
  input.clear();
  if (mode === "end") results(r);
  else $("#stats").textContent = "";
  if (mode === "ride") return;
  const end = mode === "end";
  $("h1").textContent = end ? "如约而至" : "旅途暂停";
  $("#eyebrow").textContent = end ? "GEMINIDS · 12.14" : "PAUSED";
  $("#tag").textContent = end
    ? "双子座流星雨 · 观星峰  1,800 m"
    : touch
      ? "轻触下方按钮继续"
      : "按 Esc 或点击下方按钮继续";
  $("#start span").textContent = end ? "再次骑行" : "继续骑行";
}
function play() {
  if (mode === "end") {
    r = reset();
  }
  setMode("ride");
}
$("#start").onclick = play;
$("#pause").onclick = () => setMode("pause");
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
let audio;
$("#sound").onclick = async () => {
  if (!audio) {
    audio = new AudioContext();
    const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 0.12 - 0.06;
    const wind = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    filter.frequency.value = 650;
    wind.buffer = noise;
    wind.loop = true;
    wind.connect(filter).connect(audio.destination);
    wind.start();
    for (const freq of [146.83, 220, 293.66, 369.99]) {
      const o = audio.createOscillator(),
        gain = audio.createGain();
      o.frequency.value = freq;
      gain.gain.value = 0.015;
      o.connect(gain).connect(audio.destination);
      o.start();
    }
  } else if (audio.state === "running") await audio.suspend();
  else await audio.resume();
  $("#sound").setAttribute("aria-pressed", audio.state === "running");
};
if (!document.fullscreenEnabled) $("#full").hidden = true;
function simulate(dt) {
  if (mode !== "pause") time += dt;

  if (mode !== "ride") return;
  const { stars, boost, hit } = r;
  tick(r, input.read(), dt);
  if (r.hit > hit) chime(audio, 85);
  else if (r.boost > boost) chime(audio, 988);
  else if (r.stars > stars)
    chime(audio, [523, 587, 659, 784, 880][(r.combo - 1) % 5]);
  if (r.d === finish) setMode("end");
}
function weather(rain, night) {
  const w = innerWidth,
    h = innerHeight;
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
  if (night > 0.7) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < (mode === "end" ? 20 : 3); i++) {
      const a = (time * 0.35 + i * 0.618) % 1;
      if (a > 0.32) continue;
      const x = w * (0.55 + Math.sin(i * 1.81) * (0.14 + a * 1.27)),
        y = h * (0.04 + ((i * 0.357) % 1) * 0.19 + a * 0.88);
      const tailX = (x - w * 0.55) * 0.34,
        tailY = (y - h * 0.035) * 0.37;
      const color = ctx.createLinearGradient(x, y, x - tailX, y - tailY);
      color.addColorStop(0, "#fff");
      color.addColorStop(0.22, "#92daff");
      color.addColorStop(1, "transparent");
      ctx.globalAlpha = Math.sin((Math.PI * a) / 0.32);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7;
      ctx.shadowBlur = 7;
      ctx.shadowColor = "#76e8ff";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - tailX, y - tailY);
      ctx.stroke();
    }
    ctx.restore();
  }
}
const haze = new T.Color(0x829cb2),
  dusk = new T.Color(0xf5ac79),
  nightFog = new T.Color(0x28365f);
function render() {
  const home = mode === "home" && camera.aspect > 0.85,
    d = r.d,
    side = r.choices[route(d)] || 1,
    x = path(d, side) + r.x;
  const night = clamp((d - 760) / 610),
    rain = clamp(1 - d / 470);
  drawSky(night);
  document.body.style.backgroundColor = "#102136";
  mist.color
    .copy(haze)
    .lerp(dusk, (1 - rain) * 0.62)
    .lerp(nightFog, night);
  skyLight.intensity = 1.8 - night * 0.83;
  sun.intensity = 3.3 + 1.2 * (1 - rain) - night * 3.6;
  bike.position.set(x, 0, -d);
  bike.rotation.z = -0.122 * r.lean + 0.017 * Math.sin(d * 1.6);
  bike.rotation.y = -(path(d + 1, side) - path(d, side)) - 0.15 * r.lean;
  shadow.position.set(x, 0.012, -d);
  pedal(d * 0.8);
  drawTerrain(r, time);
  const angle = 0.035;
  camera.position.set(
    x - (home ? 1.33 : 0) - 1.66 * (center(d + 2) - center(d)),
    home ? 2.03 : camera.aspect < 0.85 ? 2.35 : 2.06,
    -d + (home ? 6.36 : 6.1),
  );
  camera.rotation.order = "YXZ";
  camera.rotation.y = home
    ? -0.076
    : -Math.atan((center(d + 16) - center(d)) / 22) - r.lean * 0.038;
  camera.rotation.x = angle;
  if (dirty || mode === "ride") {
    renderer.render(scene, camera);
    dirty = false;
  }
  weather(rain, night);
  if (mode === "ride") {
    hud(r, touch);
    trails(ctx, r);
    $("#area").textContent =
      d < 460
        ? "雾松山谷"
        : d < 980
          ? "暮光风场"
          : d < 1500
            ? "蓝调高地"
            : "观星峰";
    $("progress").value = d;
    $("#distance").textContent =
      Math.round(r.v * 3.6) + " km/h · " + Math.ceil(finish - d) + " m";
    const fork = forks.find((f) => f > d && f - d < 95);
    $("aside").textContent = r.hit
      ? "碰撞减速"
      : fork
        ? r.x < 0
          ? "← 山侧 · 星尘连击"
          : "← 星尘  |  风门 →"
        : route(d) >= 0
          ? side < 0
            ? "左线 · 山侧"
            : "右线 · 谷侧"
          : r.v === 0
            ? touch
              ? "松开刹车继续"
              : "按住 W 或鼠标前进"
            : "";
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

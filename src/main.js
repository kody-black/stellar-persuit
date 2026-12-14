import { visibility } from "./rendering/visibility.js";
import { createFrame } from "./core/loop.js";
import { createScene } from "./rendering/scene.js";
import { showMode } from "./ui/mode.js";
import { bestRun } from "./gameplay/pace.js";
import { leaderboard } from "./services/ui.js";
import { sharing } from "./ui/share.js";
import { quiet } from "./world/route-length.js";
import { resolution, pixelRatio } from "./rendering/resolution.js";
import { rideHud } from "./ui/hud.js";
import { rideView, chase } from "./rendering/camera/view.js";
import { diagnostics } from "./core/diagnostics.js";
import { climate, clearNight } from "./world/weather.js";
import { nextSeed } from "./world/journey.js";
import { arrivalShot } from "./rendering/camera/arrival.js";
import { soundtrack } from "./audio/music.js";
import { display } from "./ui/display.js";
import { shower, savePhoto } from "./rendering/effects/finale.js";
import { chime, flourish, sweep } from "./ui/feedback.js";
import { controls, touch } from "./input/controls.js";
import { createSky } from "./rendering/effects/sky.js";
import { reset, tick, finish, clamp } from "./gameplay/ride.js";
import { settings } from "./ui/settings.js";
const scale = resolution();
const sample = diagnostics();

const drawSky = createSky();
const $ = (s) => document.querySelector(s);
const {
  renderer,
  scene,
  camera,
  drawTerrain,
  bike,
  pedal,
  tail,
  sceneryEvents,
  shadow,
  illuminate,
} = createScene($("#world"));
const ctx = $("#weather").getContext("2d");
let quality = scale(0),
  viewQuality = quality,
  dirty = true;
function resize() {
  dirty = true;
  renderer.setPixelRatio(
    pixelRatio(
      quality,
      devicePixelRatio,
      document.body.clientWidth,
      document.body.clientHeight,
      touch,
    ),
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
  goHome,
);
function setMode(next) {
  mode = document.body.dataset.mode = next;
  window.usageStats?.mode(mode, r);
  music.change(mode);
  dirty = true;
  input.clear();
  showMode(mode, r, reference, renderer, touch);
  if (mode === "end") {
    arrival = time;
    ranks?.finish(r);
    chime(music.audio, 659);
  }
}
function freshRide(layout) {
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
function goHome() {
  ranks?.reset();
  r = reset(r.mirror, r.seed);
  reference = bestRun(r.mirror, r.seed);
  pace = follow = phase = tuck = arrival = 0;
  setMode("home");
}
$("#home").onclick = goHome;
function play() {
  if ($("#start").disabled) return;
  if (mode === "end") {
    freshRide(-r.mirror);
  } else setMode("ride");
}
$("#start").onclick = play;
$("#pause").onclick = () => setMode("pause");
display(touch, input.clear, resize);
const music = soundtrack($("#sound"));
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
  if (mode !== "pause") time += dt;

  if (mode !== "ride") return;
  const { v, stars, boost, hit, spark, courses, flag, vertical } = r;
  const action = input.read();
  Object.assign(action, preferences);
  ranks?.step(action, dt);
  tick(r, action, dt);
  window.usageStats?.step(r, finish, r.hit > hit);
  tail.sample(r, reduced.matches);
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
  const { fog, distance } = visibility(density, rain, viewQuality);
  illuminate(r, d, night, rain, fog);
  sceneryEvents(r, reduced.matches);
  drawSky(night, d, rain, reduced.matches);
  document.body.style.backgroundColor = "#102136";
  tail.draw(r, reduced.matches);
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
      distance,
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
const runFrame = createFrame({
  simulate,
  render,
  ready: () => window.boot.done("firstFrame"),
  adapt(dt) {
    if (mode === "ride") {
      const next = scale(dt);
      viewQuality += (next - viewQuality) * (1 - Math.exp(-dt * 2));
      if (next !== quality) {
        quality = next;
        resize();
      }
    }
  },
});
function frame(now) {
  runFrame(now);
  sample?.(r, renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

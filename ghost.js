import { path, route, clamp } from "./course.js";
import { grade, elevation } from "./mountain.js";
import { cyclist } from "./rider.js";
import { posture } from "./pose.js";
import * as T from "three";
const period = 0.125,
  limit = 2400;
const key = (r) => "stellar-ghost-v15-" + r.seed + "-" + r.mirror;
export function trace(r, best) {
  let old = null;
  try {
    const g = JSON.parse(localStorage.getItem(key(r)));
    if (
      g &&
      best &&
      g.time === best.at(-1) &&
      Array.isArray(g.samples) &&
      g.samples.length <= limit &&
      g.samples.every(
        (s) => Array.isArray(s) && s.length === 3 && s.every(Number.isFinite),
      ) &&
      g.choices?.length === 2 &&
      g.choices.every((x) => Math.abs(x) === 1)
    )
      old = g;
  } catch {}
  const samples = [[0, 0, 0]];
  return {
    record() {
      if (samples.length < limit && r.elapsed >= samples.length * period)
        samples.push([r.d, r.x, r.height].map((n) => Math.round(n * 100)));
    },
    save() {
      if (
        r.d !== 1800 ||
        r.elapsed >= period * limit ||
        (best && best.at(-1) <= r.elapsed)
      )
        return;
      try {
        localStorage.setItem(
          key(r),
          JSON.stringify({ time: r.elapsed, samples, choices: r.choices }),
        );
      } catch {}
    },
    at(t) {
      if (!old) return;
      const i = Math.floor(t / period),
        a = old.samples[i],
        b = old.samples[i + 1];
      if (!a || !b) return;
      const [d, x, h] = a.map(
        (n, k) => (n + (b[k] - n) * (t / period - i)) / 100,
      );
      const lane = old.choices[route(d)] || 0;
      return {
        d,
        x: path(d, lane) + x,
        h,
        lane,
        v: (b[0] - a[0]) / 100 / period,
      };
    },
  };
}
export function rival(scene) {
  let model;
  const mat = new T.MeshBasicMaterial({
    color: 0x54e8ff,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
  });
  return (r, p) => {
    if (model) model.bike.visible = false;
    if (!p || p.d >= 1710 || r.d >= 1710) return;
    const gap = p.d - r.d;
    const alpha =
      clamp((gap - 1) / 4) * clamp((58 - gap) / 18) * clamp((1710 - p.d) / 30);
    if (!alpha) return;
    if (!model) {
      model = cyclist();
      model.bike.name = "personal-best";
      model.bike.traverse((o) => {
        if (o.isMesh || o.isLine) o.material = mat;
      });
      scene.add(model.bike);
    }
    const { bike, pedal } = model;
    bike.visible = true;
    bike.position.set(p.x, elevation(p.d) + p.h, -p.d);
    bike.rotation.set(
      Math.atan(grade(p.d)),
      -Math.atan((path(p.d + 1, p.lane) - path(p.d - 1, p.lane)) / 2),
      0,
      "YXZ",
    );
    const phase = p.d * 0.38;
    pedal(phase, posture(phase, grade(p.d), p.v, p.h, 0, 0, 0), 0, p.d, p.v);
    mat.opacity = 0.34 * alpha;
  };
}

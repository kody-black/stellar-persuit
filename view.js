import { quiet } from "./route-length.js";
import { posture } from "./pose.js";
import { meteorTail } from "./tail.js";
import { path } from "./course.js";
import { curvature } from "./corners.js";
import { elevation, grade } from "./mountain.js";
import { clamp, route, forks } from "./course.js";
export function rideView({ bike, shadow, pedal, camera, reduced }) {
  const tail = meteorTail(bike);
  return function positionView({
    r,
    shot,
    time,
    arrival,
    mode,
    phase,
    tuck,
    follow,
    pace,
  }) {
    tail(
      reduced.matches ? 0 : r.meteor ? 1 : r.boost > 0 ? 0.58 : 0,
      time,
      clamp((quiet - r.d) / 45),
    );
    const velocity = shot?.speed ?? r.v;
    const lean = r.lean * (shot ? Math.exp(-(time - arrival) * 4) : 1);
    const home = mode === "home" && camera.aspect > 0.85,
      d = r.d + (shot?.coast ?? 0),
      junction = route(d),
      side = r.choices[junction] || 0,
      lookSide = side ? side * clamp((d - forks[junction]) / 12) : 0,
      x = path(d, side) + r.x;
    const ground = elevation(d),
      slope = grade(d),
      heading = Math.atan((path(d + 1, side) - path(d - 1, side)) / 2);
    bike.position.set(x, ground + r.height, -d);
    bike.rotation.order = "YXZ";
    bike.rotation.x = Math.atan(slope * Math.cos(heading)) + r.vertical * 0.038;
    shadow.material.opacity = 0.6 / (1 + r.height * 2);
    const turn = curvature(d, (u) => path(u, lookSide));
    const bank = 0.28 * Math.tanh(turn * velocity * velocity * 0.09);
    bike.rotation.z =
      -bank -
      (0.115 + 0.065 * clamp(velocity / 36)) * lean +
      0.017 * Math.sin(phase);
    bike.rotation.y = -heading - 0.15 * lean;
    shadow.position.set(x, ground + 0.017, -d);
    shadow.rotation.x = -Math.PI / 2 + Math.atan(slope);
    shadow.rotation.z = -heading;
    const compression = landingResponse(r.land);
    const pose = posture(
      phase,
      slope,
      velocity,
      clamp(r.height),
      compression,
      tuck,
      shot?.sky ?? 0,
    );
    pedal(phase, pose, lean, d, velocity);
    const angle =
      0.035 + Math.atan((elevation(d + 14) - elevation(d - 6)) / 20) * 0.85;
    const speed = reduced.matches
      ? 0
      : pace * (shot ? Math.exp(-2 * (time - arrival)) : 1);
    const pull = 0.65 * speed;
    const kick = reduced.matches
      ? 0
      : compression * (r.perfect ? 0.065 : 0.125);
    const fov = (camera.aspect < 0.85 ? 66 : 52) + speed * (6 + 3 * speed);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(
      x +
        (follow - r.x) * 0.65 -
        (home ? 1.33 : 0) -
        (home ? 1.5 : 5.6 + pull) * Math.tan(heading),
      elevation(d - 6 - pull) +
        (home ? 2.03 : camera.aspect < 0.85 ? 2.35 : 2.06) +
        r.height * 0.29 -
        kick,
      -d + (home ? 6.36 : 6.1 + pull),
    );
    camera.rotation.order = "YXZ";
    camera.rotation.y = home
      ? -0.18
      : -Math.atan(
          (path(d + 12, lookSide) -
            path(d, lookSide) +
            (5.6 + pull) * Math.tan(heading)) /
            18,
        ) -
        lean * 0.038;
    if (shot) {
      camera.position.x += Math.tan(heading) * shot.push;
      camera.position.y += shot.rise;
      camera.position.z -= shot.push;
    }
    camera.rotation.x = angle + (shot?.pitch ?? 0);
    camera.rotation.z = reduced.matches ? 0 : -bank * 0.14;
  };
}
// Exponential response keeps the same time constant at all render rates.
export function chase(previous, r, dt) {
  const target =
    0.75 * clamp((r.v - 19) / 17) + 0.25 * (r.meteor || r.boost ? 1 : 0);
  return (
    previous +
    (target - previous) * -Math.expm1(-dt * (target > previous ? 7 : 3.5))
  );
}
export function landingResponse(remaining) {
  if (remaining <= 0) return 0;
  const t = clamp(1 - remaining / 0.32);
  return Math.sin(2 * Math.PI * t) * (1 - t) ** 2 * 1.6;
}

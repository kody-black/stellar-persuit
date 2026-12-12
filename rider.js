import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function cyclist() {
  const bike = new T.Group(),
    black = 0x101821,
    red = 0xe94718,
    orange = 0xff6023,
    gray = 0x394457;
  const ball = new T.SphereGeometry(1, 24, 16),
    tube = new T.CylinderGeometry(1, 1, 1, 10),
    materials = new Map();
  function part(geometry, color, x, y, z) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.65 }),
      );
    const obj = new T.Mesh(geometry, materials.get(color));
    obj.position.set(x, y, z);
    bike.add(obj);
    return obj;
  }
  function oval(c, x, y, z, a, b, d) {
    const m = part(ball, c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  }
  function box(c, x, y, z, w, h, d, r = 0.02) {
    return part(new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z);
  }
  const up = new T.Vector3(0, 1, 0);
  function connect(m, a, b, r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    m.position.set(...a).addScaledVector(v, 0.5);
    m.scale.set(r, v.length(), r);
    m.quaternion.setFromUnitVectors(up, v.normalize());
    return m;
  }
  function rod(c, a, b, r) {
    return connect(part(tube, c, 0, 0, 0), a, b, r);
  }
  for (const z of [-0.56, 0.56]) {
    for (const [radius, w, c] of [
      [0.336, 0.032, black],
      [0.297, 0.012, 0x96a2a4],
      [0.316, 0.004, 0xf4c891],
    ])
      part(new T.TorusGeometry(radius, w, 10, 64), c, 0, 0.37, z).rotation.y =
        Math.PI / 2;
    rod(gray, [-0.09, 0.37, z], [0.09, 0.37, z], 0.035);
    const points = [];
    for (let i = 0; i < 26; i++) {
      points.push(
        i % 2 ? 0.04 : -0.04,
        0.37,
        z,
        0,
        0.37 + 0.29 * Math.sin(i * 0.242),
        z + 0.29 * Math.cos(i * 0.242),
      );
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    bike.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: gray })));
  }
  const crank = [0, 0.32, 0.05],
    seat = [0, 0.93, 0.19],
    head = [0, 0.86, -0.4];
  for (const [a, b] of [
    [crank, seat],
    [seat, head],
    [head, crank],
    [head, [0, 1, -0.47]],
  ])
    rod(0x87aab0, a, b, 0.028);
  rod(black, [-0.35, 1, -0.47], [0.35, 1, -0.47], 0.025);
  oval(black, 0, 0.934, 0.18, 0.13, 0.05, 0.19);
  const legs = [];
  for (let s of [-1, 1]) {
    const axle = [s * 0.065, 0.37, 0.56];
    rod(gray, axle, seat, 0.014);
    rod(gray, axle, crank, 0.014);
    rod(black, [s * 0.065, 0.37, -0.56], head, 0.021);
    const arm = [s * 0.224, 1.39, -0.12],
      elbow = [s * 0.345, 1.145, -0.18],
      hand = [s * 0.31, 1, -0.46];
    rod(red, arm, elbow, 0.085);
    oval(red, ...elbow, 0.085, 0.09, 0.09);
    rod(orange, elbow, hand, 0.067);
    oval(black, ...hand, 0.063, 0.063, 0.081);
    rod(0xffcf8d, [s * 0.306, 1.23, -0.16], [s * 0.32, 1.2, -0.166], 0.088);
    const thigh = part(tube, black, 0, 0, 0),
      shin = part(tube, gray, 0, 0, 0),
      knee = oval(black, 0, 0, 0, 0.077, 0.085, 0.08),
      shoe = box(black, 0, 0, 0, 0.129, 0.11, 0.261),
      sole = box(0xc3bbab, 0, 0, 0, 0.13, 0.033, 0.26),
      pedal = part(tube, gray, 0, 0, 0);
    legs.push((t) => {
      let y = 0.38 + s * 0.17 * Math.cos(t),
        z = 0.05 + s * 0.17 * Math.sin(t),
        k = [s * 0.155, 0.67 + (y - 0.38) * 0.78, z * 0.45 - 0.22],
        foot = [s * 0.15, y, z];
      connect(thigh, [s * 0.117, 0.97, 0.125], k, 0.098);
      connect(shin, k, foot, 0.068);
      knee.position.set(...k);
      shoe.position.set(...foot);
      sole.position.set(s * 0.15, y - 0.06, z);
      connect(pedal, crank, [s * 0.15, y - 0.07, z], 0.015);
    });
  }
  oval(black, 0, 1, 0.157, 0.216, 0.148, 0.18);
  box(red, 0, 1.252, 0.027, 0.49, 0.54, 0.35, 0.116).rotation.x = -0.52;
  oval(orange, 0, 1.445, -0.082, 0.26, 0.126, 0.198);
  oval(black, 0, 1.604, -0.21, 0.137, 0.174, 0.139);
  oval(0xff6a21, 0, 1.71, -0.22, 0.169, 0.115, 0.22);
  oval(black, 0, 1.665, -0.212, 0.17, 0.049, 0.218);
  for (let x of [-0.09, -0.04, 0.04, 0.09])
    oval(black, x, 1.767, -0.219, 0.014, 0.05, 0.153);
  const bag = (c, y, z, w, h, d, r) =>
    (box(c, 0, y, z, w, h, d, r).rotation.x = -0.39);
  bag(black, 1.309, 0.238, 0.348, 0.449, 0.188, 0.07);
  bag(0x374457, 1.299, 0.271, 0.31, 0.406, 0.18, 0.064);
  bag(0x202c39, 1.223, 0.372, 0.29, 0.188, 0.092, 0.035);
  bag(0xe9dfc6, 1.238, 0.421, 0.155, 0.026, 0.008, 0.004);
  bag(0xd48744, 1.398, 0.336, 0.066, 0.063, 0.012, 0.006);
  const lamp = box(0xff1515, 0, 0.831, 0.274, 0.105, 0.047, 0.054);
  lamp.material.emissive.set(0xff3322);
  return { bike, pedal: (t) => legs.forEach((fn) => fn(t)) };
}

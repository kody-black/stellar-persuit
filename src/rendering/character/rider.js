import { bake } from "../batch.js";
import { legPose } from "./pose.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function cyclist() {
  const bike = new T.Group(),
    black = 0x101821,
    coral = 0xff4649,
    ivory = 0xfff6da,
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
  const wheels = [];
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
    g.translate(0, -0.37, -z);
    const spokes = new T.LineSegments(
      g,
      new T.LineBasicMaterial({ color: gray, transparent: true }),
    );
    spokes.position.set(0, 0.37, z);
    bike.add(spokes);
    wheels.push(spokes);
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
    rod(0x35baca, a, b, 0.028);
  rod(black, [-0.226, 1, -0.47], [0.226, 1, -0.47], 0.025);
  oval(black, 0, 0.934, 0.18, 0.13, 0.05, 0.19);
  // Drivetrain, disc rotors and enamel bands.
  for (const [z, y, r, x] of [
    [0.05, 0.32, 0.104, 0.077],
    [0.56, 0.37, 0.053, 0.077],
    [0.56, 0.37, 0.088, -0.053],
    [-0.56, 0.37, 0.088, -0.053],
  ]) {
    part(new T.TorusGeometry(r, 0.012, 6, 32), 0x93adb8, x, y, z).rotation.y =
      Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      rod(
        gray,
        [x, y, z],
        [x, y + Math.sin(a) * r, z + Math.cos(a) * r],
        0.006,
      );
    }
  }
  for (const s of [-1, 1]) {
    rod(
      0x839ab0,
      [0.077, 0.32 + s * 0.104, 0.05],
      [0.077, 0.37 + s * 0.053, 0.56],
      0.006,
    );
    rod(0x24d7cf, [s * 0.066, 0.48, 0.496], [s * 0.058, 0.57, 0.438], 0.018);
  }
  rod(black, [0, 0.455, -0.057], [0, 0.626, -0.069], 0.043);
  rod(ivory, [0, 0.512, -0.061], [0, 0.563, -0.064], 0.045);
  rod(coral, [0, 0.626, -0.069], [0, 0.647, -0.07], 0.024);
  const rigid = bike.children.filter((o) => o.isMesh);
  const legs = [],
    arms = [];
  const taper = new T.CylinderGeometry(1, 0.68, 1, 16);
  const segment = (c) => part(taper, c, 0, 0, 0);
  for (const s of [-1, 1]) {
    const first = bike.children.length;
    const axle = [s * 0.065, 0.37, 0.56];
    rod(gray, axle, seat, 0.014);
    rod(gray, axle, crank, 0.014);
    rod(black, [s * 0.065, 0.37, -0.56], head, 0.021);
    const grip = [s * 0.217, 1, -0.545];
    rod(black, [s * 0.217, 1, -0.47], grip, 0.022);
    rod(black, grip, [s * 0.217, 0.875, -0.49], 0.021);
    oval(black, ...grip, 0.048, 0.047, 0.071);
    rigid.push(...bike.children.slice(first));
    const arm = segment(coral),
      forearm = segment(0x172238),
      cuff = part(tube, ivory, 0, 0, 0);
    const elbow = oval(black, 0, 0, 0, 0.055, 0.061, 0.059);
    arms.push((sway, tuck) => {
      const shoulder = new T.Vector3(s * 0.174, 0.388, -0.372)
        .applyQuaternion(torso.quaternion)
        .add(torso.position)
        .toArray();
      const joint = [s * 0.268 + sway * 0.45, 1.14 - tuck * 0.05, -0.258];
      elbow.position.set(...joint);
      connect(arm, joint, shoulder, 0.078);
      connect(forearm, grip, joint, 0.058);
      connect(
        cuff,
        joint.map((v, i) => v + (shoulder[i] - v) * 0.13),
        joint.map((v, i) => v + (shoulder[i] - v) * 0.24),
        0.062,
      );
    });
    const thigh = segment(0x151d31),
      shin = segment(0x273048),
      sock = segment(ivory);
    const kneeCap = oval(black, 0, 0, 0, 0.061, 0.066, 0.066);
    const shoe = oval(ivory, 0, 0, 0, 0.057, 0.052, 0.137);
    const heel = box(0x22c7c2, 0, 0, 0, 0.071, 0.036, 0.055);
    const pedal = part(tube, gray, 0, 0, 0);
    legs.push((phase, lift) => {
      const { hip, knee, foot } = legPose(phase, s, lift);
      connect(thigh, knee, hip, 0.097);
      connect(shin, foot, knee, 0.063);
      connect(
        sock,
        foot,
        foot.map((v, i) => v + 0.4 * (knee[i] - v)),
        0.048,
      );
      kneeCap.position.set(...knee);
      shoe.position.set(foot[0], foot[1] - 0.031, foot[2] - 0.047);
      heel.position.set(foot[0], foot[1] - 0.025, foot[2] + 0.056);
      connect(pedal, crank, [foot[0], foot[1] - 0.085, foot[2] - 0.06], 0.014);
    });
  }
  bake(bike, rigid);
  const pelvis = oval(0x151d31, 0, 1, 0.146, 0.186, 0.121, 0.157);
  // Loft the jersey through elliptical sections following the rider's spine.
  const torso = new T.Group();
  torso.position.set(0, 1, 0.14);
  bike.add(torso);
  const sections = [
    [1, 0.14, 0.146, 0.13, 0x131c31],
    [1.059, 0.128, 0.169, 0.161, 0x15223e],
    [1.097, 0.095, 0.164, 0.169, 0x18283e],
    [1.108, 0.086, 0.161, 0.17, 0x5bdce4],
    [1.122, 0.068, 0.157, 0.175, 0x15223e],
    [1.17, 0.026, 0.154, 0.178, 0x212947],
    [1.24, -0.041, 0.166, 0.188, 0x95305b],
    [1.345, -0.14, 0.21, 0.195, coral],
    [1.393, -0.209, 0.235, 0.193, coral],
    [1.432, -0.244, 0.218, 0.181, 0xff6254],
    [1.47, -0.27, 0.146, 0.134, 0xffa471],
    [1.485, -0.285, 0.063, 0.07, 0x162030],
  ];
  const verts = [],
    colors = [],
    indices = [];
  sections.forEach(([y, z, w, d, color], j) => {
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        idx = j * 32 + i,
        next = j * 32 + ((i + 1) % 32);
      verts.push(w * Math.sin(a), y - 1, z - 0.14 + d * Math.cos(a));
      const panel = Math.abs(Math.sin(a));
      const fabric = new T.Color(color);
      if (j >= 4 && j <= 9 && panel > 0.78)
        fabric.lerp(new T.Color(0x132541), 0.87);
      if (j === 7 && panel < 0.32) fabric.lerp(new T.Color(0xff9967), 0.62);
      colors.push(...fabric.toArray());
      if (j) indices.push(idx - 32, next - 32, idx, idx, next - 32, next);
    }
  });
  const jersey = new T.BufferGeometry();
  jersey.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  jersey.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  jersey.setIndex(indices);
  jersey.computeVertexNormals();
  torso.add(
    new T.Mesh(
      jersey,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 }),
    ),
  );
  const mount = (obj) => {
    obj.position.sub(torso.position);
    torso.add(obj);
    return obj;
  };
  // Inset shoulder seams and reflective team motif.
  for (const s of [-1, 1]) {
    mount(
      rod(ivory, [s * 0.045, 1.371, 0.021], [s * 0.154, 1.393, -0.058], 0.009),
    );
    mount(
      rod(
        0x53dbdf,
        [s * 0.047, 1.359, 0.034],
        [s * 0.154, 1.381, -0.044],
        0.006,
      ),
    );
  }
  const crest = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? 0.014 : 0.054;
    const x = r * Math.cos(a),
      y = r * Math.sin(a) * 1.4;
    if (i) crest.lineTo(x, y);
    else crest.moveTo(x, y);
  }
  crest.closePath();
  mount(part(new T.ShapeGeometry(crest), ivory, 0, 1.293, 0.116)).rotation.x =
    -0.72;
  mount(oval(black, 0, 1.477, -0.3, 0.083, 0.105, 0.093));
  mount(oval(0x382733, 0, 1.554, -0.345, 0.105, 0.122, 0.121));
  mount(oval(black, 0, 1.595, -0.338, 0.123, 0.074, 0.159));
  mount(oval(ivory, 0, 1.637, -0.34, 0.127, 0.093, 0.177));
  for (const x of [-0.082, -0.036, 0.036, 0.082]) {
    mount(oval(0x10213a, x, 1.659, -0.324, 0.015, 0.064, 0.149)).rotation.x =
      -0.06;
  }
  mount(oval(0x2ccfce, 0, 1.605, -0.182, 0.052, 0.012, 0.014));
  for (const s of [-1, 1]) {
    mount(
      rod(0xffcdb3, [s * 0.028, 1.24, 0.154], [s * 0.125, 1.31, 0.04], 0.009),
    );
    mount(
      rod(0x63ece4, [s * 0.025, 1.225, 0.17], [s * 0.12, 1.291, 0.065], 0.006),
    );
    mount(
      rod(
        0x0b2134,
        [s * 0.104, 1.62, -0.255],
        [s * 0.079, 1.49, -0.354],
        0.009,
      ),
    );
  }
  bake(
    torso,
    torso.children.filter((o) => o.isMesh && !o.material.vertexColors),
  );
  const lamp = box(0xff1515, 0, 0.831, 0.274, 0.086, 0.037, 0.054);
  lamp.material.emissive.set(0xff3322);
  return {
    bike,
    pedal(phase, pose, lean, distance, speed) {
      const { lift, rock, fold } = pose;
      for (const wheel of wheels) {
        wheel.rotation.x = -distance / 0.368;
        wheel.material.opacity = 0.78 - 0.56 * Math.min(1, speed / 27);
      }
      const sway = rock + lean * 0.027;
      torso.position.set(0, 1 + lift, 0.14 - lift);
      pelvis.position.set(0, 1 + lift, 0.146 - lift);
      torso.rotation.z = -sway / 0.4;
      torso.rotation.x = -fold * 0.177;
      for (const arm of arms) arm(sway, fold);
      for (const leg of legs) leg(phase, lift);
    },
  };
}

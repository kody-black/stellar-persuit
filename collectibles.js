import { entry, moon, offset } from "./moon.js";
import { elevation, grade } from "./mountain.js";
import { flags, flagX, starX } from "./slalom.js";
import * as T from "three";
import { rewards, route } from "./ride.js";

export function collectibles(scene, path, halo) {
  const shape = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      radius = i % 2 ? 0.115 : 0.42;
    const x = radius * Math.cos(a),
      y = radius * Math.sin(a) * 1.2;
    if (!i) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const gold = new T.MeshBasicMaterial({ color: 0xffdc80 });
  const pearl = new T.MeshBasicMaterial({ color: 0xffffde });
  const ice = new T.MeshBasicMaterial({ color: 0x72fff1 });
  const star = new T.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelSize: 0.026,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  const ring = new T.TorusGeometry(0.49, 0.013, 6, 32);
  const arch = new T.TorusGeometry(1.82, 0.055, 8, 48, Math.PI * 1.42);
  const arrow = new T.BoxGeometry(0.93, 0.12, 0.12);
  const objects = rewards.map((reward) => {
    const { at, x, lane, gate } = reward,
      g = new T.Group();
    g.position.set(path(at, lane || 1) + x, elevation(at) + 1.1, -at);
    if (gate) {
      g.rotation.x = Math.atan(grade(at));
      for (let i = 0; i < 3; i++) {
        const rim = new T.Mesh(arch, i === 0 ? pearl : ice);
        rim.rotation.z = -0.21 * Math.PI;
        rim.position.z = -i * 0.56;
        g.add(rim);
        for (const s of [-1, 1]) {
          const bar = new T.Mesh(arrow, ice);
          bar.position.set(s * 0.38, -1, -i * 1.1);
          bar.rotation.y = -s * 0.59;
          g.add(bar);
        }
      }
      for (const s of [-1, 1]) halo(g, s * 1.82, 0, 0, 2, 4, 0x44ffff);
    } else {
      g.add(new T.Mesh(star, gold), new T.Mesh(ring, gold));
      const core = new T.Mesh(star, pearl);
      core.position.z = 0.1;
      core.scale.setScalar(0.63);
      g.add(core);
      halo(g, 0, 0, 0.17, 2.3, 2.3);
    }
    scene.add(g);
    return g;
  });

  const violet = new T.MeshBasicMaterial({ color: 0xba70ff });
  const pole = new T.BoxGeometry(0.105, 2.6, 0.1);
  const ribbon = new T.BoxGeometry(2.16, 0.065, 0.08);
  const gem = new T.OctahedronGeometry(0.26);
  const portals = flags.map((at) => {
    const g = new T.Group();
    for (const side of [-1, 1]) {
      const bar = new T.Mesh(pole, violet);
      bar.position.set(side * 1.08, 1.3, 0);
      const core = new T.Mesh(pole, pearl);
      core.scale.x = 0.38;
      core.position.set(side * 1.08, 1.3, 0.02);
      g.add(bar, core);
      halo(g, side * 1.08, 1.3, 0, 1.4, 4.8, 0xb348ff);
    }
    for (const y of [0.055, 2.6]) {
      const edge = new T.Mesh(ribbon, violet);
      edge.position.y = y;
      g.add(edge);
    }
    const jewel = new T.Mesh(gem, pearl);
    jewel.scale.y = 1.6;
    jewel.position.y = 2.6;
    g.add(jewel);
    halo(g, 0, 2.6, 0, 2, 2, 0xca69ff);
    scene.add(g);
    return g;
  });
  const lunar = new T.Mesh(new T.TorusGeometry(1.6, 0.105, 8, 56), gold);
  lunar.position.set(
    path(moon, 1) + offset(moon),
    elevation(moon) + 1.55,
    -moon,
  );
  scene.add(lunar);
  for (let i = 0; i < 10; i++)
    halo(
      lunar,
      1.6 * Math.cos((i * Math.PI) / 5),
      1.6 * Math.sin((i * Math.PI) / 5),
      0,
      1.8,
      1.8,
      0xffa321,
    );
  return (r, t) => {
    lunar.visible = (r.secret || r.d < entry) && r.d < moon && moon - r.d < 100;
    portals.forEach((g, i) => {
      const at = flags[i];
      g.visible = at > r.d && at - r.d < 98;
      if (g.visible)
        g.position.set(path(at, 1) + flagX(i, r.mirror), elevation(at), -at);
    });

    objects.forEach((g, i) => {
      const { at, lane, gate } = rewards[i];
      const selected = r.choices[route(at)];
      g.visible =
        at > r.d && at - r.d < 98 && (!lane || !selected || lane === selected);
      if (g.visible && !gate) {
        g.position.x = path(at, lane || 1) + starX(r, r.pickups[i]);
        g.position.y = elevation(at) + 1.08 + 0.13 * Math.sin(t * 3 + i);
        g.rotation.y = 0.48 * Math.sin(t * 2 + i);
      }
    });
  };
}

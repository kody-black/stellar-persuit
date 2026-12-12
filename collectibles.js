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
    g.position.set(path(at, lane || 1) + x, 1.1, -at);
    if (gate) {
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
  return (r, t) => {
    objects.forEach((g, i) => {
      const { at, lane, gate } = rewards[i];
      const selected = r.choices[route(at)];
      g.visible =
        at > r.d && at - r.d < 98 && (!lane || !selected || lane === selected);
      if (g.visible && !gate) {
        g.position.y = 1.08 + 0.13 * Math.sin(t * 3 + i);
        g.rotation.y = 0.48 * Math.sin(t * 2 + i);
      }
    });
  };
}

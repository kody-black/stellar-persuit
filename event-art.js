import * as T from "three";
import { rockAt, rockX, windX, gusts } from "./events.js";
import { center, elevation, grade } from "./mountain.js";
export function roadEvents(scene, halo) {
  const rock = new T.Group();
  const shape = new T.DodecahedronGeometry(0.54, 0);
  const body = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ color: 0x79513b, flatShading: true }),
  );
  body.add(
    new T.LineSegments(
      new T.EdgesGeometry(shape),
      new T.LineBasicMaterial({ color: 0xffad63 }),
    ),
  );
  rock.add(body);
  halo(rock, 0, 0.75, 0, 2.1, 2.1, 0xff7338);
  scene.add(rock);
  const arrow = new T.BoxGeometry(1.24, 0.045, 0.19),
    light = new T.MeshBasicMaterial({ color: 0x6bfff1 });
  const markers = gusts.map((at) => {
    const g = new T.Group();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const m = new T.Mesh(arrow, light);
        m.position.set(side * 0.52, 0, i * 1.2);
        m.rotation.y = -side * 0.5;
        g.add(m);
      }
      halo(g, side, 0.12, 1, 1.8, 1, 0x4bfffe);
    }
    g.rotation.x = Math.atan(grade(at));
    scene.add(g);
    return g;
  });
  return (r) => {
    rock.visible = r.d > rockAt - 84 && r.d < rockAt + 5;
    if (rock.visible) {
      const offset = rockX(r.d, r.mirror);
      rock.position.set(
        center(rockAt) + offset,
        elevation(rockAt) + 0.52,
        -rockAt,
      );
      body.rotation.z = -offset / 0.52;
    }
    markers.forEach((g, i) => {
      const at = gusts[i];
      g.visible = at - r.d < 80 && r.d < at;
      if (g.visible)
        g.position.set(
          center(at) + windX(at, r.mirror),
          elevation(at) + 0.08,
          -at,
        );
    });
  };
}

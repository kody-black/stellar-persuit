import * as T from "three";
import { rockAt, rockX, windX, gusts } from "../../world/events.js";
import { center, elevation, grade } from "../../world/mountain.js";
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
  const alert = new T.Group();
  const amber = new T.MeshBasicMaterial({ color: 0xff652a });
  const bar = new T.BoxGeometry(1, 0.2, 0.1);
  for (const side of [-1, 1]) {
    const line = new T.Mesh(bar, amber);
    line.position.set(side * 0.38, 0, 0);
    line.rotation.z = side * 0.65;
    alert.add(line);
  }
  alert.position.y = 3.1;
  alert.scale.setScalar(1.3);
  halo(alert, 0, 0, -0.1, 3.2, 2.6, 0xff6622);
  rock.add(alert);
  scene.add(rock);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const arrow = new T.BoxGeometry(1.24, 0.045, 0.19),
    light = new T.MeshBasicMaterial({ color: 0x6bfff1 });
  const ribbon = new T.BoxGeometry(0.11, 0.11, 2.5);
  const markers = gusts.map((at) => {
    const g = new T.Group();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const m = new T.Mesh(arrow, light);
        m.position.set(side * 0.52, 0, i * 1.2);
        m.rotation.y = -side * 0.5;
        g.add(m);
      }
      for (let i = 0; i < 3; i++) {
        const streak = new T.Mesh(ribbon, light);
        streak.position.set(side * 1.18, 0.6 + i * 0.58, 0);
        streak.userData.phase = i / 3;
        g.add(streak);
      }
      halo(g, side, 0.12, 1, 1.8, 1, 0x4bfffe);
    }
    g.rotation.x = Math.atan(grade(at));
    scene.add(g);
    return g;
  });
  const star = new T.Group();
  scene.add(star);
  const core = new T.MeshBasicMaterial({ color: 0xfffada });
  star.add(new T.Mesh(new T.SphereGeometry(0.34, 20, 12), core));
  const dust = new T.SphereGeometry(1, 8, 6);
  for (let i = 1; i <= 16; i++) {
    const m = new T.Mesh(dust, core);
    m.scale.setScalar(0.15 * (1 - i / 17));
    m.position.set(Math.sin(i * 2) * 0.14, i * 0.14, -i * 0.25);
    star.add(m);
  }
  halo(star, 0, 0, 0, 3, 3, 0x65ffff);
  star.add(
    new T.Mesh(
      new T.TorusGeometry(0.72, 0.035, 6, 32),
      new T.MeshBasicMaterial({ color: 0x79ffff }),
    ),
  );
  return (r) => {
    const comet = r.comet;
    star.visible = r.d > comet.at - 70 && r.d < comet.at;
    star.position.set(
      center(comet.at) + comet.x,
      elevation(comet.at) + 1.3,
      -comet.at,
    );
    star.rotation.z = reduced.matches ? 0 : 0.14 * Math.sin(r.elapsed * 3);
    rock.visible = r.d > rockAt - 84 && r.d < rockAt + 5;
    if (rock.visible) {
      const offset = rockX(r.d, r.rockSide);
      rock.position.set(
        center(rockAt) + offset,
        elevation(rockAt) + 0.52,
        -rockAt,
      );
      alert.visible = r.d < rockAt;
      body.rotation.z = -offset / 0.52;
    }
    markers.forEach((g, i) => {
      const at = gusts[i];
      g.visible = at - r.d < 80 && r.d < at;
      if (!g.visible) return;
      for (const m of g.children) {
        if (m.geometry !== ribbon) continue;
        const phase =
          (m.userData.phase + (reduced.matches ? 0 : r.elapsed * 1.3)) % 1;
        m.position.z = phase * 4;
        m.scale.z = 0.3 + 0.65 * Math.sin(phase * Math.PI);
      }
      g.rotation.order = "YXZ";
      g.rotation.y = -Math.atan((center(at + 1) - center(at - 1)) / 2);
      g.position.set(
        center(at) + windX(at, r.windSide),
        elevation(at) + 0.08,
        -at,
      );
    });
  };
}

import { lateral } from "../../world/stages.js";
import * as T from "three";
import { center, elevation, grade } from "../../world/mountain.js";
// Build a small reusable pool. Positions and widths come from the collision layout.
export function terrainEvents(scene) {
  const pool = new Map();
  const stone = new T.DodecahedronGeometry(1),
    wood = new T.CylinderGeometry(0.32, 0.35, 1, 12),
    disc = new T.CircleGeometry(1, 24);
  function object(kind, width) {
    const g = new T.Group();
    function put(shape, color, x, y, z) {
      const m = new T.Mesh(
        shape,
        new T.MeshStandardMaterial({ color, flatShading: true }),
      );
      m.position.set(x, y, z);
      g.add(m);
      return m;
    }
    if (kind === "slide") {
      const rock = put(stone, 0x91513a, 0, 0.88, 0);
      rock.scale.setScalar(0.91);
      rock.add(
        new T.LineSegments(
          new T.EdgesGeometry(stone),
          new T.LineBasicMaterial({ color: 0xff9451 }),
        ),
      );
      for (let i = 0; i < 9; i++) {
        const chip = put(stone, 0x94593a, 0.5, 0.1, Math.cos(i) * 2);
        chip.scale.setScalar(0.08 + 0.017 * i);
      }
    } else if (kind === "log") {
      const trunk = put(wood, 0x874826, 0, 0.34, 0);
      trunk.rotation.z = Math.PI / 2;
      trunk.scale.y = 2 * width - 0.36;
      for (const s of [-1, 1]) {
        const cap = put(wood, 0xffbc6d, s * (width - 0.17), 0.34, 0);
        cap.rotation.z = Math.PI / 2;
        cap.scale.y = 0.07;
        const branch = put(wood, 0x734021, s * 0.69, 0.69, 0);
        branch.rotation.z = -s * 0.78;
        branch.scale.set(0.25, 0.74, 0.25);
      }
    } else if (kind === "water") {
      const m = put(disc, 0x588fc1, 0, 0.032, 0);
      m.rotation.x = -Math.PI / 2;
      m.scale.set(width, 2.2, 1);
      m.material.metalness = 0.35;
      m.material.roughness = 0.13;
      for (let i = 0; i < 4; i++) {
        const glint = put(
          disc,
          0xb8e8ff,
          0.52 * Math.sin(i * 5),
          0.045,
          i * 0.7 - 1.1,
        );
        glint.rotation.x = -Math.PI / 2;
        glint.scale.set(0.55, 0.045, 1);
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const m = put(
          stone,
          i % 2 ? 0x916453 : 0x61565a,
          (i / 5 - 0.9) * width,
          0.13,
          Math.sin(i * 7) * 0.8,
        );
        m.scale.setScalar(0.19 + 0.16 * (i % 3));
      }
    }
    scene.add(g);
    return g;
  }
  return (r) => {
    for (const g of pool.values()) g.visible = false;
    for (const p of r.patterns) {
      if (p.at - r.d > 150 || p.at - r.d < -6) continue;
      const key = p.kind + ":" + p.width + ":" + p.at;
      if (!pool.has(key)) pool.set(key, object(p.kind, p.width));
      const g = pool.get(key);
      g.visible = true;
      g.position.set(center(p.at) + lateral(p, r.d), elevation(p.at), -p.at);
      g.rotation.x = Math.atan(grade(p.at));
      if (p.kind === "slide") {
        const u = Math.min(1, Math.max(0, (p.at - r.d - 8) / 62));
        const height = 7 * u * u + Math.abs(Math.sin(u * 11)) * u;
        g.children[0].position.y = 0.88 + height;
        g.children[0].rotation.z = u * 10 * Math.sign(p.x);
        for (let i = 1; i < g.children.length; i++) {
          const m = g.children[i];
          m.position.x = Math.sign(p.x) * (0.55 + i * 0.19);
          m.position.y =
            0.12 +
            height * (0.9 + i * 0.09) +
            Math.abs(Math.sin(u * 17 + i) * u * 3);
        }
      }
    }
  };
}

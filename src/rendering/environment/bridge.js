import * as T from "three";
import { center, elevation } from "../../world/mountain.js";

// Suspension spans follow the road in plan. Hangers run vertically to the deck.
export function suspension() {
  const steel = new T.MeshStandardMaterial({
    color: 0x34485c,
    metalness: 0.45,
    roughness: 0.55,
  });
  const warm = new T.MeshBasicMaterial({ color: 0xffd69d });
  const ice = new T.MeshBasicMaterial({ color: 0x72e7ff, toneMapped: false });
  const violet = new T.MeshBasicMaterial({
    color: 0xb992ff,
    toneMapped: false,
  });
  const wire = new T.MeshBasicMaterial({ color: 0x92c4d2 });
  const unit = new T.BoxGeometry();
  const point = (d, s, y) =>
    new T.Vector3(center(d) + s * 4.72, elevation(d) + y, -d);
  const cable = (d) =>
    1.2 + 13 * Math.pow(Math.abs(((d - 960) % 80) - 40) / 40, 2);
  return (group, start, halo) => {
    const parts = [];
    const pearl = start >= 1920 ? ice : warm;
    if (start >= 1920 && start < 2160)
      for (const side of [-1, 1])
        for (let i = 0; i < 40; i += 4) {
          const d = start + i;
          beam(
            point(d, side * 0.91, 0.76),
            point(d + 4, side * 0.91, 0.76),
            0.084,
            i % 8 ? ice : violet,
          );
          beam(
            point(d, side, cable(d)),
            point(d, side, cable(d) + 0.4),
            0.23,
            violet,
          );
        }
    function beam(a, b, w, mat) {
      const mesh = new T.Mesh(unit, mat);
      mesh.position.lerpVectors(a, b, 0.5);
      mesh.scale.set(w, w, a.distanceTo(b) + 0.01);
      mesh.lookAt(b);
      parts.push(mesh);
    }
    for (const s of [-1, 1]) {
      if (start % 80 === 0) {
        beam(point(start, s, -28), point(start, s, 15), 0.62, steel);
        beam(
          point(start, s * 0.93, 0.4),
          point(start, s * 0.93, 14.8),
          0.085,
          pearl,
        );
        halo(
          group,
          center(start) + s * 4.72,
          elevation(start) + 15,
          -start,
          3,
          3,
        );
      }
      if (start === 1120 || start === 2160 || start === 2880) continue;
      for (let d = start; d < start + 40; d += 4) {
        beam(
          point(d, s, cable(d)),
          point(d + 4, s, cable(d + 4)),
          0.115,
          pearl,
        );
        beam(point(d, s, 0), point(d, s, cable(d)), 0.065, wire);
      }
    }
    if (start % 80 === 0) {
      beam(point(start, -1, 12), point(start, 1, 12), 0.54, steel);
      beam(point(start, -1, 11.68), point(start, 1, 11.68), 0.07, pearl);
    }
    // Batch by material so each visible 40 m span costs at most four calls.
    for (const mat of [steel, wire, pearl, violet]) {
      const list = parts.filter((p) => p.material === mat);
      if (!list.length) continue;
      const batch = new T.InstancedMesh(unit, mat, list.length);
      list.forEach((p, i) => {
        p.updateMatrix();
        batch.setMatrixAt(i, p.matrix);
      });
      group.add(batch);
    }
  };
}

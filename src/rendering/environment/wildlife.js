import * as T from "three";
import { center, elevation } from "../../world/mountain.js";

// Place a flock above the forest exit and windblown leaves beside the lake.
// Distance drives the crossing, ride time drives individual wing beats.
export function wildlife(scene) {
  const wing = new T.BufferGeometry();
  wing.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, 0.34, 0.05, 0.09, 0.82, 0.11, -0.07, 0, 0, 0, 0.18, -0.07,
        0.17, 0.34, 0.05, 0.09,
      ],
      3,
    ),
  );
  const dummy = new T.Object3D();
  function batch(shape, color, n) {
    const mesh = new T.InstancedMesh(
      shape,
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
      n,
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const birds = batch(wing, 0x112132, 18),
    leaves = batch(new T.CircleGeometry(0.104, 5), 0xffab51, 34);
  return (r, reduced) => {
    for (const mesh of [birds, leaves]) {
      const flock = mesh === birds;
      const at = (flock ? 355 : 827) + (r.seed % 6) * 5;
      const u = (r.d - at + 100) / 100;
      mesh.visible = !reduced && u > 0 && u < 1;
      if (!mesh.visible) continue;
      mesh.material.opacity = Math.min(0.94, u * 6, (1 - u) * 6);
      for (let i = 0; i < mesh.count; i++) {
        const k = flock ? i >> 1 : i;
        const phase = k * 2.4 + r.elapsed * (flock ? 12 : 4);
        const dx = r.mirror * ((u - 0.5) * 34 + Math.cos(k * 14) * 6);
        const z = at - 14 + 8 * Math.sin(k * 7);
        dummy.position.set(
          center(z) + dx,
          elevation(z) +
            (flock ? 6 + u * 6 + Math.sin(k) * 1.6 : 1.8 + Math.cos(k) * 1.3) +
            0.25 * Math.cos(phase),
          -z,
        );
        const side = i % 2 ? 1 : -1;
        dummy.rotation.set(
          flock ? 0 : phase,
          flock ? 0 : phase * 0.6,
          flock ? side * 0.48 * Math.sin(phase) : phase,
        );
        dummy.scale.set(flock ? side : 1, flock ? 1 : 0.46, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

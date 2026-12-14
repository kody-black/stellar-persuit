import { ranges } from "../environment/ranges.js";
import * as T from "three";
import { center, elevation } from "../../world/mountain.js";
// Soft cloud banks stay below the deck, leaving the obstacle silhouettes clear.
export function cloudbank(scene, texture) {
  const map = texture(256, 96, (c) => {
    for (let i = 0; i < 52; i++) {
      const x = 46 + ((i * 77.131) % 168),
        y = 49 + Math.sin(i * 6.72) * 12,
        r = 18 + 12 * Math.cos(i * 15);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#d0ddff80");
      g.addColorStop(0.57, "#b2c8ef55");
      g.addColorStop(1, "#85abdf00");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const geo = new T.PlaneGeometry(),
    mat = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.69,
      side: T.DoubleSide,
    });
  const banks = [];
  for (const [from, to] of [
    [950, 1120],
    [1350, 1580],
    [1710, 2170],
    [2540, 2860],
  ]) {
    const layer = new T.InstancedMesh(
      geo,
      mat,
      Math.floor((to - from) / 5) * 2,
    );
    for (let i = 0; i < layer.count; i++) {
      const d = from + Math.floor(i / 2) * 5,
        side = i % 2 ? 1 : -1;
      const h = 8 + 3 * Math.sin(i * 31);
      const matrix = new T.Matrix4().makeScale(46, h, 1);
      matrix.setPosition(
        center(d) + side * (26 + 8 * Math.cos(i * 14)),
        elevation(d) - h / 2 - 1.8 - Math.cos(i) * 1.1,
        -d,
      );
      layer.setMatrixAt(i, matrix);
    }
    // Keep full bounds even when the initial draw only contains nearby clouds.
    layer.computeBoundingSphere();
    const valley = new T.Group();
    valley.add(layer);
    ranges(valley, from, to);
    scene.add(valley);
    banks.push({ valley, layer, from, to });
  }
  return (d) => {
    for (const { valley, layer, from, to } of banks) {
      valley.visible = d >= from - 145 && d < to + 12;
      if (!valley.visible) continue;
      // Instances are ordered in left/right pairs every five metres.
      layer.count =
        2 *
        Math.min(
          layer.instanceMatrix.count / 2,
          Math.ceil((d + 180 - from) / 5),
        );
    }
  };
}

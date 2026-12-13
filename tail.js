import * as T from "three";
// One soft wake on the ground behind the rear wheel. Brightness sits in the
// middle of the ribbon and the edges fall off, so it reads as light rather
// than a solid fin. The strip faces the ground and must draw both sides.
export function meteorTail(bike) {
  const segments = 26;
  const across = [
    { t: -1, glow: 0 },
    { t: -0.55, glow: 0.28 },
    { t: -0.22, glow: 0.72 },
    { t: 0, glow: 1 },
    { t: 0.22, glow: 0.72 },
    { t: 0.55, glow: 0.28 },
    { t: 1, glow: 0 },
  ];
  const columns = across.length;
  const positions = new Float32Array((segments + 1) * columns * 3);
  const colors = new Float32Array((segments + 1) * columns * 3);
  const indices = [];
  for (let i = 0; i < segments; i++) {
    for (let c = 0; c < columns - 1; c++) {
      const n = i * columns + c;
      const next = n + columns;
      indices.push(n, n + 1, next, next, n + 1, next + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  bike.add(mesh);
  const position = geometry.attributes.position;
  const color = geometry.attributes.color;
  const warm = [1.75, 1.28, 0.58];
  const cool = [0.42, 0.78, 1.35];
  return (strength, elapsed, fade) => {
    mesh.visible = strength > 0.02 && fade > 0;
    if (!mesh.visible) return;
    let vertex = 0;
    const travel = elapsed * 1.1;
    const reach = 0.78 + 0.22 * strength;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const sway = Math.sin(travel * 1.25 - u * 2.8) * 0.02 * u;
      const y = 0.1 + 0.26 * (1 - u) ** 1.25;
      const z = 0.5 + u * reach;
      const open = (0.05 + 0.2 * u ** 0.75) * (0.84 + 0.16 * strength);
      const along =
        Math.sin(Math.PI * u) ** 0.55 *
        Math.exp(-0.35 * u) *
        (0.94 + 0.06 * Math.sin(travel * 2.8 - u * 5));
      for (const column of across) {
        const warmth = 1 - Math.abs(column.t);
        const falloff = along * column.glow * warmth ** 0.35 * strength * fade;
        position.setXYZ(vertex, sway + column.t * open, y, z);
        color.setXYZ(
          vertex,
          (cool[0] + (warm[0] - cool[0]) * warmth) * falloff,
          (cool[1] + (warm[1] - cool[1]) * warmth) * falloff,
          (cool[2] + (warm[2] - cool[2]) * warmth) * falloff,
        );
        vertex++;
      }
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
  };
}

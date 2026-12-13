import * as T from "three";
// Shared geometry in bike space keeps the tail attached in turns and in flight.
export function meteorTail(bike) {
  const vertices = [],
    colors = [],
    indices = [];
  for (const side of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const tint = new T.Color([0xffc272, 0x94faff, 0xa59bff][k]);
      for (let i = 0; i <= 24; i++) {
        const u = i / 24,
          n = vertices.length / 3;
        for (const edge of [-1, 1]) {
          vertices.push(
            side * (0.055 + u * (0.27 + k * 0.18) + edge * (1 - u) * 0.036),
            0.79 - u * 0.53 + 0.1 * Math.sin(u * 5 + k),
            0.46 + u * (4.25 - k * 0.52),
          );
          const f = (1 - u) ** 1.3;
          colors.push(tint.r * f, tint.g * f, tint.b * f);
        }
        if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  bike.add(mesh);
  return (seconds, elapsed, fade) => {
    mesh.visible = seconds > 0 && fade > 0;
    if (!mesh.visible) return;
    const pulse = 0.5 + 0.5 * Math.cos((elapsed * 2 * Math.PI) / 0.6);
    mesh.scale.set(1 + 0.13 * pulse, 1, 0.94 + 0.1 * pulse);
    mesh.material.opacity = fade * Math.min(1, seconds * 2, (6 - seconds) * 5);
  };
}

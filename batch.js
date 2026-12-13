import * as T from "three";
// Bake rigid, opaque parts in parent space. Keep joint and emissive meshes live.
export function bake(parent, parts) {
  const points = [],
    normals = [],
    colors = [];
  const v = new T.Vector3(),
    normalMatrix = new T.Matrix3();
  for (const mesh of parts) {
    const { position, normal } = mesh.geometry.attributes;
    const index = mesh.geometry.index;
    mesh.updateMatrix();
    normalMatrix.getNormalMatrix(mesh.matrix);
    const color = mesh.material.color;
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      const k = index ? index.getX(i) : i;
      v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrix);
      points.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, k).applyNormalMatrix(normalMatrix);
      normals.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
    }
    parent.remove(mesh);
  }
  const geo = new T.BufferGeometry();
  for (const [key, data] of Object.entries({
    position: points,
    normal: normals,
    color: colors,
  }))
    geo.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  parent.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.46,
        metalness: 0.16,
      }),
    ),
  );
}

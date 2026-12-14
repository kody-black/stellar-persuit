import * as T from "three";
import { path, split } from "../../world/course.js";
import { elevation } from "../../world/mountain.js";

// One reusable pine silhouette with individually swept boughs in five tiers.
function fir(detailed) {
  const pos = [],
    rgb = [];
  function facet(a, b, c, color) {
    pos.push(...a, ...b, ...c);
    const tint = new T.Color(color);
    for (let j = 0; j < 3; j++) rgb.push(tint.r, tint.g, tint.b);
  }
  for (let layer = 0; layer < 6; layer++) {
    const trunk = layer === 0;
    const base = trunk ? -0.04 : 0.04 + layer * 0.125;
    const radius = trunk ? 0.018 : 0.218 - layer * 0.029;
    function point(i) {
      const a = (i * Math.PI) / 6 + layer;
      const r =
        radius * (i % 2 ? 0.48 : 0.95 + 0.16 * Math.sin(i * 14 + layer));
      return [
        Math.cos(a) * r,
        base + (i % 2 && !trunk ? 0.065 : 0),
        Math.sin(a) * r,
      ];
    }
    for (let i = 0; i < 12; i++)
      facet(
        point(i),
        [0, trunk ? 0.68 : base + 0.29 + 0.009 * layer, 0],
        point(i + 1),
        trunk
          ? 0x564231
          : [0x122e33, 0x183f3f, 0x20504b, 0x245552, 0x254743][layer - 1],
      );
  }
  for (let i = 0; detailed && i < 110; i++) {
    const a = i * 2.4,
      y = 0.18 + (0.8 * i) / 110,
      r = (1 - y) * (0.21 + 0.07 * Math.cos(i * 33)),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    // A lit upper face catches the last warm light above each bough.
    facet(
      [0, y + 0.11, 0],
      [x * 1.08, y - 0.035, z * 1.08],
      [x + z * 0.32, y + 0.022, z - x * 0.32],
      i % 3 ? 0x34645c : 0x427467,
    );
    facet(
      [0, y + 0.09, 0],
      [x - z * 0.19, y - 0.05, z + x * 0.19],
      [x + z * 0.19, y + 0.02, z - x * 0.19],
      i % 2 ? 0x244644 : 0x172f30,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}
export function roadside(shoulder) {
  const shape = fir(true),
    distant = fir(false),
    material = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
  const tree = new T.Object3D();
  return (start, side) => {
    const grove = new T.InstancedMesh(shape, material, 10);
    for (let i = 0; i < grove.count; i++) {
      const d = start + 2 + i * 4 + 1.5 * Math.sin(i * 71 + side * start);
      const dist = 9.8 + 2.5 * Math.sin(d * 14.7);
      const h =
        (5 + 3.2 * Math.cos(d * 2.72)) *
        (d > 1590 ? 0.28 : side > 0 && d > 600 && d < 980 ? 0.35 : 1);
      tree.position.set(
        path(d, side) + side * dist,
        elevation(d) - 0.1 - (start >= 1120 ? shoulder(d, split(d) + dist) : 0),
        -d,
      );
      tree.rotation.y = d;
      const spread = 0.85 + 0.25 * Math.sin(7 * d);
      tree.scale.set(h * spread, h, h * spread);
      grove.setColorAt(
        i,
        new T.Color().setScalar(0.85 + 0.32 * Math.cos(d * 19)),
      );
      tree.updateMatrix();
      grove.setMatrixAt(i, tree.matrix);
    }
    grove.userData.detail = (near) => {
      grove.geometry = near ? shape : distant;
    };
    return grove;
  };
}
export function crag(detail = 2) {
  const geo = new T.DodecahedronGeometry(1, detail);
  const p = geo.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const strata = Math.sin(y * 35 + x * 5 + z * 2);
    const scale = 0.93 + 0.045 * strata + 0.05 * Math.sin(x * 17 - z * 8);
    p.setXYZ(i, x * scale, y, z * scale);
    geo.attributes.uv.setXY(
      i,
      0.5 + z * 0.36 + x * 0.12,
      0.5 + y * 0.39 + z * 0.083,
    );
    const color = new T.Color(0x859aba).multiplyScalar(
      0.75 + 0.22 * strata + 0.22 * y,
    );
    colors.push(color.r, color.g, color.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Retain the front silhouette at all distances. A second pair of angled
// cards gives the stand depth as the rider looks across the road.
export function forestCards() {
  const positions = [],
    uv = [],
    indices = [];
  for (const angle of [0, 1.12, -1.12]) {
    const i = positions.length / 3;
    for (const [x, y] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ]) {
      positions.push(x * Math.cos(angle), y, x * Math.sin(angle));
      uv.push(x + 0.5, y + 0.5);
    }
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return geo;
}

// Stream fewer rows in the distance while keeping both boundary rows intact.
export function slopeLOD(geo) {
  const far = new T.BufferGeometry();
  for (const [key, attribute] of Object.entries(geo.attributes))
    far.setAttribute(key, attribute);
  const indices = [];
  const stride = 81;
  for (let row = 2; row < geo.attributes.position.count / stride; row += 2)
    for (let x = 1; x < stride; x++) {
      const i = row * stride + x,
        prev = i - stride * 2;
      indices.push(prev - 1, prev, i - 1, i - 1, prev, i);
    }
  far.setIndex(indices);
  return far;
}

// Slanted seams and fractured slate. Use a separate stream so changing
// the rock painting never moves the road furniture or trees.
export function slate(ctx, w, h) {
  let seed = 7361;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = "#c6cbd5";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const y = random() * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 8)
      ctx.lineTo(x, y + 7 * Math.sin(x * 0.04 + y * 0.02) + random() * 3);
    ctx.lineWidth = 0.5 + random() ** 4 * 12;
    ctx.strokeStyle = i % 3 ? "#24334b35" : "#ffffff44";
    ctx.stroke();
  }
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff50" : "#15233f40";
    ctx.fillRect(random() * w, random() * h, random() * 4, 1);
  }
}

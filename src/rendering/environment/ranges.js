import * as T from "three";
import { center, elevation } from "../../world/mountain.js";

// A continuous ridgeline rather than separate peaks. The base sinks into
// valley haze. Two meshes share a draw by using the same vertex layout.
export function ranges(parent, start, end, lakeLevel = null) {
  const lake = lakeLevel !== null;
  const positions = [],
    colors = [],
    indices = [];
  const low = new T.Color(),
    high = new T.Color();
  for (const side of lake ? [1] : [-1, 1]) {
    for (let layer = 0; layer < 2; layer++) {
      low.set(lake ? (layer ? 0x47607b : 0x294258) : 0x8faad2);
      high.set(
        lake ? (layer ? 0x52678c : 0x385876) : layer ? 0x506e9d : 0x2a4976,
      );
      for (let d = start; d <= end; d += lake ? 0.125 : 1) {
        const u = (d - start) / (end - start);
        const edge = Math.min(1, Math.min(d - start, end - d) / 12);
        const f = d + layer * 37 + side * 19;
        const relief =
          0.52 +
          0.22 * Math.sin(0.15 * f) +
          0.14 * Math.sin(0.43 * f) +
          0.06 * Math.cos(0.84 * f) +
          0.04 * Math.sin(7.3 * f);
        const span = lake
          ? (45 + layer * 17 + 3 * Math.sin(10 * u + layer)) * (1 - u ** 5) + 7
          : 52 + layer * 30 + 8 * Math.sin(f * 0.063);
        const x = center(d) + side * span;
        const base = lake ? lakeLevel : elevation(d) - 42;
        const peak = lake
          ? base +
            (1 +
              layer * 2 +
              relief * (4 + layer * 4) +
              0.7 * Math.sin(d * 25) ** 8) *
              edge +
            Math.max(0, elevation(end) - base) * u ** 5
          : base + (18 + layer * 6 + relief * 16) * edge;
        const i = positions.length / 3;
        positions.push(x, base, -d, x, peak, -d);
        const light = lake
          ? 0.78 + 0.14 * Math.sin(d * 2) + 0.12 * Math.sin(d * 0.63)
          : 1;
        colors.push(
          low.r,
          low.g,
          low.b,
          high.r * light,
          high.g * light,
          high.b * light,
        );
        if (d > start) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  softenHaze(mat);
  parent.add(new T.Mesh(geo, mat));
}

// At a grazing angle the lake and the opposite bank would otherwise both
// collapse to the same solid fog colour.
export function softenHaze(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <fog_vertex>",
      "#include <fog_vertex>\n vFogDepth *= 0.51;",
    );
  };
}

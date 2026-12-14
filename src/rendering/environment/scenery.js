import { ranges, softenHaze } from "./ranges.js";
import { portal, ringLight } from "../../audio/pulse.js";
import * as T from "three";
import { slots, sceneLength } from "../../world/journey.js";
import { center, elevation } from "../../world/mountain.js";

// Sweep pairs of vertices along the grade, batching panels by colour.
export function ribbon(group, color, rows) {
  const geo = new T.BufferGeometry(),
    indices = [];
  for (let i = 2; i < rows.length / 3; i += 2)
    indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  geo.setAttribute("position", new T.Float32BufferAttribute(rows, 3));
  geo.setIndex(indices);
  group.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide })),
  );
}
function tunnel(group, start, night = false) {
  const rings = [];
  for (let j = 0; j < 16; j++) {
    const rows = [];
    for (let d = start; d <= start + sceneLength; d += 2)
      for (const k of [j, j + 1]) {
        const a = (k * Math.PI) / 16;
        rows.push(
          center(d) + 5.6 * Math.cos(a),
          elevation(d) + 5.6 * Math.sin(a),
          -d,
        );
      }
    ribbon(
      group,
      night
        ? [1, 14].includes(j)
          ? 0x60469d
          : j % 2
            ? 0x09132b
            : 0x0d1939
        : [1, 14].includes(j)
          ? 0xffac57
          : [5, 10].includes(j)
            ? 0x71edff
            : j % 2
              ? 0x16233a
              : 0x233552,
      rows,
    );
  }
  for (let d = start; d <= start + sceneLength; d += 8) {
    const rows = [];
    for (let i = 0; i <= 24; i++)
      for (const radius of [5.37, 5.75]) {
        const a = (i * Math.PI) / 24;
        rows.push(
          center(d) + radius * Math.cos(a),
          elevation(d) + radius * Math.sin(a),
          -d,
        );
      }
    ribbon(group, d % 16 ? 0x448ab8 : 0xb3ffff, rows);
    rings.push(group.children.at(-1).material);
  }
  return rings;
}
function lake(group, start) {
  const water =
    Math.min(elevation(start), elevation(start + sceneLength)) - 0.15;
  const bank = [],
    surface = [];
  for (let d = start; d <= start + sceneLength; d++) {
    const x = center(d);
    bank.push(x + 4.5, elevation(d) - 0.04, -d, x + 7, water, -d);
    surface.push(x + 7, water, -d, x + 80, water, -d);
  }
  ribbon(group, 0x485760, bank);
  for (const d of [start, start + sceneLength]) {
    const x = center(d);
    ribbon(group, 0x465968, [
      x + 4.5,
      elevation(d),
      -d,
      x + 80,
      elevation(d),
      -d,
      x + 7,
      water,
      -d,
      x + 80,
      water,
      -d,
    ]);
  }
  ranges(group, start, start + sceneLength, water);
  ribbon(group, 0x408bad, surface);
  const lakeMesh = group.children.at(-1);
  softenHaze(lakeMesh.material);
  const colors = [];
  for (let d = start; d <= start + sceneLength; d++) {
    const sun = Math.max(0, Math.sin((d - start) * 0.11)) ** 6;
    colors.push(0.42, 0.67, 0.78, 1.35 + sun, 1.17 + 0.26 * sun, 1);
  }
  lakeMesh.geometry.setAttribute(
    "color",
    new T.Float32BufferAttribute(colors, 3),
  );
  lakeMesh.material.vertexColors = true;
  const glints = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      color: 0xffdfad,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
    950,
  );
  const o = new T.Object3D();
  o.rotation.x = -Math.PI / 2;
  for (let i = 0; i < glints.count; i++) {
    const d = start + ((i * 3.713) % sceneLength);
    o.position.set(center(d) + 8 + ((i * 7.32) % 34), water + 0.02, -d);
    o.scale.set(0.3 + ((i * 0.729) % 2), 0.04 + ((i * 0.372) % 0.18), 1);
    o.updateMatrix();
    glints.setMatrixAt(i, o.matrix);
  }
  group.add(glints);
  return glints;
}
function forest(group, start, grove) {
  const trees = new T.InstancedMesh(
      new T.PlaneGeometry(),
      grove,
      sceneLength * 2,
    ),
    dots = [];
  for (let i = 0; i < trees.count; i++) {
    const d = start + i * 0.5,
      s = i % 2 ? 1 : -1,
      h = 10 + 5 * Math.sin(i * 57);
    trees.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(h * 0.52, h, 1)
        .setPosition(
          center(d) + s * (6.5 + ((i * 3.7) % 6)),
          elevation(d) + h / 2 - 0.2,
          -d,
        ),
    );
    dots.push(
      center(d) + s * (3.6 + ((i * 3.41) % 3)),
      elevation(d) + 0.6 + ((i * 1.67) % 4),
      -d,
    );
  }
  const lights = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(dots, 3),
    ),
    new T.PointsMaterial({
      color: 0xeaff77,
      size: 0.14,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  group.add(trees, lights);
  return lights;
}
export function scenery(scene, grove) {
  const sets = slots.map((start) => {
    const groups = [new T.Group(), new T.Group(), new T.Group()];
    scene.add(...groups);
    tunnel(groups[0], start);
    const glints = lake(groups[1], start);
    const lights = forest(groups[2], start, grove);
    return { groups, lights, glints, start };
  });
  const vault = new T.Group();
  const rings = tunnel(vault, portal, true);
  const dots = [];
  for (let i = 0; i < 1400; i++) {
    const d = portal + ((i * 0.618034) % 1) * sceneLength;
    const angle = 0.22 + 2.7 * ((i * 0.41421) % 1);
    dots.push(
      center(d) + 5.45 * Math.cos(angle),
      elevation(d) + 5.45 * Math.sin(angle),
      -d,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  vault.add(
    new T.Points(
      geo,
      new T.PointsMaterial({ color: 0xd6eeff, size: 0.078, toneMapped: false }),
    ),
  );
  scene.add(vault);
  const violet = new T.Color(0x493394),
    ice = new T.Color(0x92fbff);
  return (r, t, beat, reduced) => {
    vault.visible = r.d > portal - 155 && r.d < portal + sceneLength + 12;
    if (vault.visible)
      rings.forEach((m, i) =>
        m.color.copy(violet).lerp(ice, ringLight(beat, i, reduced)),
      );
    sets.forEach(({ groups, lights, glints, start }, i) => {
      groups.forEach(
        (g, k) =>
          (g.visible =
            r.course[i].kind === k &&
            start - r.d < 155 &&
            r.d - start < sceneLength + 12),
      );
      glints.position.z = reduced ? 0 : 0.13 * Math.sin(t * 0.85);
      lights.position.y = 0.22 * Math.sin(t * 1.7);
    });
  };
}

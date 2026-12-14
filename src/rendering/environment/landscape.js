import { portal } from "../../audio/pulse.js";
import { cloudbank } from "../effects/cloudbank.js";
import { inset, breach, overGap } from "../../world/edges.js";
import { terrainEvents } from "./terrain-events.js";
import { barrierScale } from "../../world/ridge.js";
import { roadside, crag, forestCards, slopeLOD, slate } from "./verge.js";
import { pavement } from "./pavement.js";
import { scenery, ribbon } from "./scenery.js";
import { slots, sceneLength } from "../../world/journey.js";
import { roadEvents } from "./event-art.js";
import { bends } from "../../gameplay/corners.js";
import { suspension } from "./bridge.js";
import { center, elevation } from "../../world/mountain.js";
import { jumps } from "../../gameplay/jumps.js";
import { collectibles } from "./collectibles.js";
import { obstacleX } from "../../world/course.js";
import * as T from "three";
import {
  path,
  split,
  obstacles,
  forks,
  branchLength,
  clamp,
} from "../../world/course.js";
let seed = 125;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function texture(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function pine(g, w, h) {
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "#42615c");
  shade.addColorStop(0.4, "#183836");
  shade.addColorStop(1, "#081923");
  g.fillStyle = g.strokeStyle = shade;
  g.fillRect(w / 2 - 3, 10, 6, h);
  for (let i = 0; i < 230; i++) {
    let y = 8 + rand() * h * 0.88,
      x = (rand() - 0.5) * w * Math.pow(y / h, 0.78),
      drop = rand() * 67;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w / 2, y);
    g.lineTo(w / 2 + x, y + drop);
    g.stroke();
    for (let j = 0; j < 38; j++) {
      let u = rand(),
        a = w / 2 + x * u,
        b = y + drop * u;
      g.beginPath();
      g.moveTo(a - 6, b);
      g.lineTo(a + rand() * 23 - 11, b + rand() * 38 - 12);
      g.lineTo(a + 6, b);
      g.fill();
    }
  }
}
function asphalt(g, w, h) {
  g.fillStyle = "#314254";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 32000; i++) {
    let x = rand() * w,
      y = rand() * h;
    g.fillStyle = rand() > 0.38 ? "#14253842" : "#aec4d72a";
    g.fillRect(x, y, rand() * 18, rand() * 4);
  }
  // Taper the dirt at the road edges and darken the tyre tracks.
  for (const side of [0, w]) {
    const edge = g.createLinearGradient(side, 0, side === 0 ? 85 : w - 85, 0);
    edge.addColorStop(0, "#191d21cf");
    edge.addColorStop(1, "#15151b00");
    g.fillStyle = edge;
    g.fillRect(0, 0, w, h);
  }
  for (let x = w / 8; x < w; x += w / 4) {
    const stripe = g.createLinearGradient(x - 55, 0, x + 55, 0);
    stripe.addColorStop(0, "#0d162200");
    stripe.addColorStop(0.5, "#09132750");
    stripe.addColorStop(1, "#0d162200");
    g.fillStyle = stripe;
    g.fillRect(x - 55, 0, 110, h);
  }
  g.strokeStyle = "#091520aa";
  g.lineWidth = 1.6;
  for (let j = 0; j < 6; j++) {
    g.beginPath();
    for (let k = 0; k < 14; k++)
      g.lineTo(
        (j * 127 + 41 + k * 4 + Math.sin(k * 14) * 7) % 820,
        j * 109 + 8 * k + Math.cos(k * 11) * 5,
      );
    g.stroke();
  }
  for (let x of [38, w - 38]) {
    g.fillStyle = "#c8cec6";
    g.fillRect(x - 4, 0, 8, h);
  }
  g.fillStyle = "#ffe4aa";
  g.fillRect(w / 2 - 5, 0, 10, h * 0.42);
  for (let i = 0; i < 700; i++)
    ((g.fillStyle = "#31425469"),
      g.fillRect(
        [38, w - 38, w / 2][i % 3] + Math.sin(i) * 5,
        (i * 43) % h,
        1 + (i % 3),
        2 + (i % 9),
      ));
  for (let i = 0; i < 170000; i++) {
    g.fillStyle = rand() > 0.5 ? "#ffffff2a" : "#05101c60";
    g.fillRect(rand() * w, rand() * h, 2, 2);
  }
}
const glow = texture(128, 128, (g) => {
  const a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  a.addColorStop(0, "#fff");
  a.addColorStop(0.12, "#ffbd76a0");
  a.addColorStop(0.4, "#ff952537");
  a.addColorStop(1, "#fa903000");
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
});
export function halo(parent, x, y, z, w, h, color = 0xffffff) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      toneMapped: false,
      map: glow,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, 1);
  parent.add(m);
  return m;
}
export function landscape(scene) {
  const basic = (props) =>
    new T.MeshBasicMaterial({ toneMapped: false, ...props });
  const road = texture(768, 768, asphalt);
  road.wrapT = T.RepeatWrapping;
  const { mat: asphaltMat, update: wetRoad } = pavement(road);
  const box = new T.BoxGeometry();
  function block(parent, color, x, y, z, w, h, d) {
    let m = new T.Mesh(box, basic({ color }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const grove = basic({
    map: texture(384, 768, pine),
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
  const grass = basic({
    map: texture(512, 128, (g, w, h) => {
      const tips = g.createLinearGradient(0, 0, 0, h);
      tips.addColorStop(0, "#908559");
      tips.addColorStop(0.55, "#405444");
      tips.addColorStop(1, "#243a31");
      g.fillStyle = tips;
      for (let i = 0; i < 850; i++) {
        let x = rand() * w;
        g.beginPath();
        g.moveTo(x - 1, h);
        g.lineTo(x + rand() * 35 - 18, h - rand() * h);
        g.lineTo(x + 1.5, h);
        g.fill();
      }
    }),
    side: T.DoubleSide,
    alphaTest: 0.4,
  });
  const chunks = [],
    rotors = [];
  const ground = texture(512, 512, (g, w, h) => {
    g.fillStyle = "#203739";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 32000; i++) {
      g.fillStyle = i % 2 ? "#0c192955" : "#88977033";
      g.fillRect(rand() * w, rand() * h, rand() * 10, rand() * 5);
    }
  });
  ground.wrapS = ground.wrapT = T.RepeatWrapping;
  ground.repeat.set(13, 1);
  ground.anisotropy = 4;
  const earth = basic({ map: ground });
  // Silhouettes along the open, wind-facing bank.
  for (let d = 646; d < 990; d += 56) {
    const mast = new T.Group(),
      hub = new T.Group();
    mast.position.set(center(d) + 19 + 7 * Math.sin(d), elevation(d), -d);
    mast.rotation.y = -0.4;
    const paint = basic({ color: 0x627381 });
    const pole = new T.Mesh(new T.CylinderGeometry(0.21, 0.51, 16, 8), paint);
    pole.position.y = 8;
    mast.add(pole);
    hub.position.set(0, 16, 0.62);
    mast.add(hub);
    block(mast, 0x526577, 0, 16, 0, 0.7, 0.66, 1);
    for (let i = 0; i < 3; i++) {
      const blade = new T.Mesh(
        new T.CylinderGeometry(0.035, 0.29, 7, 6),
        paint,
      );
      blade.geometry.translate(0, 3.5, 0);
      blade.rotation.z = (i * 2 * Math.PI) / 3;
      hub.add(blade);
    }
    scene.add(mast);
    rotors.push({ mast, hub, d });
  }
  const span = suspension();
  // The road shelf narrows into the clouds on both sides. Use the same
  // surface for trees and terrain, leaving space for both fork lanes.
  const shoulder = (d, x) =>
    Math.max(0, Math.abs(x) - 12 - split(d)) *
    (0.85 +
      0.21 * Math.sin(0.22 * x + 0.08 * d) +
      0.14 * Math.cos(0.31 * x - 0.12 * d));
  const mountainside = new T.MeshBasicMaterial({
    map: ground,
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
  });
  function hillside(group, start) {
    const v = [],
      uv = [],
      colors = [],
      indices = [];
    const approach =
      start === 1120 ||
      start === 1560 ||
      start === 2160 ||
      start === 2400 ||
      start === 2880 ||
      start === 3160;
    for (let j = approach ? -40 : 0; j <= 40; j += 2) {
      const d = start + Math.max(j, 0);
      for (let x = -80; x <= 80; x += 2) {
        const drop =
          shoulder(d, x) +
          Math.max(0, -j) *
            (0.98 + 0.24 * Math.sin(x * 0.25) + 0.15 * Math.sin(x * 0.57));
        const i = v.length / 3;
        v.push(center(d) + x, elevation(d) - 0.06 - drop, -start - j);
        const tint =
          0.92 +
          0.13 * Math.sin(0.36 * x + 0.18 * d) +
          0.09 * Math.cos(0.52 * d - 0.4 * x);
        colors.push(
          tint,
          tint,
          tint + 0.06,
          clamp((42 - drop) / 24) * clamp((40 + j) / 14),
        );
        uv.push((x + 80) / 160, (start + j) / 9);
        if (i >= 81 && x > -80)
          indices.push(i - 82, i - 81, i - 1, i - 1, i - 81, i);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    const slope = new T.Mesh(geo, mountainside);
    const far = slopeLOD(geo);
    group.userData.slope = (near) => {
      slope.geometry = near ? geo : far;
    };
    group.add(slope);
  }
  const deck = basic({ color: 0x293643, side: T.DoubleSide }),
    guide = basic({ color: 0x8cfaff });
  const plant = roadside(shoulder),
    stone = crag(),
    coarse = crag(1),
    cards = forestCards(),
    sheet = new T.PlaneGeometry(),
    rock = new T.MeshStandardMaterial({
      map: texture(256, 512, slate),
      vertexColors: true,
      flatShading: true,
    });
  const junctions = [];
  const shore = [],
    drawScenery = scenery(scene, grove);
  // Colour begins before the decision line. Continue it along the outside
  // edge until the two roads share a centre again.
  const arch = new T.TorusGeometry(5.1, 0.085, 6, 32, Math.PI);
  const archLight = basic({ color: 0x68ffed });
  const post = new T.PlaneGeometry();
  for (const f of forks) {
    const junction = new T.Group();
    scene.add(junction);
    for (const lane of [-1, 1]) {
      const paint = lane < 0 ? 0xffbf54 : 0x49eede;
      const rows = [];
      for (let d = f - 56; d <= f + branchLength; d++) {
        for (const edge of [-1, 1])
          rows.push(
            path(d, lane) + lane * 3.78 + 0.085 * edge,
            elevation(d) + 0.016,
            -d,
          );
      }
      ribbon(junction, paint, rows);
      // Road arrows lean into the turn before the player commits.
      for (let d = f - 36; d < f; d += 12) {
        const x = center(d) + lane * 1.9;
        for (const side of [-1, 1]) {
          const points = [];
          for (let i = 0; i <= 3; i++)
            for (const edge of [-1, 1])
              points.push(
                x +
                  lane * 0.25 * i +
                  side * 0.31 * (3 - i) +
                  edge * 0.17 +
                  center(d + i) -
                  center(d),
                elevation(d + i) + 0.025,
                -d - i,
              );
          ribbon(junction, paint, points);
        }
      }
    }
    const pines = new T.InstancedMesh(post, grove, 96);
    for (let i = 0; i < pines.count; i++) {
      const d = f + 40 + i * 1.35,
        h = 7 + 5 * Math.sin(i * 23) ** 2;
      pines.setMatrixAt(
        i,
        new T.Matrix4()
          .makeScale(0.48 * h, h, 1)
          .setPosition(
            path(d, -1) + (i % 2 ? 1 : -1) * (7.8 + (i % 4)),
            elevation(d) + h / 2 - 0.18,
            -d,
          ),
      );
    }
    junction.add(pines);
    for (let j = 0; j < 9; j++) {
      const d = f + 47 + j * 14;
      const hoop = new T.Mesh(arch, archLight);
      hoop.position.set(path(d, 1), elevation(d), -d);
      junction.add(hoop);
    }
    junctions.push([junction, f]);
  }
  const reflectors = new T.PointsMaterial({
    map: glow,
    size: 0.96,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  for (let start = -40; start < 3700; start += 40) {
    let group = new T.Group();

    scene.add(group);
    const lights = [],
      groves = [];
    // Only the terrain, pavement and forest outline extend past the play field.
    const horizon = new T.Group();
    scene.add(horizon);
    chunks.push([group, start, groves, horizon]);
    const region = slots.findIndex(
      (d) => start >= d && start < d + sceneLength,
    );
    function strip(side, width, y, mat, offset = 0, height = 0) {
      const v = [],
        uv = [],
        indices = [];
      for (let j = 0; j <= 40; j++) {
        const d = start + j,
          x = path(d, side) + offset;
        const base = elevation(d) + y;
        const left =
          overGap(d) && !offset ? width / 2 + breach.lip : inset(d, -1);
        const outer = offset < 0 ? left : 0;
        v.push(
          x - width / 2 + (offset ? outer : left),
          base,
          -d,
          x + width / 2 + outer,
          base + height,
          -d,
        );
        uv.push(0, d / 9, 1, d / 9);
        const i = j * 2;
        if (j) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices);
      if (mat === asphaltMat) {
        const values = [];
        for (let j = 0; j <= 40; j++) {
          const pools = [1, -1].map((s) => {
            if (
              bridge ||
              cliff ||
              region >= 0 ||
              (start >= portal && start < portal + sceneLength) ||
              start >= 3280
            )
              return 0;
            const dx = path(start + j, side) - path(start + j, s);
            return Math.exp(
              -(((j - (s === 1 ? 12 : 32)) / 6) ** 2) - (dx * dx) / 24,
            );
          });
          values.push(...pools, ...pools);
        }
        geo.setAttribute("lamps", new T.Float32BufferAttribute(values, 2));
      }
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, mat);
      const surface =
        mat === earth || mat === asphaltMat || (mat === deck && width > 8);
      (surface ? horizon : group).add(mesh);
      return mesh;
    }

    const bridge =
        (start >= 960 && start < 1120) ||
        (start >= 1920 && start < 2160) ||
        (start >= 2640 && start < 2880),
      cliff =
        (start >= 1360 && start < 1560) ||
        (start >= 2240 && start < 2400) ||
        (start >= 2960 && start < 3160);

    if (bridge || start === 1120 || start === 2160 || start === 2880)
      span(group, start, halo);
    if (bridge || cliff) {
      if (overGap(start + 26)) {
        for (let d = breach.start; d <= breach.end; d++)
          block(
            group,
            d % 2 ? 0xff721e : 0xffe79a,
            center(d) + breach.lip,
            elevation(d) + 0.04,
            -d,
            0.16,
            0.07,
            1,
          );
        for (const d of [breach.start - 1, breach.end])
          for (let i = 0; i < 8; i++)
            block(
              group,
              i % 2 ? 0xff8320 : 0x182538,
              center(d) - 0.82 - 0.42 * i,
              elevation(d) + 0.05,
              -d,
              0.42,
              0.08,
              0.37,
            );
      }
      strip(0, 9.6, -0.03, deck);
      for (const side of [-1, 1]) {
        strip(0, 0.12, -0.85, deck, side * 4.74, 0.84);
        strip(0, 0.09, 0.62, guide, side * 4.26);
      }
      if (cliff) {
        const ridge = new T.InstancedMesh(stone, rock, 16);
        const obj = new T.Object3D();
        for (let i = 0; i < 16; i++) {
          const d = start + 2.5 * i;
          obj.position.set(center(d) - 11, elevation(d) - 3, -d);
          obj.scale.set(4.6, 9 + 5 * Math.sin(d * 0.076), 4.5);
          obj.rotation.y = d;
          obj.updateMatrix();
          ridge.setMatrixAt(i, obj.matrix);
        }
        ridge.userData.detail = (near) => {
          ridge.geometry = near ? stone : coarse;
        };
        groves.push(ridge);
        group.add(ridge);
      }
    } else {
      if (start >= 1120) hillside(horizon, start);
      else if (region >= 0) {
        strip(0, 85, -0.06, earth, -37.5);
        shore.push([region, strip(0, 75, -0.06, earth, 42.5)]);
      } else strip(0, 160, -0.06, earth);
    }
    for (let s of [-1, 1]) {
      if (s === 1 || split(start) > 0 || split(start + 40) > 0)
        strip(s, 8, s * 0.002, asphaltMat);
      const foliage = (count, mat, blade) => {
        const m = new T.InstancedMesh(blade ? sheet : cards, mat, count);
        if (!blade) {
          m.userData.detail = (near) => {
            m.geometry = near ? cards : sheet;
          };
          groves.push(m);
        }
        for (let i = 0; i < count; i++) {
          const d = start + rand() * 40,
            dist = blade ? 4.25 + rand() * 6 : 13 + rand() * 41;
          let h = blade
            ? 0.14 + rand() * 0.46
            : (4 + rand() * 14) *
              (d < 150
                ? 0.35
                : d > 3370
                  ? 0.09
                  : d > 610 && d < 970 && s > 0
                    ? 0.12
                    : 0.73);
          const width = blade ? 1.1 : h * (0.39 + 0.08 * Math.sin(d));
          const matrix = new T.Matrix4().makeScale(width, h, width);
          if (!blade)
            m.setColorAt(
              i,
              new T.Color().setScalar(0.72 + 0.54 * Math.cos(3 * d) ** 2),
            );
          matrix.setPosition(
            path(d, s) + s * dist,
            elevation(d) +
              h / 2 -
              0.11 -
              (start >= 1120 ? shoulder(d, split(d) + dist) : 0),
            -d,
          );
          m.setMatrixAt(i, matrix);
        }
        (blade ? group : horizon).add(m);
        if (region >= 0 && s === 1) shore.push([region, m]);
      };
      if (!bridge && !cliff) {
        foliage(48, grove, false);
        foliage(55, grass, true);
        const trees = plant(start, s);
        groves.push(trees);
        group.add(trees);
        if (region >= 0 && s === 1) shore.push([region, trees]);
      }
      strip(s, 0.14, 0.59, basic({ color: 0x455260 }), s * 4.26);
      strip(
        s,
        0.16,
        0.45,
        basic({ color: 0x26323a, side: T.DoubleSide }),
        s * 4.26,
        0.15,
      );
      for (let j = 0; j < 40; j += 5) {
        let d = start + j,
          x = path(d, s) + (4.3 - inset(d, s)) * s;
        block(group, 0x25303a, x, elevation(d) + 0.31, -d, 0.13, 0.77, 0.14);
        block(
          group,
          inset(d, s) > 0 ? 0xff5223 : 0xffcf80,
          x,
          elevation(d) + 0.655,
          -d + 0.08,
          0.115,
          0.09,
          0.02,
        );
        if (j % 10 === 0) lights.push(x, elevation(d) + 0.66, -d + 0.11);
      }
      if (
        bridge ||
        cliff ||
        region >= 0 ||
        (start >= portal && start < portal + sceneLength) ||
        start >= 3280
      )
        continue;
      let d = start + (s === 1 ? 12 : 32),
        x = path(d, s) + s * 4.8;
      block(group, 0x1b2731, x, elevation(d) + 2.9, -d, 0.094, 5.85, 0.094);
      block(
        group,
        0x1a2935,
        x - s * 0.74,
        elevation(d) + 5.83,
        -d,
        1.56,
        0.09,
        0.11,
      );
      block(
        group,
        0xffe3b4,
        x - s * 1.32,
        elevation(d) + 5.76,
        -d,
        0.62,
        0.08,
        0.24,
      );
      halo(group, x - s * 1.32, elevation(d) + 5.71, -d, 4, 3.6);
      halo(group, x - s * 1.32, elevation(d) + 5.68, -d, 1.4, 0.5);
    }

    const markers = new T.BufferGeometry();
    markers.setAttribute("position", new T.Float32BufferAttribute(lights, 3));
    group.add(new T.Points(markers, reflectors));
  }
  // Retroreflective chevrons stand outside the playable road.
  const sign = texture(128, 128, (g, w, h) => {
    g.fillStyle = "#ffcc5c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#152137";
    g.fillRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#ffdc73";
    g.beginPath();
    g.moveTo(24, 16);
    g.lineTo(65, 16);
    g.lineTo(107, 64);
    g.lineTo(65, 112);
    g.lineTo(24, 112);
    g.lineTo(66, 64);
    g.fill();
  });
  const board = new T.PlaneGeometry(1.05, 1.05);
  const reflector = basic({ map: sign });
  for (const { at, side } of bends) {
    for (const offset of [-12, 0, 12]) {
      const d = at + offset,
        x = center(d) - side * 4.34;
      const [group] = chunks.find(([, start]) => start <= d && d < start + 40);
      block(group, 0x34435a, x, elevation(d) + 0.96, -d, 0.08, 0.85, 0.08);
      const marker = new T.Mesh(board, reflector);
      marker.position.set(x, elevation(d) + 1.52, -d);
      marker.scale.x = side;
      marker.rotation.y = Math.atan(
        (center(d - 18) - center(d) + side * 4.34) / 18,
      );
      group.add(marker);
    }
  }
  // The high pass becomes a ribbon of lit steel arches.
  const steel = basic({ color: 0x223147 }),
    cyan = basic({ color: 0x83e8fd });
  const rib = new T.TorusGeometry(5.6, 0.185, 6, 32, Math.PI);
  const trim = new T.TorusGeometry(5.42, 0.044, 6, 32, Math.PI);
  for (const [group, start] of chunks) {
    if (start !== 920 && start !== 1880 && start !== 2160 && start !== 2600)
      continue;
    for (let j = 0; j < 40; j += 10) {
      const d = start + j;
      for (const [geometry, material] of [
        [rib, steel],
        [trim, cyan],
      ]) {
        const m = new T.Mesh(geometry, material);
        m.position.set(center(d), elevation(d), -d);
        group.add(m);
      }
      halo(group, center(d), elevation(d) + 5.38, -d + 0.1, 2.4, 1.1, 0x62e9ff);
    }
  }
  let padsLayout;
  const pads = [];
  for (const { at, x, lane = 1, pair } of jumps) {
    const [parent] = chunks.find(([, start]) => at >= start && at < start + 40);
    const yaw = -Math.atan((path(at, lane) - path(at - 6, lane)) / 6);
    const pad = new T.Group();
    pad.position.set(path(at - 3, lane) + x, elevation(at - 3) + 0.045, 3 - at);
    // Shear the whole launch marking onto the sloping road, including its borders.
    pad.matrixAutoUpdate = false;
    pad.matrix.set(
      1,
      0,
      Math.tan(yaw),
      pad.position.x,
      0,
      1,
      (elevation(at - 6) - elevation(at)) / 6,
      pad.position.y,
      0,
      0,
      1,
      pad.position.z,
      0,
      0,
      0,
      1,
    );
    pads.push(pad);
    parent.add(pad);
    block(pad, 0x392a50, 0, 0, 0, 2.48, 0.04, 6);
    for (const side of [-1, 1]) {
      block(
        pad,
        pair === 2 ? 0x70fff5 : 0xffb445,
        side * 1.21,
        0.035,
        0,
        0.08,
        0.02,
        6,
      );
      for (let i = -2; i <= 2; i += 2) {
        block(
          pad,
          0xffde83,
          side * 0.48,
          0.043,
          i,
          1.16,
          0.025,
          0.36,
        ).rotation.y = -side * 0.57;
      }
      halo(pad, side * 1.21, 0.1, -2.9, 1.3, 1.3);
    }
  }
  // All unlit roadside boxes share a geometry. Batch per chunk to retain culling.
  const neutral = basic({ color: 0xffffff });
  for (const [group] of chunks) {
    const blocks = group.children.filter((m) => m.geometry === box);
    const batch = new T.InstancedMesh(box, neutral, blocks.length);
    blocks.forEach((m, i) => {
      m.updateMatrix();
      batch.setMatrixAt(i, m.matrix);
      batch.setColorAt(i, m.material.color);
      group.remove(m);
      m.material.dispose();
    });
    group.add(batch);
  }
  const clouds = cloudbank(scene, texture);
  const hazardsView = terrainEvents(scene);
  const drawEvents = roadEvents(scene, halo);
  const drawRewards = collectibles(scene, halo);
  const caution = basic({
    map: texture(256, 220, (c, w, h) => {
      c.fillStyle = "#171e29";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#ffb323";
      c.lineWidth = 20;
      for (let x = -32; x < w + 60; x += 43)
        for (const y of [0, 176]) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - 26, y + 44);
          c.stroke();
        }
      c.fillStyle = "#ff4823";
      c.beginPath();
      c.moveTo(128, 49);
      c.lineTo(204, 172);
      c.lineTo(52, 172);
      c.fill();
      c.fillStyle = "#fff7da";
      c.beginPath();
      c.moveTo(128, 69);
      c.lineTo(184, 161);
      c.lineTo(72, 161);
      c.fill();
      c.fillStyle = "#291720";
      c.fillRect(121, 99, 14, 34);
      c.fillRect(121, 140, 14, 13);
    }),
  });
  const face = new T.PlaneGeometry(1.75, 1.5);
  const items = obstacles.map(([at, , odd, lane], index) => {
    const group = new T.Group();
    group.userData.target = at;
    group.scale.x = barrierScale(at);
    scene.add(group);
    if (odd) {
      const notice = new T.Mesh(face, caution);
      notice.position.set(0, 1.07, 0.12);
      group.add(notice);
      block(group, 0x192334, 0, 1.07, 0, 1.8, 1.56, 0.21);
      for (const side of [-1, 1]) {
        block(group, 0x151923, side * 0.65, 0.17, 0, 0.37, 0.34, 0.58);
        block(group, 0xff4f12, side * 0.7, 1.93, 0, 0.22, 0.18, 0.2);
        halo(group, side * 0.7, 1.96, 0.13, 1.7, 1.7, 0xff4d21);
      }
    } else {
      for (let s of [-1, 1])
        block(group, 0x24262a, s * 0.87, 0.55, 0, 0.116, 1.1, 0.17);
      for (let i = -4; i <= 4; i++)
        block(
          group,
          i % 2 ? 0xffffff : 0xff451a,
          i * 0.29,
          0.79,
          0,
          0.291,
          0.42,
          0.18,
        );
      for (let s of [-1, 1]) halo(group, s, 1.1, 0, 1.7, 1.7);
    }
    return { at, index, group, odd, lane };
  });
  return (r, t, rain, bike, night, beat, reduced, distance) => {
    wetRoad(rain, bike, night);
    drawEvents(r);
    hazardsView(r);
    clouds(r.d);
    for (const [group, f] of junctions)
      group.visible = r.d > f - 210 && r.d < f + branchLength + 12;
    drawScenery(r, t, beat, reduced);
    for (const [i, m] of shore) m.visible = r.course[i].kind !== 1;
    drawRewards(r, t);
    for (const { mast, hub, d } of rotors) {
      mast.visible = d > r.d - 10 && d < r.d + 155;
      hub.rotation.z = t * 0.45 + d;
    }
    for (const [g, d, groves, horizon] of chunks) {
      horizon.visible = d >= r.d - 50 && d < r.d + distance;
      g.visible = d >= r.d - 50 && d < r.d + 160;
      if (horizon.visible) {
        const near = d - r.d < 75;
        horizon.userData.slope?.(near);
        for (const grove of groves) grove.userData.detail(near);
      }
    }
    if (padsLayout !== r.pads) {
      padsLayout = r.pads;
      padsLayout.forEach(({ at, x, lane = 1 }, i) => {
        pads[i].matrix.elements[12] = path(at - 3, lane) + x;
        pads[i].matrixWorldNeedsUpdate = true;
      });
    }
    for (const { at, index, group, odd, lane } of items) {
      group.visible = at > r.d - 2 && at < r.d + 140;
      if (!group.visible) continue;
      const side = lane || 1;
      group.position.set(
        path(at, side) + obstacleX(r.hazards[index], r.elapsed),
        elevation(at),
        -at,
      );
      if (odd)
        for (const lamp of group.children)
          if (lamp.isSprite)
            lamp.material.opacity = 0.7 + 0.3 * Math.sin(5 * t);
    }
  };
}

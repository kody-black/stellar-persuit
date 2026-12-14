import { meteorTail } from "./character/tail.js";
import { wildlife } from "./environment/wildlife.js";
import { lighting } from "./effects/lighting.js";
import * as T from "three";
import { cyclist } from "./character/rider.js";
import { landscape, halo } from "./environment/landscape.js";
export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.05, 280);
  const mist = new T.FogExp2(0x819daf, 0.017);
  scene.fog = mist;
  const sun = new T.DirectionalLight(0xffd0a0, 3),
    skyLight = new T.HemisphereLight(0xe0f5ff, 0x8596bb, 1.85);
  sun.position.set(3, 2, -10);
  scene.add(sun, skyLight);
  const drawTerrain = landscape(scene),
    { bike, pedal } = cyclist();
  scene.add(bike);
  const tail = meteorTail(scene);
  const sceneryEvents = wildlife(scene);
  const light = new T.PointLight(0xff3215, 1, 2);
  bike.add(light);
  light.position.set(0, 0.58, 0.63);
  halo(bike, 0, 0.83, 0.36, 0.68, 0.46, 0xff3512);
  const contact = document.createElement("canvas");
  contact.width = 128;
  contact.height = 256;
  const brush = contact.getContext("2d");
  for (const [y, w, h] of [
    [128, 62, 126],
    [76, 20, 47],
    [180, 20, 47],
  ]) {
    brush.save();
    brush.translate(64, y);
    brush.scale(w, h);
    const falloff = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    falloff.addColorStop(0, "#030818");
    falloff.addColorStop(1, "#03081800");
    brush.fillStyle = falloff;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.42, 2.7),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(contact),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  renderer.toneMapping = T.AgXToneMapping;
  const illuminate = lighting({ mist, sun, skyLight, renderer });
  return {
    renderer,
    scene,
    camera,
    drawTerrain,
    bike,
    pedal,
    tail,
    sceneryEvents,
    shadow,
    illuminate,
  };
}

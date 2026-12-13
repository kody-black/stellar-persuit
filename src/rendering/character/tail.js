import * as T from "three";
import { clamp, path, route } from "../../world/course.js";
import { elevation, grade } from "../../world/mountain.js";
import { quiet } from "../../world/route-length.js";
import { duration } from "../../gameplay/rewards.js";

// The ribbon uses one draw call. UV.x runs across the wake, UV.y ages with
// distance, so the glints travel with the light instead of sticking to the HUD.
const fragmentShader = `
varying vec2 vUv;
uniform float phase, power;
float hash(vec2 p){return fract(sin(dot(p,vec2(17.13,71.51)))*4375.32);}
void main(){
 float u=vUv.y, x=vUv.x;
 float wave=sin(u*8.-phase*1.6)*u;
 float core=abs(x-.045*wave);
 vec3 tint=mix(vec3(1.,.61,.22),vec3(.35,.83,1.),smoothstep(.025,.43,u));
 tint=mix(tint,vec3(.5,.28,1.),smoothstep(.35,.82,u));
 float fall=1.-smoothstep(.04,1.,u);
 float halo=exp(-core*7.);
 float thread=exp(-core*42.);
 vec3 color=(tint*(.65*halo+.5*thread)+vec3(1.,.88,.67)*thread)*fall;
 float veil=abs(abs(x+.06*wave)-(.075+.16*u+.045*sin(phase+u*6.)));
 color+=tint*.32*exp(-veil*32.)*fall;
 vec2 grid=vec2(x*6.,u*12.-phase*2.);
 vec2 id=floor(grid);
 float seed=hash(id);
 vec2 q=abs(fract(grid)-.22-.56*vec2(seed,hash(id+7.)));
 float spark=exp(-length(q*vec2(20.,11.)))+.3*exp(-length(q*vec2(7.,52.)));
 color+=mix(vec3(.47,.78,1.),vec3(1.,.72,.3),seed)*spark*step(.61,seed)*2.6*
   smoothstep(.01,.15,u)*(1.-smoothstep(.58,1.,u))*(1.-smoothstep(.55,.98,abs(x)));
 gl_FragColor=vec4(color,power*smoothstep(0.,.055,u));
}`;

const segments = 24,
  length = 3.8;
export function meteorTail(scene) {
  const geometry = new T.PlaneGeometry(1, 1, 1, segments);
  const pos = geometry.attributes.position,
    uv = geometry.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i <= segments; i++) {
    uv.setXY(i * 2, -1, i / segments);
    uv.setXY(i * 2 + 1, 1, i / segments);
  }
  const uniforms = { phase: { value: 0 }, power: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);

  // Record at physics steps, including frames skipped by a slow display.
  const points = Array.from({ length: 32 }, () => new T.Vector3());
  const distances = new Float64Array(points.length);
  let head = 0,
    count = 0,
    ride;
  const back = (i) => (head - i + points.length) % points.length;
  function sample(r, reduced) {
    if (
      ride !== r ||
      !r.meteor ||
      reduced ||
      r.d >= quiet ||
      r.d < distances[head]
    )
      count = 0;
    ride = r;
    if (!r.meteor || reduced || r.d >= quiet) return;
    if (count && r.d - distances[head] < 0.15) return;
    head = (head + 1) % points.length;
    count = Math.min(count + 1, points.length);
    const d = r.d,
      side = r.choices[route(d)] || 0;
    // Back of the tyre, behind the spokes. Keep it above the road on landing.
    const yaw =
      Math.atan((path(d + 1, side) - path(d - 1, side)) * 0.5) + 0.15 * r.lean;
    const offset = 0.83 * Math.cos(yaw);
    points[head].set(
      path(d, side) + r.x - 0.83 * Math.sin(yaw),
      elevation(d) +
        r.height +
        Math.max(0.12, 0.33 - grade(d) * offset - r.vertical * 0.031),
      -d + offset,
    );
    distances[head] = d;
  }
  const center = new T.Vector3();
  function draw(r, reduced) {
    mesh.visible =
      ride === r && count > 1 && r.meteor > 0 && !reduced && r.d < quiet;
    if (!mesh.visible) return;
    const reach = Math.min(
      length,
      distances[head] - distances[back(count - 1)],
    );
    let k = 1;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments,
        d = distances[head] - reach * u;
      while (k < count - 1 && distances[back(k)] > d) k++;
      const a = back(k - 1),
        b = back(k);
      center.lerpVectors(
        points[a],
        points[b],
        (distances[a] - d) / (distances[a] - distances[b]),
      );
      const width = 0.25 + 0.86 * u;
      pos.setXYZ(i * 2, center.x - width, center.y, center.z);
      pos.setXYZ(i * 2 + 1, center.x + width, center.y, center.z);
    }
    pos.needsUpdate = true;
    uniforms.phase.value = r.elapsed * 3;
    uniforms.power.value = Math.min(
      1,
      (duration - r.meteor) * 5,
      r.meteor * 2,
      clamp((quiet - r.d) / 45),
    );
  }
  return { sample, draw };
}

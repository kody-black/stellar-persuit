import * as T from "three";
// The same grain drives surface relief and the broken highlights in wet ruts.
export function pavement(road) {
  const size = 384,
    data = new Uint8Array(size * size);
  let seed = 953;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = (y / size) * Math.PI * 2;
      const track = Math.sin(u * 4 * Math.PI) ** 6;
      const pools =
        Math.sin(36 * u + Math.sin(v * 3)) +
        0.53 * Math.cos(6 * v + 11 * u) +
        0.31 * Math.sin(83 * u + 2 * Math.sin(v * 7));
      seed = (seed * 16807) % 2147483647;
      data[y * size + x] = Math.min(
        255,
        20 + (seed % 52) + 52 * track + 120 * Math.max(0, pools - 0.46),
      );
    }
  const map = new T.DataTexture(data, size, size, T.RedFormat);
  map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = road.anisotropy = 4;
  map.needsUpdate = true;
  const mat = new T.MeshPhongMaterial({
    map: road,
    bumpMap: map,
    bumpScale: 0.004,
    specularMap: map,
  });
  const dry = new T.Color(0x756f68),
    wet = new T.Color(0xfbf9ff);
  const beam = { value: new T.Vector4() };
  const water = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wetness = water;
    shader.uniforms.beam = beam;
    shader.vertexShader =
      "attribute vec2 lamps; varying vec2 pool; varying vec2 roadPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      pool=lamps;
      roadPoint=position.xz;
    `,
      );
    shader.fragmentShader =
      "varying vec2 pool; varying vec2 roadPoint; uniform vec4 beam; uniform float wetness;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 float grazing=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);

 float ahead=-roadPoint.y-beam.y;
 float lateral=roadPoint.x-beam.x-ahead*beam.z;
 float spread=max(.35,1.25+.18*ahead);
 float cone=smoothstep(.5,4.,ahead)*(1.-smoothstep(6.,20.,ahead))*exp(-2.*lateral*lateral/(spread*spread));
 float lane=vMapUv.x*8.-4.;
 float amber=dot(pool,exp(-.11*pow(abs(vec2(lane-3.4,lane+3.4)),vec2(2.))));
 vec3 surface=.15+diffuseColor.rgb*4.+specularStrength*.28;
 outgoingLight+=surface*(amber*vec3(.24,.134,.05)+beam.w*cone*vec3(.19,.265,.34));
 // Rain collects unevenly along the road. Keep the highlights fixed in world space.
 float patchNoise=sin(roadPoint.y*.93+lane*2.)+.65*sin(roadPoint.y*2.17-lane*3.);
 float film=wetness*grazing*specularStrength*(.36+1.15*smoothstep(-.6,1.,patchNoise));
 outgoingLight+=film*(vec3(.17,.26,.4)+amber*vec3(.48,.25,.09));
 float verge=smoothstep(3.25,4.,abs(lane));
 float post=abs(fract(roadPoint.y*.2+.5)-.5);
 outgoingLight*=1.-verge*(.24+.26*(1.-smoothstep(.01,.08,post)));
 #include <opaque_fragment>`,
      );
  };
  function update(rain, bike, night) {
    beam.value.set(
      bike.position.x,
      -bike.position.z,
      -Math.tan(bike.rotation.y),
      0.06 + 0.94 * night + 0.16 * rain,
    );
    water.value = rain;
    mat.specular.copy(dry).lerp(wet, rain);
    mat.shininess = 22 + 56 * rain;
    mat.color.setScalar(1 - 0.37 * rain);
  }
  return { mat, update };
}

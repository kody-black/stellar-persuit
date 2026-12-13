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
  const water = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wetness = water;
    shader.fragmentShader =
      "uniform float wetness;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 float grazing=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight+=wetness*grazing*specularStrength*vec3(.14,.21,.31);
 #include <opaque_fragment>`,
      );
  };
  function update(rain) {
    water.value = rain;
    mat.specular.copy(dry).lerp(wet, rain);
    mat.shininess = 22 + 56 * rain;
    mat.color.setScalar(1 - 0.37 * rain);
  }
  return { mat, update };
}

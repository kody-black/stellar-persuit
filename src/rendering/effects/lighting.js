import { portal } from "../../audio/pulse.js";
import { sceneLength } from "../../world/journey.js";
import { Color, MathUtils } from "three";
const { smoothstep } = MathUtils;
export function lighting({ mist, sun, skyLight, renderer }) {
  const [day, amber, moon, cloud, evening, stars, ground, tunnel, blue, rose] =
    [
      0xd3e7ff, 0xffb268, 0xa8c8ff, 0x94aec4, 0xffbb8b, 0x375383, 0x5b646e,
      0x467ba2, 0x5986cb, 0xfbb28e,
    ].map((c) => new Color(c));
  return (r, d, night, rain, density) => {
    const start =
      d >= portal - 16 ? portal : r.course.find((s) => s.kind === 0).start;
    const shade =
      smoothstep(d, start - 8, start + 8) *
      (1 - smoothstep(d, start + sceneLength - 11, start + sceneLength + 6));
    const warmth = smoothstep(d, 100, 490) * (1 - night) * (1 - 0.7 * rain);
    mist.density = density + 0.004 * shade;
    mist.color
      .copy(cloud)
      .lerp(evening, 0.78 * warmth)
      .lerp(blue, smoothstep(d, 770, 1050))
      .lerp(
        blue,
        Math.min(0.64, Math.max(0, (density - 0.012) * 90)) * (1 - rain),
      )
      .lerp(stars, night)
      .lerp(tunnel, shade * 0.85);
    skyLight.color
      .copy(day)
      .lerp(blue, night * 0.64)
      .lerp(tunnel, shade * 0.52);
    skyLight.groundColor
      .copy(ground)
      .lerp(rose, warmth * 0.42)
      .lerp(stars, night);
    skyLight.intensity = 1.86 - night * 0.42 + shade * 0.28;
    sun.color.copy(day).lerp(amber, warmth).lerp(moon, night);
    sun.intensity = (2.2 + 2.4 * warmth - 0.6 * night) * (1 - 0.8 * shade);
    sun.position.set(4 - 9 * night, 3.6 - 1.6 * warmth, -8);
    renderer.toneMappingExposure = 1.06 + shade * 0.18;
  };
}

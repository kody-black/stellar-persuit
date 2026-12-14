// FogExp2 transmittance = exp(-(density * distance)^2). Hide chunk
// boundaries beyond 2.2 optical depths (< 0.8% of surface colour).
export function visibility(density, rain, quality) {
  const horizon = 160 + 100 * Math.max(0, quality - 1);
  const clear = Math.max(0, 1 - rain) ** 2;
  const fog = density - clear * (0.017 - 2.2 / horizon);
  return { fog, distance: Math.max(160, Math.min(horizon, 2.2 / fog)) };
}

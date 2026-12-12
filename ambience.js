export function mix(r) {
  const speed = Math.min(1, r.v / 36);
  return {
    wind: speed * speed * (r.boost ? 0.16 : 0.095),
    road: r.height ? 0 : 0.06 * speed,
    cutoff: 380 + speed * 700 + (r.boost ? 520 : 0),
  };
}
// One looping noise buffer feeds both filters for the entire session.
export function ambience(ctx) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  function band(hz) {
    const filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.8;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(ctx.destination);
    return { filter, gain: gain.gain };
  }
  const air = band(380),
    rolling = band(175);
  source.start();
  return (r) => {
    const now = ctx.currentTime;
    const { wind, road, cutoff } = mix(r);
    air.filter.frequency.setTargetAtTime(cutoff, now, 0.12);
    air.gain.setTargetAtTime(wind, now, 0.12);
    rolling.gain.setTargetAtTime(road, now, 0.035);
  };
}

// Weather and rolling noise have independent sources and envelopes.
export function mix(r, rain = 0) {
  const speed = Math.min(1, r.v / 36);
  const fade = Math.max(0, Math.min(1, (1540 - (r.d ?? 0)) / 230));
  return {
    rain: 0.075 * rain,
    road: r.height ? 0 : 0.032 * speed * fade * fade * (3 - 2 * fade),
  };
}
export function ambience(ctx) {
  const rate = ctx.sampleRate;
  function layer(buffer, hz, type) {
    const player = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    player.buffer = buffer;
    player.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = 0.55;
    gain.gain.value = 0;
    player.connect(filter).connect(gain).connect(ctx.destination);
    player.start();
    return gain.gain;
  }
  // Short impacts with varying decay and resonance, generated only once.
  const drops = ctx.createBuffer(2, rate * 6, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = drops.getChannelData(channel);
    for (let n = 0; n < 1500; n++) {
      const start = Math.floor(Math.random() * data.length),
        freq = 800 + Math.random() * 2300;
      const strength = 0.06 + 0.36 * Math.random() ** 4,
        decay = 90 + Math.random() * 220;
      for (let j = 0; j < rate * 0.04; j++) {
        const t = j / rate;
        data[(start + j) % data.length] +=
          strength *
          Math.exp(-decay * t) *
          (0.55 * Math.sin(2 * Math.PI * freq * t) + Math.random() - 0.5);
      }
    }
  }
  const tread = ctx.createBuffer(1, rate * 2, rate),
    samples = tread.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const rainBus = layer(drops, 3400, "lowpass"),
    roadBus = layer(tread, 145, "lowpass");
  return (r, rain) => {
    const now = ctx.currentTime,
      // At rest the low filtered noise becomes a quiet breeze.
      levels = r ? mix(r, rain) : { rain: 0.024, road: 0.005 };
    rainBus.setTargetAtTime(levels.rain, now, r ? 0.09 : 0.55);
    roadBus.setTargetAtTime(levels.road, now, r ? 0.14 : 0.55);
  };
}

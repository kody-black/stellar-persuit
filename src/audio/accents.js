import { quiet } from "../world/route-length.js";
// Eight bars from the harmony of After the Rain (tools/score.py), 100 BPM.
const voicings = [
  [64, 59, 56],
  [64, 59, 56],
  [66, 61, 59],
  [68, 61, 59],
  [68, 61, 57],
  [64, 59, 56],
  [66, 61, 59],
  [64, 59, 56],
];
export function accents(ctx) {
  const rate = 22050,
    beat = 0.6;
  const buffer = ctx.createBuffer(1, rate * beat * 32, rate);
  const pcm = buffer.getChannelData(0);
  for (let bar = 0; bar < 8; bar++) {
    const notes = voicings[bar];
    for (const [i, k] of [2, 1, 0, 1, 2, 0, 1, 0].entries()) {
      const offset = Math.round((bar * 4 + i / 2) * beat * rate);
      const frequency = 440 * 2 ** ((notes[k] + 12 - 69) / 12);
      for (let j = 0; j < rate * 0.6; j++) {
        const t = j / rate,
          angle = 2 * Math.PI * frequency * t;
        const envelope =
          Math.min(1, t * 90) * Math.exp(-10 * t) * (i % 2 ? 0.32 : 0.55);
        pcm[(offset + j) % pcm.length] +=
          envelope *
          (Math.sin(angle) +
            0.18 * Math.sin(2 * angle) +
            0.3 * Math.sin(angle * 0.5));
      }
    }
  }
  return buffer;
}
export function intensity(r) {
  if (r.d >= quiet) return 0;
  const level = r.meteor
    ? 0.075 * Math.min(1, r.meteor / 0.8)
    : r.chainTime && r.streak >= 2
      ? 0.024
      : 0;
  return level * Math.min(1, (quiet - r.d) / 45);
}

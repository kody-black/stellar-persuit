export const portal = 2480;
// Four 32-beat phrases per loop. AudioContext time freezes with the music.
export function beatPosition(seconds, duration) {
  return (seconds * 128) / duration;
}
export function ringLight(beat, index, reduced) {
  if (reduced) return 0.46;
  return (
    0.17 + 0.78 * (0.5 + 0.5 * Math.cos(2 * Math.PI * (beat - index / 6))) ** 3
  );
}

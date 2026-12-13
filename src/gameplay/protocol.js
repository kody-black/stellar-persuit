// v1 wire format: [seconds, steering, input mask, sensitivity, repeat count].
// Changing any bit, simulation result or scoring rule requires a version review.
export const version = 1;
export const maxSteps = 48000;
export const maxBytes = 1800000;
const buttons = ["pedal", "brake", "boost", "jump", "auto"];
export const maxMask = (1 << buttons.length) - 1;

export function encodeButtons(action) {
  let mask = 0;
  for (let i = 0; i < buttons.length; i++)
    if (action[buttons[i]]) mask |= 1 << i;
  return mask;
}

export function decodeAction(turn, level, mask) {
  const action = { turn, level };
  for (let i = 0; i < buttons.length; i++)
    action[buttons[i]] = !!(mask & (1 << i));
  return action;
}

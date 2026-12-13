import { total } from "../scoring.js";
export const version = 1;
export function nickname(input) {
  if (typeof input !== "string") return null;
  const name = input.normalize("NFKC").trim();
  return /^[\p{Script=Han}a-zA-Z0-9_]{2,12}$/u.test(name) &&
    /[\p{Script=Han}a-zA-Z0-9]/u.test(name)
    ? name
    : null;
}
export const compare = (a, b) => total(b) - total(a) || a.cs - b.cs;
export const maxSteps = 48000;
export const maxBytes = 1800000;

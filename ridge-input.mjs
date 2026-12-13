// Use jump presses on approach so finish-camera tests exercise real collision checks.
import { barriers } from "./ridge.js";
export function jumpAt(r) {
  return (
    barriers.some(([at]) => at - r.d <= 14 && at - r.d > 10) &&
    !r.height &&
    !r.vertical
  );
}
export function jumping(source) {
  return source.replace(
    "function simulate(dt) {",
    `
 const ridges=${JSON.stringify(barriers)};
 function simulate(dt){
 if(mode==="ride"&&window.jumpRidges!==false&&!r.height&&!r.vertical&&ridges.some(([at])=>at-r.d<=14&&at-r.d>10)){
 for(const event of ["keydown","keyup"])window.dispatchEvent(new KeyboardEvent(event,{code:"KeyJ"}))
 }
 `,
  );
}

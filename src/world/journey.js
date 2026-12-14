import { ordersCount, seedCount } from "./layout.js";
// Keep junctions, approaches and the observatory fixed.
// Keep pickup turns aligned with the gates while extending the scenery.
export const sceneLength = 120;
export const slots = [160, 640, 800];
const pickupStarts = [160, 680, 840];
export const names = ["星灯隧道", "镜湖岸线", "流萤松林"];
const orders = ["012", "021", "102", "120", "201", "210"];
export function nextSeed(previous = -1) {
  const last = previous % ordersCount;
  const n = Math.floor(Math.random() * (ordersCount - Number(last >= 0)));
  const order = last >= 0 && n >= last ? n + 1 : n;
  const block = 1 + Math.floor(Math.random() * (seedCount / ordersCount - 1));
  return block * ordersCount + order;
}
export function journey(seed) {
  return slots.map((start, i) => ({
    start,
    pickupStart: pickupStarts[i],
    kind: Number(orders[seed % ordersCount][i]),
  }));
}
export function segment(course, d) {
  return course.find(({ start }) => d >= start && d < start + sceneLength);
}
export function line(course, item) {
  if (item.gate) return item;
  const slot = segment(course, item.at);
  if (!slot) return item;
  const u = (item.at - slot.pickupStart) / 80;
  if (u < 0 || u >= 1) return item;
  const x =
    slot.kind === 0
      ? 1.75 * Math.sin(u * 2 * Math.PI)
      : slot.kind === 1
        ? 2.1 * Math.cos(Math.PI * u)
        : -1.85 * Math.cos(2 * Math.PI * u);
  return { ...item, x };
}

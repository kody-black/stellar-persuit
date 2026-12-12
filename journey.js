// Keep junctions, approaches and the observatory fixed. Exchange the three
// 80-metre sections as whole units including their collection lines.
export const slots = [160, 680, 840];
export const names = ["星灯隧道", "镜湖岸线", "流萤松林"];
const orders = ["012", "021", "102", "120", "201", "210"];
export function nextSeed(previous = -1) {
  const n = Math.floor(Math.random() * (previous < 0 ? 6 : 5));
  return previous >= 0 && n >= previous ? n + 1 : n;
}
export function journey(seed) {
  return slots.map((start, i) => ({ start, kind: Number(orders[seed][i]) }));
}
export function segment(course, d) {
  return course.find(({ start }) => d >= start && d < start + 80);
}
export function line(course, item) {
  if (item.gate) return item;
  const slot = segment(course, item.at);
  if (!slot) return item;
  const u = (item.at - slot.start) / 80;
  const x =
    slot.kind === 0
      ? 1.75 * Math.sin(u * 2 * Math.PI)
      : slot.kind === 1
        ? 2.1 * Math.cos(Math.PI * u)
        : -1.85 * Math.cos(2 * Math.PI * u);
  return { ...item, x };
}

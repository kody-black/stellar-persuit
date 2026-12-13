const id = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const uuid = (value) => typeof value === "string" && id.test(value);
const count = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
export function valid(data) {
  if (!data || typeof data !== "object") return false;
  if ("code" in data)
    return typeof data.code === "string" && /^[a-f0-9]{32}$/.test(data.code);
  return (
    uuid(data.visitor) &&
    ["direct", "xhs", "github", "bilibili", "other"].includes(data.source) &&
    typeof data.mobile === "boolean" &&
    Array.isArray(data.events) &&
    data.events.length > 0 &&
    data.events.length <= 8 &&
    data.events.every(
      (e) =>
        e &&
        uuid(e.id) &&
        count(e.stage, 6) &&
        count(e.seconds, 3600) &&
        count(e.load, 120000) &&
        typeof e.ranked === "boolean" &&
        typeof e.shares === "boolean" &&
        ["hits", "jumps", "stars"].every((k) => count(e[k], 4096)),
    )
  );
}

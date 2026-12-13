import { createHmac } from "node:crypto";
import { BlockList, isIP } from "node:net";

const privateRanges = new BlockList();
for (const cidr of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
  "2001:db8::/32",
]) {
  const [ip, prefix] = cidr.split("/");
  privateRanges.addSubnet(ip, Number(prefix), isIP(ip) === 4 ? "ipv4" : "ipv6");
}
function address(s) {
  if (!s || s.includes("%")) return;
  if (isIP(s) === 4) return privateRanges.check(s, "ipv4") ? undefined : s;
  if (isIP(s) !== 6) return;
  const normalized = new URL("http://[" + s + "]").hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(normalized);
  if (mapped)
    return address(
      mapped
        .slice(1)
        .flatMap((v) => [parseInt(v, 16) >> 8, parseInt(v, 16) & 255])
        .join("."),
    );
  if (/^[23]/.test(normalized) && !privateRanges.check(normalized, "ipv6"))
    return normalized;
}
// Only the two verified rightmost hops of the current WEB_SCF route.
export function networkTag(headers, secret, now = Date.now()) {
  const chain = headers["x-forwarded-for"]
    ?.split(",")
    .slice(-2)
    .map((v) => v.trim());
  if (!secret || chain?.length !== 2) return;
  const proxy = address(chain[1]),
    client = address(chain[0]);
  if (
    !proxy ||
    !client ||
    client === proxy ||
    proxy !== address(headers["x-real-ip"])
  )
    return;
  const day = new Date(now + 8 * 3600000).toISOString().slice(0, 10);
  const hash = createHmac("sha256", secret)
    .update("stellar/network/v1/" + day + "/" + client)
    .digest("hex");
  return { day, hash };
}
const limits = { collect: 240, read: 120, submit: 30, admin: 30 };
export function limiter() {
  const buckets = new Map();
  return (tag, kind, now = Date.now()) => {
    if (!tag) return false;
    const key = kind + ":" + tag.hash;
    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.until) {
      if (buckets.size >= 4096) buckets.delete(buckets.keys().next().value);
      bucket = { until: now + 60000, count: 0 };
      buckets.set(key, bucket);
    }
    return ++bucket.count > limits[kind];
  };
}

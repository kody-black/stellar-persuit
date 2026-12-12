// Project budgets in decimal bytes, distinct from Pages service limits.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
let site = 0,
  js = 0,
  gzip = 0;
function check(label, bytes, limit) {
  console.log(label, bytes, "bytes /", limit);
  if (bytes > limit) {
    console.error("Budget exceeded:", label);
    process.exitCode = 1;
  }
}
for (const path of readdirSync("dist", { recursive: true })) {
  const file = "dist/" + path,
    stat = statSync(file);
  if (!stat.isFile()) continue;
  site += stat.size;
  if (!/\.m?js$/.test(path)) continue;
  js += stat.size;
  gzip += gzipSync(readFileSync(file)).length;
  check(path, stat.size, 500000);
}
if (!js) throw Error("Missing JavaScript output");
check("Total JS", js, 700000);
check("Total JS (gzip estimate)", gzip, 200000);
check("Pages site", site, 10000000);

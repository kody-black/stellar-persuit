// Stage the migration and code-only update outside the public checkout.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { build } from "esbuild";
const dir = resolve(process.argv[2]);
if (dir.startsWith(process.cwd()))
  throw Error("Choose private staging outside the repository");
const config = JSON.parse(readFileSync(process.argv[3], "utf8"));
const proof = config.functions.find((f) => f.name === "stellar-rank")
  ?.envVariables?.RANK_PROOF;
if (
  !proof ||
  config.envId !== JSON.parse(readFileSync("cloudbaserc.json")).envId
)
  throw Error("Check CloudBase environment");
const digest = createHash("sha256").update(proof).digest("hex");
const sql = ["schema", "report"]
  .map((f) => readFileSync("server/analytics/" + f + ".sql", "utf8"))
  .join("\n")
  .replaceAll("__DIGEST__", digest);
const fn = join(dir, "stellar-rank");
mkdirSync(fn, { recursive: true, mode: 0o700 });
writeFileSync(join(dir, "metrics.sql"), "begin;\n" + sql + "\ncommit;\n", {
  mode: 0o600,
});
writeFileSync(join(fn, "scf_bootstrap"), "#!/bin/sh\nexec node index.js\n", {
  mode: 0o755,
});
await build({
  entryPoints: ["server/ranking/server.js"],
  platform: "node",
  target: "node24",
  bundle: true,
  outfile: join(fn, "index.js"),
});

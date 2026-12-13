// Stage outside the checkout. No credential or server code goes into dist/.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
const dir = process.argv[2];
const envId = JSON.parse(readFileSync("cloudbaserc.json")).envId;
const key = JSON.parse(readFileSync(join(dir, "new.json"))).data.ApiKey;
if (!key) throw Error("Missing publishable key");
const file = join(dir, "cloudbaserc.json");
const proof = process.argv.includes("--rotate")
  ? randomBytes(32).toString("hex")
  : JSON.parse(readFileSync(file)).functions[0].envVariables.RANK_PROOF;
const digest = createHash("sha256").update(proof).digest("hex");
const write = (name, data) =>
  writeFileSync(join(dir, name), data, { mode: 0o600 });
write(
  "schema.sql",
  readFileSync("server/ranking/schema.sql", "utf8").replaceAll("__DIGEST__", digest),
);
write(
  "cloudbaserc.json",
  JSON.stringify({
    envId,
    functionRoot: "functions",
    functions: [
      {
        name: "stellar-rank",
        timeout: 12,
        memorySize: 1024,
        runtime: "Nodejs24.11",
        envVariables: { RANK_PROOF: proof, RANK_KEY: key, RANK_ENV: envId },
      },
    ],
  }),
);
const target = join(dir, "functions/stellar-rank");
mkdirSync(target, { recursive: true });
writeFileSync(
  join(target, "scf_bootstrap"),
  "#!/bin/sh\nexec node index.js\n",
  { mode: 0o755 },
);
await build({
  entryPoints: ["server/ranking/server.js"],
  platform: "node",
  target: "node24",
  bundle: true,
  outfile: join(target, "index.js"),
});

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const schema = readFileSync("server/ranking/schema.sql", "utf8");
const test = readFileSync("server/ranking/check.sql", "utf8");
const digest = createHash("sha256").update("fixture").digest("hex");
console.log(
  test
    .replace(
      "begin;",
      "begin;\n" +
        schema.slice(
          schema.indexOf("create or replace"),
          schema.indexOf("revoke all on function"),
        ),
    )
    .replaceAll("public.stellar_rank", "pg_temp.stellar_rank")
    .replaceAll("__DIGEST__", digest)
    .replaceAll("__PROOF__", "fixture"),
);

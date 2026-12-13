import { networkTag, limiter } from "./network.js";
import { valid } from "../analytics/server.js";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { rank } from "./db.js";
import { maxBytes } from "../../src/gameplay/protocol.js";
import { nickname } from "../../src/gameplay/rules.js";
import { sensitive } from "./sensitive.js";
import { replay } from "./replay.js";
const networkLimited = limiter();
const origin = "https://kody-black.github.io";
const recent = new Map();
function limited(id) {
  const now = Date.now();
  if (recent.size >= 2048) recent.delete(recent.keys().next().value);
  if (now - (recent.get(id) || 0) < 3000) return true;
  recent.set(id, now);
  return false;
}
let windowStart = 0,
  writes = 0;
createServer(async (req, res) => {
  const send = (code, data) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  if (req.headers.origin && req.headers.origin !== origin)
    return send(403, { error: "origin" });
  if (req.method === "OPTIONS") return send(204);
  if (req.method !== "POST") return send(405, { error: "method" });
  let body;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) return send(413, { error: "long" });
      chunks.push(chunk);
    }
    body = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return send(400, { error: "format" });
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return send(400, { error: "format" });
  const network = networkTag(req.headers, process.env.RANK_PROOF);
  const kind =
    "metrics" in body
      ? body.metrics?.code !== undefined
        ? "admin"
        : "collect"
      : "run" in body
        ? "submit"
        : "read";
  if (networkLimited(network, kind)) return send(429, { error: "slow" });
  if ("metrics" in body) {
    const data = body.metrics;
    if (Date.now() - windowStart > 60000) {
      windowStart = Date.now();
      writes = 0;
    }
    if (++writes > 1200) return send(429, { error: "slow" });
    if (JSON.stringify(body).length > 4096 || !valid(data))
      return send(400, { error: "format" });
    try {
      const { visitor, mobile, events, code } = data;
      const answer = await rank({ visitor, mobile, events, code, network }, true);
      return send(answer.error ? 403 : 200, answer);
    } catch {
      return send(503, { error: "offline" });
    }
  }
  const { token, run } = body;
  if (
    token !== undefined &&
    (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token))
  )
    return send(400, { error: "identity" });
  const player = token && createHash("sha256").update(token).digest("hex");
  const result = { player };
  if (run !== undefined) {
    const name = nickname(body.name);
    if (!player || !name) return send(400, { error: "alias" });
    if (sensitive(name)) return send(400, { error: "sensitive" });
    if (limited(player)) return send(429, { error: "slow" });
    const verified = replay(run);
    if (!verified || verified.score !== run.score || verified.cs !== run.cs)
      return send(422, { error: "invalid" });
    Object.assign(result, verified, { name });
  }
  try {
    const board = await rank(result);
    if (!Array.isArray(board?.rows) && board?.error !== "taken")
      throw Error("Invalid board");
    return send(200, board);
  } catch (e) {
    console.error("Rank unavailable", e.message);
    return send(503, { error: "offline" });
  }
}).listen(9000, "0.0.0.0");

export async function rank(result, metrics = false) {
  const { RANK_ENV, RANK_PROOF, RANK_KEY } = process.env;
  if (!RANK_KEY || !RANK_PROOF || !RANK_ENV) throw Error("Missing settings");
  const response = await fetch(
    "https://" +
      RANK_ENV +
      ".api.tcloudbasegateway.com/v1/rdb/rest/rpc/" +
      (metrics ? "stellar_metrics" : "stellar_rank"),
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RANK_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ proof: RANK_PROOF, result }),
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!response.ok) throw Error("Database " + response.status);
  return response.json();
}

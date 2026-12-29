import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { unstable_readConfig } from "wrangler";
import { standaloneWorker } from "../cloudflare/gateway.mjs";

const config = env => unstable_readConfig({ config: "cloudflare/wrangler.jsonc", env });
const switches = readFileSync(".env.example", "utf8").split(/\r?\n/)
  .filter(line => /^[A-Z0-9_]+=false$/.test(line)).map(line => line.split("=")[0]);

test("Wrangler keeps both standalone stages isolated and closed, including static assets", () => {
  const stages = ["test", "production"].map(config);
  for (const [index, stage] of stages.entries()) {
    assert.equal(stage.vars.CAPPATEX_HOST_MODE, "cloudflare");
    assert.equal(stage.vars.CAPPATEX_STAGE, ["test", "production"][index]);
    assert.equal(stage.vars.CAPPATEX_PUBLIC_ACCESS_ENABLED, "false");
    for (const name of [...switches, "CUSTOMER_LOGIN_REDIRECT_ENABLED"]) assert.equal(stage.vars[name], "false", name);
    assert.equal(stage.workers_dev, false);
    assert.equal(stage.preview_urls, false);
    assert.equal(stage.assets.run_worker_first, true);
    assert.equal(stage.d1_databases[0].binding, "DB");
    assert.equal(stage.r2_buckets[0].binding, "BUCKET");
    assert.equal(stage.vars.CAPPATEX_PREVIEW_TOKEN, undefined);
    assert.equal(stage.account_id, undefined);
    assert.equal(stage.routes?.length ?? 0, 0);
  }
  assert.notEqual(stages[0].d1_databases[0].database_id, stages[1].d1_databases[0].database_id);
  assert.notEqual(stages[0].d1_databases[0].database_name, stages[1].d1_databases[0].database_name);
  assert.notEqual(stages[0].r2_buckets[0].bucket_name, stages[1].r2_buckets[0].bucket_name);
});

test("the private Worker protects pages, assets and APIs and never forwards the preview credential or platform identity", async t => {
  const original = process.env.CAPPATEX_HOST_MODE;
  t.after(() => {
    if (original === undefined) delete process.env.CAPPATEX_HOST_MODE;
    else process.env.CAPPATEX_HOST_MODE = original;
  });
  process.env.CAPPATEX_HOST_MODE = "cloudflare";
  const secret = "a".repeat(40);
  const env = { ...config("test").vars, CAPPATEX_PREVIEW_TOKEN: secret };
  const seen = [];
  const worker = standaloneWorker({ fetch: async request => {
    seen.push(request);
    return new Response("offline fixture");
  } });
  const send = (path, settings = env, bearer = secret) => worker.fetch(new Request("https://pilot.example.test" + path, {
    headers: { Authorization: "Bearer " + bearer, "OAI-Authenticated-User-Email": "owner@example.test",
      "OAI-Authenticated-User-Full-Name": "Offline", "OAI-Sites-Authorization": "offline" },
  }), settings);
  for (const path of ["/", "/cappatex", "/cappatex/og.png", "/api/auth/session", "/api/cappatex/operations"]) {
    assert.equal((await send(path, env, "")).status, 403);
    assert.equal((await send(path, env, "b".repeat(40))).status, 403);
    assert.equal((await send(path, { ...env, CAPPATEX_PREVIEW_TOKEN: undefined })).status, 403);
  }
  for (const path of ["/signin-with-chatgpt", "/signout-with-chatgpt", "/callback", "/api/auth/callback/shopify",
    "/api/meshy", "/%73ignin-with-chatgpt", "/api%2Fmeshy"]) assert.equal((await send(path)).status, 404);
  assert.equal((await send("/", config("production").vars)).status, 403);
  assert.equal((await send("/", { ...env, CAPPATEX_STAGE: undefined })).status, 503);
  assert.equal((await send("/", { ...env, CAPPATEX_HOST_MODE: undefined })).status, 503);
  assert.equal(seen.length, 0);
  const result = await send("/api/auth/session");
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("cache-control"), "private, no-store");
  assert.equal(result.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(seen.length, 1);
  assert.deepEqual([...seen[0].headers.keys()], []);
  delete process.env.CAPPATEX_HOST_MODE;
  assert.equal((await send("/")).status, 503);
});

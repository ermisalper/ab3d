// Local-only: in-memory bindings, synthetic clients, no account, secrets or outbound traffic.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import { unstable_readConfig } from "wrangler";
import { restoreProbe } from "./cloudflare-restore-probe.mjs";

// Use the exact Miniflare version installed by the project's pinned Wrangler.
const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve("wrangler"))("miniflare");
const stages = ["test", "production"].map(env => unstable_readConfig({ config: "cloudflare/wrangler.jsonc", env }));
const preview = "offline_".repeat(5);
// Vinext loads some server chunks by computed name. Give Miniflare the complete build.
const modules = ["cloudflare/worker.mjs", "cloudflare/gateway.mjs",
  ...readdirSync("dist/server", { recursive: true }).filter(name => name.endsWith(".js")).map(name => resolve("dist/server", name))]
  .map(path => ({ type: "ESModule", path: resolve(path) }));
const workers = stages.map(stage => ({
  name: stage.name, modules, modulesRoot: resolve("."),
  compatibilityDate: stage.compatibility_date, compatibilityFlags: stage.compatibility_flags,
  bindings: { ...stage.vars, ...(stage.vars.CAPPATEX_STAGE === "test" ? { CAPPATEX_PREVIEW_TOKEN: preview } : {}) },
  d1Databases: { DB: stage.d1_databases[0].database_id },
  r2Buckets: { BUCKET: stage.r2_buckets[0].bucket_name },
  outboundService: () => { throw new Error("offline_only"); },
}));
const runtime = new Miniflare({ workers, host: "127.0.0.1", port: 0, cf: false });
try {
  const [test, production] = await Promise.all(stages.map(stage => runtime.getWorker(stage.name)));
  const path = "https://pilot.example.test/api/auth/session";
  const headers = { authorization: "Bearer " + preview, "oai-authenticated-user-email": "offline@example.test" };
  assert.equal((await test.fetch(path)).status, 403);
  assert.equal((await production.fetch(path, { headers })).status, 403);
  const session = await test.fetch(path, { headers });
  assert.equal(session.status, 200);
  assert.deepEqual(await session.json(), { signedIn: false });
  assert.equal((await test.fetch("https://pilot.example.test/api/account", { headers })).status, 401);
  assert.equal((await test.fetch("https://pilot.example.test/signin-with-chatgpt", { headers })).status, 404);
  for (const body of [{ provider: "chatgpt", returnTo: "/cappatex" }, { email: "offline@example.test", brand: "cappatex", returnTo: "/cappatex" }]) {
    const login = await runtime.dispatchFetch("https://pilot.example.test/api/auth/start", {
      method: "POST", headers: { ...headers, origin: "https://pilot.example.test", "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(login.status, 503, await login.text());
  }
  const [db, emptyDb] = await Promise.all(stages.map(stage => runtime.getD1Database("DB", stage.name)));
  const [files, emptyFiles] = await Promise.all(stages.map(stage => runtime.getR2Bucket("BUCKET", stage.name)));
  const migrations = readdirSync("drizzle").filter(name => name.endsWith(".sql")).sort();
  await db.prepare("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)").run();
  for (const name of migrations) {
    const sql = readFileSync(resolve("drizzle", name), "utf8");
    for (const statement of sql.split("--> statement-breakpoint").filter(s => s.trim())) {
      assert.equal((await db.prepare(statement).run()).success, true);
    }
    await db.prepare("INSERT INTO d1_migrations(name) VALUES(?)").bind(name).run();
  }
  const tables = await db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'sqlite_%' AND name <> 'd1_migrations'").first("n");
  assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results, []);
  assert.equal(await emptyDb.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='accounts'").first("n"), 0);
  assert.equal(await db.prepare("SELECT count(*) AS n FROM customer_email_codes").first("n"), 0);
  await files.put("test.png", new Uint8Array([1, 2, 3]), {
    httpMetadata: { contentType: "image/png" }, customMetadata: { source: "offline" },
  });
  await files.put("proof.png", new Uint8Array([4, 5, 6]), {
    httpMetadata: { contentType: "image/png", cacheControl: "private, no-store" },
  });
  assert.equal(await emptyFiles.head("test.png"), null);
  await db.prepare("INSERT INTO accounts(email,display_name,token_balance,created_at,updated_at) VALUES(?,?,?,?,?)")
    .bind("offline@example.test", "Ü".repeat(20000), 73, 1, 2).run();
  await db.prepare("INSERT INTO token_ledger(email,delta,reason,created_at) VALUES(?,?,?,?)")
    .bind("offline@example.test", 73, "fixture", 1).run();
  // The source is quiescent. Restore into a new in-memory test runtime, never into the second stage.
  const separate = new Miniflare({ workers: [workers[0]], host: "127.0.0.1", port: 0, cf: false });
  try {
    const restored = await restoreProbe(db, files, await separate.getD1Database("DB"), await separate.getR2Bucket("BUCKET"));
    const journal = await (await separate.getD1Database("DB")).prepare("SELECT name FROM d1_migrations ORDER BY id").all();
    assert.deepEqual(journal.results.map(row => row.name), migrations);
    console.log(JSON.stringify({ isolated: true, migrations: migrations.length, tables, guest: true, privateAccess: true, restored }));
  } finally {
    await separate.dispose();
  }
} finally {
  await runtime.dispose();
}

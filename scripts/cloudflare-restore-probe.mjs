// Synthetic local restore only. No route or network client exposes a database or bucket.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { backupInventory, verifyInventory } from "./verify-backup.mjs";

async function exportSql(db) {
  // This is the local D1 export used by Wrangler, not a hosted database operation.
  const [statements] = await db.prepare("PRAGMA miniflare_d1_export(?,?,?);").bind(false, false).raw();
  assert.ok(statements.length);
  return statements;
}

async function readFiles(bucket) {
  const result = [];
  let cursor;
  do {
    const page = await bucket.list({ cursor, limit: 1 });
    for (const entry of page.objects) {
      const file = await bucket.get(entry.key);
      assert.ok(file && file.etag === entry.etag);
      const httpMetadata = { ...file.httpMetadata };
      if (httpMetadata.cacheExpiry) httpMetadata.cacheExpiry = httpMetadata.cacheExpiry.toISOString();
      result.push({ key: file.key, bytes: new Uint8Array(await file.arrayBuffer()), httpMetadata,
        customMetadata: file.customMetadata ?? {} });
    }
    cursor = page.truncated ? page.cursor : undefined;
    if (page.truncated) assert.ok(cursor);
  } while (cursor);
  return result;
}

async function inventory(sql, files) {
  const db = new DatabaseSync(":memory:");
  const folder = await mkdtemp(join(tmpdir(), "cappatex-local-restore-"));
  const written = [];
  try {
    db.exec("PRAGMA foreign_keys=ON; BEGIN;");
    db.exec(sql.join("\n"));
    db.exec("COMMIT;");
    for (const file of files) {
      // Only the two fixed synthetic files belong in this local probe.
      assert.ok(["test.png", "proof.png"].includes(file.key));
      const path = join(folder, file.key);
      await writeFile(path, file.bytes, { flag: "wx" });
      written.push(path);
    }
    return await backupInventory(db, folder, files.map(({ key, httpMetadata, customMetadata }) => ({ key, httpMetadata, customMetadata })));
  } finally {
    db.close();
    for (const path of written) await unlink(path);
    await rmdir(folder);
  }
}

export async function restoreProbe(sourceDb, sourceBucket, targetDb, targetBucket) {
  assert.equal(await targetDb.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='accounts'").first("n"), 0);
  assert.equal((await targetBucket.list()).objects.length, 0);
  const sql = await exportSql(sourceDb);
  const files = await readFiles(sourceBucket);
  const expected = await inventory(sql, files);
  assert.equal(expected.objects.length, 2);
  assert.equal(expected.tables.find(t => t.name === "accounts").rowCount, 1);
  const changes = await targetDb.batch(sql.map(statement => targetDb.prepare(statement)));
  assert.ok(changes.every(result => result.success));
  for (const { key, bytes, httpMetadata, customMetadata } of files) {
    await targetBucket.put(key, bytes, { httpMetadata, customMetadata });
  }
  const actual = await inventory(await exportSql(targetDb), await readFiles(targetBucket));
  const result = verifyInventory(expected, actual);
  assert.equal(result.r2MetadataMatches, true);
  assert.equal(await targetDb.prepare("SELECT token_balance FROM accounts").first("token_balance"), 73);
  assert.equal(await targetDb.prepare("SELECT length(display_name) AS n FROM accounts").first("n"), 20000);
  assert.deepEqual((await targetDb.prepare("PRAGMA foreign_key_check").all()).results, []);
  return result;
}

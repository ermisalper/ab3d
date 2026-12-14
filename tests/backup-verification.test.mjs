import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, realpath, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, isAbsolute, basename } from "node:path";
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { backupInventory, databaseInventory, verifyInventory, verifyBackupFiles } from "../scripts/verify-backup.mjs";

async function removeFixture(root) {
  const base = await realpath(tmpdir()), actual = await realpath(root), child = relative(base, actual);
  assert.ok(child && !isAbsolute(child) && !child.startsWith("..") && basename(actual).startsWith("ab3d-offline-"));
  await rm(actual, { recursive: true, force: true });
}

test("actual local SQLite restore retains every table, long JSON, wallet, foreign key and exact object bytes", async () => {
  const root = await mkdtemp(join(tmpdir(), "ab3d-offline-backup-"));
  const files = join(root, "source-objects"), restoredFiles = join(root, "restored-objects");
  const source = new DatabaseSync(":memory:");
  try {
    source.exec("PRAGMA foreign_keys=ON");
    for (const name of readdirSync(new URL("../drizzle/", import.meta.url)).filter(n => n.endsWith(".sql")).sort())
      source.exec(readFileSync(new URL(`../drizzle/${name}`, import.meta.url), "utf8"));
    source.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'complete','active',1,2)").run("synthetic@example.test");
    source.prepare("INSERT INTO token_ledger(email,delta,reason,created_at) VALUES(?,73,'offline only',1)").run("synthetic@example.test");
    source.exec("CREATE TABLE offline_long_values(id INTEGER PRIMARY KEY AUTOINCREMENT, payload_json TEXT, file BLOB, large_integer INTEGER)");
    const payload = JSON.stringify({ synthetic: true, text: "Ü🧪".repeat(90_000) });
    source.prepare("INSERT INTO offline_long_values(payload_json,file,large_integer) VALUES(?,?,?)").run(payload, new Uint8Array([0, 255, 7]), 9_000_000_000_000_000_000n);
    await mkdir(join(files, "synthetic"), { recursive: true }); await writeFile(join(files, "synthetic", "original.png"), new Uint8Array([1, 2, 3, 4]));
    const manifest = await backupInventory(source, files);
    const destination = join(root, "restored.sqlite"); await backup(source, destination);
    await cp(files, restoredFiles, { recursive: true, errorOnExist: true, force: false });
    const restored = new DatabaseSync(destination, { readOnly: true });
    try {
      const result = verifyInventory(manifest, await backupInventory(restored, restoredFiles));
      assert.equal(result.offlineInventoryMatches, true); assert.equal(result.hostedRestoreVerified, false); assert.equal(result.sourceCompletenessVerified, false);
      assert.equal(result.r2MetadataMatches, false, "Version 1 manifests attest only to bytes");
      assert.ok(result.tableCount >= 27); assert.equal(result.objectCount, 1);
      assert.equal(restored.prepare("SELECT payload_json FROM offline_long_values").get().payload_json, payload);
      assert.equal(restored.prepare("SELECT token_balance FROM accounts").get().token_balance, 73);
    } finally { restored.close(); }
    const manifestFile = join(root, "inventory.json"); await writeFile(manifestFile, JSON.stringify(manifest));
    const restoredInputs = { database: destination, objects: restoredFiles, manifest: manifestFile };
    assert.equal((await verifyBackupFiles(restoredInputs)).offlineInventoryMatches, true);
    await writeFile(join(restoredFiles, "synthetic", "original.png"), new Uint8Array([1, 2, 3, 5]));
    await assert.rejects(verifyBackupFiles(restoredInputs), /backup_object_mismatch/);
    assert.deepEqual(await readFile(join(files, "synthetic", "original.png")), Buffer.from([1, 2, 3, 4]));
    const changed = new DatabaseSync(destination); changed.exec("UPDATE accounts SET token_balance=74"); changed.close();
    await assert.rejects(verifyBackupFiles(restoredInputs), /backup_table_mismatch/);
  } finally { source.close(); await removeFixture(root); }
});
test("R2 metadata is verified against a separate restored inventory and cannot be silently omitted", async () => {
  const root = await mkdtemp(join(tmpdir(), "ab3d-offline-metadata-")), source = new DatabaseSync(":memory:");
  try {
    const original = join(root, "source-objects"), objects = join(root, "restored-objects");
    const database = join(root, "restored.sqlite"), manifest = join(root, "inventory.json"), r2Metadata = join(root, "restored-metadata.json");
    const key = "original.png", expiry = "2026-12-25T09:00:00.000Z";
    await mkdir(original);
    await writeFile(join(original, key), Buffer.from([1, 2, 3]));
    source.exec("CREATE TABLE payloads (value TEXT); INSERT INTO payloads VALUES ('synthetic')");
    const expected = await backupInventory(source, original, [{
      key, httpMetadata: { contentType: "image/png", cacheExpiry: expiry }, customMetadata: { purpose: "fixture", grade: "private" },
    }]);
    assert.equal(expected.schemaVersion, 2);
    assert.doesNotMatch(JSON.stringify(expected), /image\/png|"private"/);
    await writeFile(manifest, JSON.stringify(expected));
    await backup(source, database);
    await cp(original, objects, { recursive: true, errorOnExist: true, force: false });
    const inputs = { database, objects, manifest, r2Metadata };
    const restoredMetadata = {
      key, httpMetadata: { cacheExpiry: expiry, contentType: "image/png" }, customMetadata: { grade: "private", purpose: "fixture" },
    };
    await writeFile(r2Metadata, JSON.stringify([restoredMetadata]));
    const result = await verifyBackupFiles(inputs);
    assert.equal(result.r2MetadataMatches, true);
    assert.equal(result.hostedRestoreVerified, false);
    assert.equal(result.sourceCompletenessVerified, false);
    const cli = spawnSync(process.execPath, ["scripts/verify-backup.mjs", "--r2-metadata", r2Metadata,
      "--manifest", manifest, "--objects", objects, "--database", database], { encoding: "utf8" });
    assert.equal(cli.status, 0, cli.stderr);
    assert.equal(JSON.parse(cli.stdout).r2MetadataMatches, true);
    await assert.rejects(verifyBackupFiles({ database, objects, manifest }), /backup_metadata_scope_mismatch/);
    for (const [entry, reason] of [
      [[], /backup_metadata_coverage_mismatch/],
      [[{ ...restoredMetadata, key: "extra.png" }], /backup_metadata_coverage_mismatch/],
      [[{ ...restoredMetadata, httpMetadata: { cacheExpiry: "invalid" } }], /invalid_r2_metadata/],
      [[{ ...restoredMetadata, httpMetadata: {} }], /backup_object_mismatch/],
      [[{ ...restoredMetadata, customMetadata: { purpose: "changed" } }], /backup_object_mismatch/],
    ]) {
      await writeFile(r2Metadata, JSON.stringify(entry));
      await assert.rejects(verifyBackupFiles(inputs), reason);
    }
  } finally { source.close(); await removeFixture(root); }
});
test("same row counts cannot hide truncation, a changed wallet, missing tables or duplicate-row loss", async () => {
  const root = await mkdtemp(join(tmpdir(), "ab3d-offline-inventory-")), db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE payloads (value TEXT); INSERT INTO payloads VALUES ('same'),('same'),('full JSON text')");
    const expected = await backupInventory(db, root);
    db.exec("PRAGMA query_only=OFF; UPDATE payloads SET value='full' WHERE value='full JSON text'");
    assert.throws(() => verifyInventory(expected, { ...expected, ...databaseInventory(db) }), /backup_table_mismatch/);
    db.exec("PRAGMA query_only=OFF; DELETE FROM payloads WHERE rowid=1");
    assert.throws(() => verifyInventory(expected, { ...expected, ...databaseInventory(db) }), /backup_table_mismatch/);
    db.exec("PRAGMA query_only=OFF; CREATE TABLE unexpected (id INTEGER)");
    assert.throws(() => verifyInventory(expected, { ...expected, ...databaseInventory(db) }), /backup_schema_mismatch/);
  } finally { db.close(); await removeFixture(root); }
});
test("foreign-key corruption and unsafe object links are rejected; row order is immaterial", async () => {
  const root = await mkdtemp(join(tmpdir(), "ab3d-offline-fk-")), db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys=OFF; CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(parent_id INTEGER REFERENCES parent(id)); INSERT INTO child VALUES(999)");
    assert.throws(() => databaseInventory(db), /foreign_key_integrity_failed/);
    db.exec("PRAGMA query_only=OFF; DELETE FROM child; CREATE TABLE ordering(value TEXT); INSERT INTO ordering VALUES('A'),('B')");
    const before = databaseInventory(db);
    db.exec("PRAGMA query_only=OFF; DELETE FROM ordering; INSERT INTO ordering VALUES('B'),('A')");
    assert.deepEqual(databaseInventory(db), before);
    const objectRoot = join(root, "objects"); await mkdir(objectRoot);
    await symlink(root, join(objectRoot, "escape"), "junction");
    await assert.rejects(backupInventory(db, objectRoot), /unsafe_object_path/);
  } finally { db.close(); await removeFixture(root); }
});
test("distinct SQLite text bytes and real values retain distinct hashes", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE values_to_restore (value); INSERT INTO values_to_restore VALUES(CAST(X'80' AS TEXT)),(1e999),(-0.0)");
    const snapshot = databaseInventory(db);
    for (const [row, changed, original] of [[1, "CAST(X'81' AS TEXT)", "CAST(X'80' AS TEXT)"], [2, "-1e999", "1e999"], [3, "0.0", "-0.0"]]) {
      db.exec(`PRAGMA query_only=OFF; UPDATE values_to_restore SET value=${changed} WHERE rowid=${row}`);
      const modified = databaseInventory(db);
      assert.equal(modified.tables[0].rowCount, snapshot.tables[0].rowCount);
      assert.notEqual(modified.tables[0].sha256, snapshot.tables[0].sha256);
      db.exec(`PRAGMA query_only=OFF; UPDATE values_to_restore SET value=${original} WHERE rowid=${row}`);
      assert.deepEqual(databaseInventory(db), snapshot);
    }
  } finally { db.close(); }
});
test("CLI failures never print private database errors, row values or file paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "ab3d-offline-cli-"));
  try {
    const file = join(root, "PRIVATE_CUSTOMER_DETAILS.sqlite"); await writeFile(file, "PRIVATE_CUSTOMER_DETAILS");
    const manifest = join(root, "inventory.json"); await writeFile(manifest, "{}");
    const result = spawnSync(process.execPath, ["scripts/verify-backup.mjs", "--database", file, "--objects", root, "--manifest", manifest], { encoding: "utf8" });
    assert.equal(result.status, 1); assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE_CUSTOMER_DETAILS/);
    assert.match(result.stderr, /offline_backup_unavailable/);
    assert.equal(await readFile(file, "utf8"), "PRIVATE_CUSTOMER_DETAILS");
  } finally { await removeFixture(root); }
});

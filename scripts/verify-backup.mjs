import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, realpath, lstat, readFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

// Offline integrity tool, never a hosted export/restore or a production SQL client.
const digest = value => createHash("sha256").update(value).digest("hex");
const identifier = value => `"${value.replaceAll('"', '""')}"`;
const fail = code => { throw new Error(code); };
const atom = value => value === null ? ["null"] : typeof value === "bigint" ? ["integer", value.toString()]
  : value instanceof Uint8Array ? ["blob", Buffer.from(value).toString("base64")]
    : [typeof value, value];
export function databaseInventory(db) {
  db.exec("PRAGMA query_only=ON");
  if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") fail("database_integrity_failed");
  if (db.prepare("PRAGMA foreign_key_check").all().length) fail("foreign_key_integrity_failed");
  const schema = db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type,name").all();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name NOT LIKE 'sqlite_%' OR name='sqlite_sequence') ORDER BY name").all();
  return { schemaSha256: digest(JSON.stringify(schema)), tables: tables.map(({ name }) => {
    const statement = db.prepare(`SELECT * FROM ${identifier(name)}`); statement.setReadBigInts(true);
    const hashes = [];
    for (const row of statement.iterate()) {
      if (hashes.length >= 2_000_000) fail("offline_row_limit_exceeded");
      hashes.push(digest(JSON.stringify(Object.entries(row).map(([key, value]) => [key, atom(value)]))));
    }
    hashes.sort(); // Multiset: duplicate rows count, storage/row iteration order does not matter.
    return { name, rowCount: hashes.length, sha256: digest(hashes.join("\n")) };
  }) };
}
async function safeObjectPath(root, path) {
  const resolved = await realpath(path), child = relative(root, resolved);
  if (!child || child === ".." || child.startsWith(`..${sep}`) || resolve(root, child) !== resolved || (await lstat(path)).isSymbolicLink()) fail("unsafe_object_path");
  return resolved;
}
export async function objectInventory(directory) {
  if ((await lstat(directory)).isSymbolicLink()) fail("unsafe_object_path");
  const root = await realpath(directory), objects = [];
  async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = resolve(folder, entry.name);
      if (entry.isSymbolicLink()) fail("unsafe_object_path");
      if (entry.isDirectory()) { await safeObjectPath(root, path); await walk(path); continue; }
      if (!entry.isFile()) fail("unsupported_object_type");
      const actual = await safeObjectPath(root, path), before = await lstat(actual), sha = createHash("sha256");
      let size = 0;
      for await (const bytes of createReadStream(actual)) { size += bytes.length; sha.update(bytes); }
      const after = await lstat(actual);
      if (size !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ino !== before.ino) fail("object_changed_during_read");
      objects.push({ key: relative(root, actual).split(sep).join("/"), size, sha256: sha.digest("hex") });
    }
  }
  await walk(root); return objects.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}
export async function backupInventory(db, objectsDirectory) {
  return { schemaVersion: 1, kind: "ab3d-offline-backup-inventory", ...databaseInventory(db), objects: await objectInventory(objectsDirectory) };
}
export function verifyInventory(expected, actual) {
  if (!expected || expected.schemaVersion !== 1 || expected.kind !== "ab3d-offline-backup-inventory"
    || typeof expected.schemaSha256 !== "string" || !Array.isArray(expected.tables) || !Array.isArray(expected.objects)) fail("invalid_backup_manifest");
  if (expected.schemaSha256 !== actual.schemaSha256) fail("backup_schema_mismatch");
  // Compare the complete arrays, not just matching rows. Missing and extra tables/objects fail.
  if (JSON.stringify(expected.tables) !== JSON.stringify(actual.tables)) fail("backup_table_mismatch");
  if (JSON.stringify(expected.objects) !== JSON.stringify(actual.objects)) fail("backup_object_mismatch");
  return { offlineInventoryMatches: true, sourceCompletenessVerified: false, hostedRestoreVerified: false,
    tableCount: actual.tables.length, rowCount: actual.tables.reduce((n, table) => n + table.rowCount, 0), objectCount: actual.objects.length };
}
export async function verifyBackupFiles({ database, objects, manifest }) {
  const info = await lstat(database);
  if (!info.isFile() || info.isSymbolicLink()) fail("unsafe_database_path");
  const manifestBytes = await readFile(manifest);
  if (manifestBytes.length > 16_000_000) fail("manifest_too_large");
  const expected = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  const db = new DatabaseSync(database, { readOnly: true, allowExtension: false });
  try { return verifyInventory(expected, await backupInventory(db, objects)); }
  finally { db.close(); }
}
async function main() {
  const args = process.argv.slice(2), names = ["--database", "--objects", "--manifest"];
  if (args.length !== 6 || names.some(name => args.filter(value => value === name).length !== 1)
    || args.some((value, index) => index % 2 === 0 && !names.includes(value))) fail("usage_database_objects_manifest_required");
  const paths = Object.fromEntries([0, 2, 4].map(index => [args[index].slice(2), resolve(args[index + 1])]));
  console.log(JSON.stringify(await verifyBackupFiles(paths)));
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    const safe = ["database_integrity_failed", "foreign_key_integrity_failed", "backup_schema_mismatch", "backup_table_mismatch", "backup_object_mismatch",
      "invalid_backup_manifest", "manifest_too_large", "unsafe_database_path", "unsafe_object_path", "unsupported_object_type", "object_changed_during_read",
      "offline_row_limit_exceeded", "usage_database_objects_manifest_required"];
    console.error(JSON.stringify({ ok: false, code: safe.includes(error.message) ? error.message : "offline_backup_unavailable" })); process.exitCode = 1;
  });
}

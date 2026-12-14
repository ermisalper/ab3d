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
const record = value => value && typeof value === "object" && !Array.isArray(value);
const httpMetadataFields = new Set(["contentType", "contentLanguage", "contentDisposition", "contentEncoding", "cacheControl", "cacheExpiry"]);
function atom(value, decoder) {
  if (value === null) return ["null"];
  if (typeof value === "bigint") return ["integer", value.toString()];
  if (value instanceof Uint8Array) return ["blob", Buffer.from(value).toString("base64")];
  if (typeof value === "number" && !Number.isFinite(value)) return ["nonfinite_real", String(value)];
  if (Object.is(value, -0)) return ["negative_zero_real"];
  // TEXT arrives as hex so that the driver cannot replace distinct malformed bytes
  // with the same replacement character. Keep hashes for well-formed text compatible.
  if (typeof value === "string") {
    try { return ["string", decoder.decode(Buffer.from(value, "hex"))]; }
    catch { return ["text_bytes", value]; }
  }
  return [typeof value, value];
}
export function databaseInventory(db) {
  db.exec("PRAGMA query_only=ON");
  if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") fail("database_integrity_failed");
  if (db.prepare("PRAGMA foreign_key_check").all().length) fail("foreign_key_integrity_failed");
  const schema = db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type,name").all();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name NOT LIKE 'sqlite_%' OR name='sqlite_sequence') ORDER BY name").all();
  const decoder = new TextDecoder(db.prepare("PRAGMA encoding").get().encoding, { fatal: true, ignoreBOM: true });
  const columns = db.prepare("SELECT name FROM pragma_table_xinfo(?) WHERE hidden <> 1 ORDER BY cid");
  return { schemaSha256: digest(JSON.stringify(schema)), tables: tables.map(({ name }) => {
    const projection = columns.all(name).map(({ name: column }) => {
      const ref = identifier(column);
      return `CASE WHEN typeof(${ref}) = 'text' THEN hex(CAST(${ref} AS BLOB)) ELSE ${ref} END AS ${ref}`;
    });
    const statement = db.prepare(`SELECT ${projection.join(",")} FROM ${identifier(name)}`); statement.setReadBigInts(true);
    const hashes = [];
    for (const row of statement.iterate()) {
      if (hashes.length >= 2_000_000) fail("offline_row_limit_exceeded");
      hashes.push(digest(JSON.stringify(Object.entries(row).map(([key, value]) => [key, atom(value, decoder)]))));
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
/** Metadata must be read separately from the corresponding bucket, not inferred from local filenames. */
function withObjectMetadata(objects, metadata) {
  if (!Array.isArray(metadata) || metadata.length !== objects.length) fail("backup_metadata_coverage_mismatch");
  const byKey = new Map();
  const sortedEntries = value => Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  for (const item of metadata) {
    if (!record(item) || typeof item.key !== "string" || !record(item.httpMetadata) || !record(item.customMetadata)
      || Object.keys(item).some(key => !["key", "httpMetadata", "customMetadata"].includes(key))) fail("invalid_r2_metadata");
    if (byKey.has(item.key)) fail("backup_metadata_coverage_mismatch");
    const http = sortedEntries(item.httpMetadata), custom = sortedEntries(item.customMetadata);
    if (http.some(([key, value]) => !httpMetadataFields.has(key) || typeof value !== "string")
      || custom.some(([, value]) => typeof value !== "string")) fail("invalid_r2_metadata");
    if (Object.hasOwn(item.httpMetadata, "cacheExpiry")) {
      const expiry = new Date(item.httpMetadata.cacheExpiry);
      if (!Number.isFinite(expiry.getTime()) || expiry.toISOString() !== item.httpMetadata.cacheExpiry) fail("invalid_r2_metadata");
    }
    byKey.set(item.key, digest(JSON.stringify([http, custom])));
  }
  return objects.map(object => {
    const metadataSha256 = byKey.get(object.key);
    if (!metadataSha256) fail("backup_metadata_coverage_mismatch");
    return { ...object, metadataSha256 };
  });
}
export async function backupInventory(db, objectsDirectory, r2Metadata) {
  const database = databaseInventory(db), objects = await objectInventory(objectsDirectory);
  return { schemaVersion: r2Metadata === undefined ? 1 : 2, kind: "ab3d-offline-backup-inventory",
    ...database, objects: r2Metadata === undefined ? objects : withObjectMetadata(objects, r2Metadata) };
}
export function verifyInventory(expected, actual) {
  if (!expected || ![1, 2].includes(expected.schemaVersion) || expected.kind !== "ab3d-offline-backup-inventory"
    || typeof expected.schemaSha256 !== "string" || !Array.isArray(expected.tables) || !Array.isArray(expected.objects)) fail("invalid_backup_manifest");
  if (expected.schemaVersion !== actual.schemaVersion) fail("backup_metadata_scope_mismatch");
  const r2MetadataMatches = expected.schemaVersion === 2;
  if (r2MetadataMatches && expected.objects.some(item => !record(item) || typeof item.metadataSha256 !== "string"
    || !/^[0-9a-f]{64}$/.test(item.metadataSha256))) fail("invalid_backup_manifest");
  if (expected.schemaSha256 !== actual.schemaSha256) fail("backup_schema_mismatch");
  // Compare the complete arrays, not just matching rows. Missing and extra tables/objects fail.
  if (JSON.stringify(expected.tables) !== JSON.stringify(actual.tables)) fail("backup_table_mismatch");
  if (JSON.stringify(expected.objects) !== JSON.stringify(actual.objects)) fail("backup_object_mismatch");
  return { offlineInventoryMatches: true, r2MetadataMatches, sourceCompletenessVerified: false, hostedRestoreVerified: false,
    tableCount: actual.tables.length, rowCount: actual.tables.reduce((n, table) => n + table.rowCount, 0), objectCount: actual.objects.length };
}
async function readInventoryJson(path) {
  const bytes = await readFile(path);
  if (bytes.length > 16_000_000) fail("manifest_too_large");
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}
export async function verifyBackupFiles({ database, objects, manifest, r2Metadata }) {
  const info = await lstat(database);
  if (!info.isFile() || info.isSymbolicLink()) fail("unsafe_database_path");
  const expected = await readInventoryJson(manifest);
  const metadata = r2Metadata === undefined ? undefined : await readInventoryJson(r2Metadata);
  const db = new DatabaseSync(database, { readOnly: true, allowExtension: false });
  try { return verifyInventory(expected, await backupInventory(db, objects, metadata)); }
  finally { db.close(); }
}
async function main() {
  const args = process.argv.slice(2), names = ["--database", "--objects", "--manifest"];
  if (args.length === 8) names.push("--r2-metadata");
  if (args.length !== names.length * 2 || names.some(name => args.filter(value => value === name).length !== 1)
    || args.some((value, index) => index % 2 === 0 && !names.includes(value))) fail("usage_database_objects_manifest_required");
  const { "r2-metadata": r2Metadata, ...paths } = Object.fromEntries(
    names.map(name => [name.slice(2), resolve(args[args.indexOf(name) + 1])]));
  console.log(JSON.stringify(await verifyBackupFiles({ ...paths, r2Metadata })));
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    const safe = ["database_integrity_failed", "foreign_key_integrity_failed", "backup_schema_mismatch", "backup_table_mismatch", "backup_object_mismatch",
      "invalid_backup_manifest", "manifest_too_large", "unsafe_database_path", "unsafe_object_path", "unsupported_object_type", "object_changed_during_read",
      "offline_row_limit_exceeded", "usage_database_objects_manifest_required", "invalid_r2_metadata", "backup_metadata_scope_mismatch",
      "backup_metadata_coverage_mismatch"];
    console.error(JSON.stringify({ ok: false, code: safe.includes(error.message) ? error.message : "offline_backup_unavailable" })); process.exitCode = 1;
  });
}

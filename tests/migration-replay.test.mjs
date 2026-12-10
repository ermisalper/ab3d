import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const directory = new URL("../drizzle/", import.meta.url);
const migrations = readdirSync(directory).filter(n => n.endsWith(".sql")).sort()
  .map(name => ({ name, sql: readFileSync(new URL(name, directory), "utf8") }));
const snapshot = db => JSON.stringify({
  schema: db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name").all(),
  account: db.prepare("SELECT * FROM accounts ORDER BY email").all(),
  ledger: db.prepare("SELECT * FROM token_ledger ORDER BY id").all(),
});

for (const migration of migrations.filter(m => /^001[4-8]_/.test(m.name))) {
  test(`${migration.name}: a transactional replay is rejected without changing legacy balances or schema`, () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON");
      for (const m of migrations.filter(m => m.name < "0014_")) db.exec(m.sql);
      db.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'complete','active',1,2)")
        .run("synthetic@example.test");
      db.prepare("INSERT INTO token_ledger(email,delta,reason,created_at) VALUES(?,73,'offline fixture',1)")
        .run("synthetic@example.test");
      for (const m of migrations.filter(m => m.name >= "0014_")) {
        db.exec("BEGIN IMMEDIATE"); db.exec(m.sql); db.exec("COMMIT");
      }
      const before = snapshot(db);
      db.exec("BEGIN IMMEDIATE");
      assert.throws(() => db.exec(migration.sql), /already exists|duplicate column/i);
      db.exec("ROLLBACK");
      assert.equal(snapshot(db), before);
      assert.equal(db.prepare("SELECT token_balance FROM accounts").get().token_balance, 73);
      assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
      // This proves SQLite rollback only. The hosting migration journal and
      // transaction semantics still require separate provider evidence.
    } finally { db.close(); }
  });
}

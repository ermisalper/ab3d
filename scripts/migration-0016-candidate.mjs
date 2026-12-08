import { readFileSync } from "node:fs";

// Pure offline decision aid. Does not write files, contact hosting or execute SQL.
export function migration0016Candidate(reduced = false) {
  const read = name => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const full = read("drizzle/0016_powerful_tenebrous.sql");
  const sql = reduced ? full.slice(0, full.indexOf("-- Change only the non-key balance column")) : full;
  if (!sql.includes("CREATE TABLE `ai_usage_admissions`")) throw new Error("candidate_source_changed");
  const schema = read("db/schema.ts").replace(
    'tokenBalance: integer("token_balance").notNull().default(0)',
    `tokenBalance: integer("token_balance").notNull().default(${reduced ? 2 : 0})`);
  const snapshots = [16,17,18].map(index => {
    const snapshot = JSON.parse(read(`drizzle/meta/00${index}_snapshot.json`));
    snapshot.tables.accounts.columns.token_balance.default = reduced ? 2 : 0;
    return snapshot;
  });
  return { sql, schema, snapshots, journal: JSON.parse(read("drizzle/meta/_journal.json")),
    expectedDatabaseDefault: reduced ? 2 : 0, proposalOnly: true };
}

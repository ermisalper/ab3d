import { authHash, authRandom, AUTH_WINDOW_MS, SESSION_WINDOW_MS, EMAIL_CODE_ISSUER, type VerifiedCustomerIdentity } from "../app/customer-auth";

const confirmed = (result: D1Result, changes: number) => result?.success === true && result.meta?.changes === changes;
export async function reserveCustomerLogin(db: D1Database, data: { state: string; browser: string; origin: string; encrypted: string }, now: number) {
  const stateHash = await authHash(data.state), browserHash = await authHash(data.browser);
  const result = await db.prepare(`INSERT INTO customer_auth_challenges(state_hash,browser_hash,origin,encrypted_payload,created_at,expires_at)
    SELECT ?,?,?,?,?,? WHERE
    (SELECT COUNT(*) FROM customer_auth_challenges WHERE browser_hash=? AND created_at>=?)<5 AND
    (SELECT COUNT(*) FROM customer_auth_challenges WHERE created_at>=?)<200`)
    .bind(stateHash, browserHash, data.origin, data.encrypted, now, now + AUTH_WINDOW_MS, browserHash, now - AUTH_WINDOW_MS, now - AUTH_WINDOW_MS).run();
  if (confirmed(result, 0)) throw new Error("auth_rate_limited");
  if (!confirmed(result, 1)) throw new Error("auth_unavailable");
}
export async function consumeCustomerLogin(db: D1Database, state: string, browser: string, origin: string, now: number) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) throw new Error("auth_state_invalid");
  const row = await db.prepare(`UPDATE customer_auth_challenges SET consumed_at=? WHERE state_hash=? AND browser_hash=? AND origin=?
    AND consumed_at IS NULL AND expires_at>? RETURNING encrypted_payload AS encryptedPayload`)
    .bind(now, await authHash(state), await authHash(browser), origin, now).first<{ encryptedPayload: string }>();
  if (!row) throw new Error("auth_state_invalid");
  return row.encryptedPayload;
}
export function protectedCustomerEmail(email: string, settings: Record<string, string | undefined>) {
  return ["AB3D_OWNER_EMAILS", "AB3D_UNLIMITED_EMAILS", "CAPPATEX_GENERATION_ALLOWED_EMAILS"]
    .some(name => (settings[name] || "").split(",").some(entry => entry.trim().toLowerCase() === email.trim().toLowerCase()));
}
/** Preserve every existing account field. No balance, plan, email or ledger rewrite. */
export async function mintCustomerSession(db: D1Database, identity: VerifiedCustomerIdentity, origin: string, settings: Record<string, string | undefined>, now: number, previousToken?: string | null) {
  if (identity.expiresAt <= now || protectedCustomerEmail(identity.email, settings)) throw new Error("account_link_required");
  const accounts = await db.prepare("SELECT email FROM accounts WHERE lower(trim(email))=? LIMIT 2")
    .bind(identity.email.trim().toLowerCase()).all<{ email: string }>();
  if (accounts.success !== true || accounts.results.length > 1
    || (accounts.results.length === 1 && accounts.results[0].email !== identity.email)
    || (!accounts.results.length && identity.email !== identity.email.trim().toLowerCase())) throw new Error("account_link_required");
  const token = authRandom(), tokenHash = await authHash(token), expiresAt = Math.min(identity.expiresAt, now + SESSION_WINDOW_MS);
  const statements = [
    db.prepare(`INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at)
      VALUES (?,0,'free','inactive',?,?) ON CONFLICT(email) DO NOTHING`).bind(identity.email, now, now),
    db.prepare(`INSERT INTO customer_auth_identities(issuer,subject,email,created_at) VALUES (?,?,?,?)
      ON CONFLICT DO NOTHING`).bind(identity.issuer, identity.subject, identity.email, now),
    db.prepare(`INSERT INTO customer_auth_sessions(token_hash,email,issuer,subject,origin,created_at,expires_at)
      SELECT ?,email,issuer,subject,?,?,? FROM customer_auth_identities WHERE issuer=? AND subject=? AND email=?
      AND (SELECT COUNT(*) FROM accounts WHERE lower(trim(email))=lower(?))=1`)
      .bind(tokenHash, origin, now, expiresAt, identity.issuer, identity.subject, identity.email, identity.email),
  ];
  if (previousToken) statements.push(db.prepare(`UPDATE customer_auth_sessions SET revoked_at=? WHERE token_hash=? AND origin=? AND email=?
    AND revoked_at IS NULL AND EXISTS(SELECT 1 FROM customer_auth_sessions WHERE token_hash=?)`)
    .bind(now, await authHash(previousToken), origin, identity.email, tokenHash));
  const results = await db.batch(statements);
  if (results.length !== statements.length || results.some(result => result.success !== true) || !confirmed(results[2], 1)) throw new Error("account_link_required");
  return { token, expiresAt, email: identity.email };
}
export async function readCustomerSession(db: D1Database, token: string, origin: string, settings: Record<string, string | undefined>, now: number) {
  const row = await db.prepare(`SELECT s.email,s.issuer,s.expires_at AS expiresAt FROM customer_auth_sessions s
    JOIN customer_auth_identities i ON i.issuer=s.issuer AND i.subject=s.subject AND i.email=s.email
    JOIN accounts a ON a.email=s.email WHERE s.token_hash=? AND s.origin=? AND s.revoked_at IS NULL AND s.expires_at>?`)
    .bind(await authHash(token), origin, now).first<{ email: string; issuer: string; expiresAt: number }>();
  if (!row || protectedCustomerEmail(row.email, settings)
    || (row.issuer === EMAIL_CODE_ISSUER ? settings.EMAIL_CODE_LOGIN_ENABLED !== "true" : row.issuer !== settings.SHOPIFY_CUSTOMER_ISSUER)) return null;
  return { email: row.email, fullName: null, displayName: row.email, provider: row.issuer === EMAIL_CODE_ISSUER ? "email-code" as const : "shopify" as const };
}
export async function revokeCustomerSession(db: D1Database, token: string, origin: string, now: number) {
  const result = await db.prepare("UPDATE customer_auth_sessions SET revoked_at=? WHERE token_hash=? AND origin=? AND revoked_at IS NULL")
    .bind(now, await authHash(token), origin).run();
  if (result.success !== true || ![0, 1].includes(result.meta?.changes)) throw new Error("auth_unavailable");
}

import { AUTH_WINDOW_MS } from "../app/customer-auth";
export type EmailCodeRow = { id: string; encryptedPayload: string; deliveryState: string; attempts: number; expiresAt: number; usedAt: number | null; supersededAt: number | null };
const confirmed = (result: D1Result, count: number) => result?.success === true && result.meta?.changes === count;
export async function reserveEmailCode(db: D1Database, input: {
  id: string; origin: string; brand: string; emailHash: string; browserHash: string; codeHash: string; encryptedPayload: string;
}, now: number) {
  const day = now - now % 86_400_000;
  const result = await db.prepare(`INSERT INTO customer_email_codes(id,email_hash,browser_hash,origin,brand,code_hash,encrypted_payload,created_at,expires_at)
      SELECT ?,?,?,?,?,?,?,?,? WHERE
      (SELECT COUNT(*) FROM customer_email_codes WHERE email_hash=? AND created_at>?)=0 AND
      (SELECT COUNT(*) FROM customer_email_codes WHERE email_hash=? AND created_at>=?)<5 AND
      (SELECT COUNT(*) FROM customer_email_codes WHERE browser_hash=? AND created_at>=?)<5 AND
      (SELECT COUNT(*) FROM customer_email_codes WHERE created_at>=?)<100`)
      .bind(input.id, input.emailHash, input.browserHash, input.origin, input.brand, input.codeHash, input.encryptedPayload, now, now + AUTH_WINDOW_MS,
        input.emailHash, now - 60_000, input.emailHash, now - AUTH_WINDOW_MS, input.browserHash, now - AUTH_WINDOW_MS, day).run();
  if (result.success !== true) throw new Error("login_unavailable");
  if (confirmed(result, 0)) {
    const stats = await db.prepare(`SELECT COUNT(*) AS daily,MAX(CASE WHEN email_hash=? THEN created_at ELSE NULL END) AS lastEmail
      FROM customer_email_codes WHERE created_at>=?`).bind(input.emailHash, day).first<{ daily: number; lastEmail: number | null }>();
    return { limited: true as const, retryAfterSeconds: stats && stats.daily >= 100 ? Math.max(1, Math.ceil((day + 86_400_000 - now) / 1000))
      : stats?.lastEmail && stats.lastEmail + 60_000 > now ? Math.ceil((stats.lastEmail + 60_000 - now) / 1000) : 600 };
  }
  if (!confirmed(result, 1)) throw new Error("login_unavailable");
  return { limited: false as const };
}
export async function activateEmailCode(db: D1Database, id: string) {
  const now = Date.now();
  const results = await db.batch([
    db.prepare("UPDATE customer_email_codes SET delivery_state='active' WHERE id=? AND delivery_state='sending' AND expires_at>?").bind(id, now),
    db.prepare(`UPDATE customer_email_codes SET superseded_at=? WHERE id<>? AND used_at IS NULL AND superseded_at IS NULL AND changes()=1
      AND EXISTS(SELECT 1 FROM customer_email_codes fresh WHERE fresh.id=? AND fresh.email_hash=customer_email_codes.email_hash
      AND fresh.origin=customer_email_codes.origin AND fresh.brand=customer_email_codes.brand AND fresh.delivery_state='active')`)
      .bind(now, id, id),
  ]);
  if (results.length !== 2 || results.some(r => r.success !== true) || !confirmed(results[0], 1)) throw new Error("login_unavailable");
}
export function readEmailCode(db: D1Database, id: string, browserHash: string, origin: string) {
  return db.prepare(`SELECT id,encrypted_payload AS encryptedPayload,delivery_state AS deliveryState,attempts,expires_at AS expiresAt,used_at AS usedAt,
    superseded_at AS supersededAt FROM customer_email_codes WHERE id=? AND browser_hash=? AND origin=?`)
    .bind(id, browserHash, origin).first<EmailCodeRow>();
}
export function tryEmailCode(db: D1Database, id: string, browserHash: string, origin: string, codeHash: string, now: number) {
  return db.prepare(`UPDATE customer_email_codes SET attempts=attempts+1,used_at=CASE WHEN code_hash=? THEN ? ELSE NULL END
    WHERE id=? AND browser_hash=? AND origin=? AND expires_at>? AND used_at IS NULL AND superseded_at IS NULL AND delivery_state='active' AND attempts<5
    RETURNING attempts,used_at AS usedAt`).bind(codeHash, now, id, browserHash, origin, now).first<{ attempts: number; usedAt: number | null }>();
}

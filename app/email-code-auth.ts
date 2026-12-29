import { env } from "cloudflare:workers";
import { AUTH_WINDOW_MS, SESSION_WINDOW_MS, EMAIL_CODE_ISSUER, CUSTOMER_BROWSER_COOKIE, CUSTOMER_SESSION_COOKIE, authCookie, authHash, authRandom,
  customerSessionConfig, emailCodeMac, openAuth, randomEmailCode, safeAuthReturn, sealAuth, setAuthCookie, standaloneHost } from "./customer-auth";
import { authReply } from "./customer-auth-runtime";
import { emailDeliveryConfig, deliverEmailCode } from "./email-code-delivery";
import { mintCustomerSession, readCustomerSession } from "../db/customer-auth";
import { activateEmailCode, readEmailCode, reserveEmailCode, tryEmailCode } from "../db/customer-email-codes";

export const emailCodeError = (error: string, status = 400, extra: Record<string, number> = {}) => authReply({ error, ...extra }, status);
function configuration(origin: string) {
  if (standaloneHost() && process.env.CAPPATEX_HOST_MODE !== "cloudflare") throw new Error("login_unavailable");
  if (process.env.EMAIL_CODE_LOGIN_ENABLED !== "true") throw new Error("login_unavailable");
  return customerSessionConfig(origin, process.env);
}
const validEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 254
  && /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(value);
export async function startEmailCode(request: Request, body: Record<string, unknown>) {
  if (Object.keys(body).length !== 3 || !["email", "returnTo", "brand"].every(key => Object.hasOwn(body, key))
    || typeof body.email !== "string" || !validEmail(body.email.trim()) || typeof body.returnTo !== "string"
    || !["ab3d", "cappatex"].includes(body.brand as string)) return emailCodeError("invalid_email");
  try {
    const origin = new URL(request.url).origin, config = configuration(origin), brand = body.brand as "ab3d" | "cappatex";
    const delivery = emailDeliveryConfig(brand); // No reservation or provider call until separately approved/configured.
    const now = Date.now(), email = body.email.trim().toLowerCase(), browser = authCookie(request.headers, CUSTOMER_BROWSER_COOKIE) || authRandom();
    const id = authRandom(), code = randomEmailCode(), codeHash = await emailCodeMac(`code:${origin}:${id}:${code}`, config.encryptionKey);
    const encryptedPayload = await sealAuth({ email, returnTo: safeAuthReturn(body.returnTo), brand }, config.encryptionKey, `email:${origin}:${id}`);
    const admission = await reserveEmailCode(env.DB, { id, origin, brand, browserHash: await authHash(browser),
      emailHash: await emailCodeMac(`email:${email}`, config.encryptionKey), codeHash, encryptedPayload }, now);
    if (admission.limited) return emailCodeError("rate_limited", 429, { retryAfterSeconds: admission.retryAfterSeconds });
    await deliverEmailCode(delivery, email, code); // One explicit handoff; no automatic retry after uncertainty.
    await activateEmailCode(env.DB, id);
    const remaining = Math.ceil((now + AUTH_WINDOW_MS - Date.now()) / 1000);
    if (remaining <= 0) throw new Error("login_unavailable");
    const response = authReply({ ok: true, challengeId: id, expiresInSeconds: remaining,
      resendAfterSeconds: Math.max(0, Math.ceil((now + 60_000 - Date.now()) / 1000)) }, 202);
    response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_BROWSER_COOKIE, browser, AUTH_WINDOW_MS / 1000));
    return response;
  } catch { return emailCodeError("login_unavailable", 503); }
}
export async function verifyEmailCode(request: Request, body: Record<string, unknown>) {
  if (Object.keys(body).length !== 2 || !["challengeId", "code"].every(key => Object.hasOwn(body, key))
    || typeof body.challengeId !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.challengeId)
    || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return emailCodeError("invalid_code");
  try {
    const origin = new URL(request.url).origin, config = configuration(origin), browser = authCookie(request.headers, CUSTOMER_BROWSER_COOKIE);
    if (!browser) return emailCodeError("invalid_code");
    const browserHash = await authHash(browser), row = await readEmailCode(env.DB, body.challengeId, browserHash, origin), now = Date.now();
    if (!row || row.usedAt !== null || row.supersededAt !== null) return emailCodeError("invalid_code");
    if (row.expiresAt <= now) return emailCodeError("code_expired", 410);
    if (row.attempts >= 5) return emailCodeError("too_many_attempts", 429, { retryAfterSeconds: Math.max(1, Math.ceil((row.expiresAt - now) / 1000)) });
    if (row.deliveryState !== "active") return emailCodeError("login_unavailable", 503);
    const attempt = await tryEmailCode(env.DB, body.challengeId, browserHash, origin,
      await emailCodeMac(`code:${origin}:${body.challengeId}:${body.code}`, config.encryptionKey), now);
    if (!attempt) return emailCodeError("invalid_code");
    if (attempt.usedAt === null) return attempt.attempts >= 5 ? emailCodeError("too_many_attempts", 429, { retryAfterSeconds: Math.max(1, Math.ceil((row.expiresAt - now) / 1000)) })
      : emailCodeError("invalid_code", 400, { attemptsRemaining: 5 - attempt.attempts });
    const payload = await openAuth(row.encryptedPayload, config.encryptionKey, `email:${origin}:${row.id}`) as { email?: unknown; returnTo?: unknown };
    if (!payload || !validEmail(payload.email)) throw new Error("login_unavailable");
    const oldToken = authCookie(request.headers, CUSTOMER_SESSION_COOKIE), previous = oldToken ? await readCustomerSession(env.DB, oldToken, origin, process.env, now) : null;
    if (standaloneHost() && request.headers.has("oai-authenticated-user-email")) throw new Error("login_unavailable");
    const platformEmail = request.headers.get("oai-authenticated-user-email");
    if ((previous && previous.email !== payload.email) || (platformEmail && platformEmail !== payload.email)) throw new Error("login_unavailable");
    const session = await mintCustomerSession(env.DB, { email: payload.email, issuer: EMAIL_CODE_ISSUER, subject: await authHash(payload.email),
      expiresAt: now + SESSION_WINDOW_MS }, origin, process.env, now, oldToken);
    const response = authReply({ ok: true, returnTo: safeAuthReturn(payload.returnTo) });
    response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_SESSION_COOKIE, session.token, SESSION_WINDOW_MS / 1000));
    return response;
  } catch { return emailCodeError("login_unavailable", 503); }
}

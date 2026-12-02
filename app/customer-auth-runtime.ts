import { env } from "cloudflare:workers";
import { authCookie, authHash, authRandom, AUTH_CALLBACK, AUTH_WINDOW_MS, CUSTOMER_BROWSER_COOKIE, CUSTOMER_SESSION_COOKIE,
  customerAuthConfig, customerSessionConfig, openAuth, pkceChallenge, safeAuthReturn, sealAuth, setAuthCookie, trustedAuthEndpoint, verifyCustomerIdToken,
  type CustomerAuthConfig } from "./customer-auth";
import { consumeCustomerLogin, mintCustomerSession, readCustomerSession, reserveCustomerLogin, revokeCustomerSession } from "../db/customer-auth";

const responseHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
export const authReply = (body: unknown, status = 200) => Response.json(body, { status, headers: responseHeaders });
const FAILURES: Record<string, string> = {
  provider_unavailable: "Die E-Mail-Anmeldung ist noch nicht freigegeben oder derzeit nicht erreichbar.",
  auth_state_invalid: "Diese Anmeldung ist ungültig oder bereits verwendet. Bitte starte sie erneut.",
  auth_rate_limited: "Zu viele Anmeldeversuche. Bitte versuche es später erneut.",
  email_unverified: "Die bestätigte E-Mail-Adresse konnte nicht sicher nachgewiesen werden.",
  account_link_required: "Dieses bestehende Konto muss vor der Verknüpfung sicher geprüft werden. Nutze zunächst deinen bisherigen Login.",
};
export function customerAuthError(error: unknown) {
  const code = error instanceof Error && Object.hasOwn(FAILURES, error.message) ? error.message : "provider_unavailable";
  return authReply({ code, error: FAILURES[code] }, code === "auth_rate_limited" ? 429 : code === "provider_unavailable" ? 503 : 400);
}
async function providerJson(url: string, init: RequestInit = {}) {
  const response = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(15_000) });
  if (response.status !== 200 || !response.body) throw new Error("provider_unavailable");
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > 65_536) { await reader.cancel(); throw new Error("provider_unavailable"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const data = new Uint8Array(size); let offset = 0;
  for (const part of chunks) { data.set(part, offset); offset += part.byteLength; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data));
}
async function discover(config: CustomerAuthConfig) {
  const discovery = await providerJson(`https://${config.shopDomain}/.well-known/openid-configuration`);
  if (!discovery || discovery.issuer !== config.issuer) throw new Error("provider_unavailable");
  return { authorization: trustedAuthEndpoint(discovery.authorization_endpoint, config),
    token: trustedAuthEndpoint(discovery.token_endpoint, config), jwks: trustedAuthEndpoint(discovery.jwks_uri, config) };
}
export async function startShopifyLogin(request: Request, returnTo: unknown) {
  const origin = new URL(request.url).origin, config = customerAuthConfig(origin, process.env);
  const discovery = await discover(config), now = Date.now();
  const browser = authCookie(request.headers, CUSTOMER_BROWSER_COOKIE) || authRandom();
  const state = authRandom(), nonce = authRandom(), verifier = authRandom(), stateHash = await authHash(state);
  const encrypted = await sealAuth({ nonce, verifier, issuer: config.issuer, clientId: config.clientId, shopDomain: config.shopDomain,
    returnTo: safeAuthReturn(returnTo), createdAt: now }, config.encryptionKey, `${origin}:${stateHash}`);
  await reserveCustomerLogin(env.DB, { state, browser, origin, encrypted }, now);
  const redirect = new URL(discovery.authorization);
  for (const [key, value] of Object.entries({ client_id: config.clientId, redirect_uri: `${origin}${AUTH_CALLBACK}`, response_type: "code",
    scope: "openid email customer-account-api:full", state, nonce, code_challenge: await pkceChallenge(verifier), code_challenge_method: "S256" })) redirect.searchParams.set(key, value);
  const response = authReply({ redirectUrl: redirect.toString() });
  response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_BROWSER_COOKIE, browser, AUTH_WINDOW_MS / 1000));
  return response;
}
export async function completeShopifyLogin(request: Request) {
  const url = new URL(request.url), config = customerAuthConfig(url.origin, process.env), now = Date.now();
  if ([...url.searchParams.keys()].some(key => !["state", "code", "error", "error_description"].includes(key))
    || [...url.searchParams.keys()].some(key => url.searchParams.getAll(key).length !== 1)) throw new Error("auth_state_invalid");
  const browser = authCookie(request.headers, CUSTOMER_BROWSER_COOKIE), state = url.searchParams.get("state") || "";
  if (!browser || !/^[A-Za-z0-9_-]{43}$/.test(state)) throw new Error("auth_state_invalid");
  const encrypted = await consumeCustomerLogin(env.DB, state, browser, url.origin, now);
  const payload = await openAuth(encrypted, config.encryptionKey, `${url.origin}:${await authHash(state)}`) as {
    nonce?: unknown; verifier?: unknown; returnTo?: unknown; createdAt?: unknown; issuer?: unknown; clientId?: unknown; shopDomain?: unknown;
  };
  if (!payload || typeof payload.nonce !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(payload.nonce)
    || typeof payload.verifier !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(payload.verifier)
    || typeof payload.createdAt !== "number" || payload.createdAt > now || payload.createdAt + AUTH_WINDOW_MS <= now
    || payload.issuer !== config.issuer || payload.clientId !== config.clientId || payload.shopDomain !== config.shopDomain) throw new Error("auth_state_invalid");
  const code = url.searchParams.get("code");
  if (url.searchParams.has("error") || !code || code.length > 2048 || /[\u0000-\u0020\u007f]/.test(code)) throw new Error("auth_state_invalid");
  const discovery = await discover(config);
  const token = await providerJson(discovery.token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", client_id: config.clientId, code,
      redirect_uri: `${url.origin}${AUTH_CALLBACK}`, code_verifier: payload.verifier }) });
  if (!token || typeof token.id_token !== "string" || typeof token.access_token !== "string" || !token.access_token
    || !Number.isSafeInteger(token.expires_in) || token.expires_in <= 0) throw new Error("provider_unavailable");
  const identity = await verifyCustomerIdToken(token.id_token, await providerJson(discovery.jwks), config, payload.nonce, now);
  identity.expiresAt = Math.min(identity.expiresAt, now + token.expires_in * 1000);
  const previousToken = authCookie(request.headers, CUSTOMER_SESSION_COOKIE);
  const previous = previousToken ? await readCustomerSession(env.DB, previousToken, url.origin, process.env, now) : null;
  const platformEmail = request.headers.get("oai-authenticated-user-email");
  if ((previous && previous.email !== identity.email) || (platformEmail && platformEmail !== identity.email)) throw new Error("account_link_required");
  const session = await mintCustomerSession(env.DB, identity, url.origin, process.env, now, previousToken);
  // Deliberately discard all provider bearer/refresh/id tokens after verification.
  const response = new Response(null, { status: 303, headers: { ...responseHeaders, Location: `${url.origin}${safeAuthReturn(payload.returnTo)}` } });
  response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_SESSION_COOKIE, session.token, Math.max(0, Math.floor((session.expiresAt - now) / 1000))));
  response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_BROWSER_COOKIE, "", 0));
  return response;
}
export async function customerSessionUser(requestHeaders: Headers) {
  try {
    const token = authCookie(requestHeaders, CUSTOMER_SESSION_COOKIE);
    if (!token) return null;
    // Use the HTTP authority, pinned against the exact configured HTTPS origins.
    // Never accept Origin/X-Forwarded-Host/custom headers as session authority.
    const host = requestHeaders.get("host") || "";
    if (!/^[a-z0-9.-]+$/i.test(host)) return null;
    const origin = `https://${host.toLowerCase()}`;
    customerSessionConfig(origin, process.env);
    return await readCustomerSession(env.DB, token, origin, process.env, Date.now());
  } catch { return null; }
}
export async function logoutCustomer(request: Request) {
  const origin = new URL(request.url).origin, config = customerSessionConfig(origin, process.env);
  const token = authCookie(request.headers, CUSTOMER_SESSION_COOKIE);
  if (token) await revokeCustomerSession(env.DB, token, config.origin, Date.now());
  const response = new Response(null, { status: 204, headers: responseHeaders });
  response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_SESSION_COOKIE, "", 0));
  response.headers.append("Set-Cookie", setAuthCookie(CUSTOMER_BROWSER_COOKIE, "", 0));
  return response;
}

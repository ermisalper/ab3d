/** Provider-independent protocol checks. No network, secrets or database access on import. */
export const CUSTOMER_SESSION_COOKIE = "__Host-ab3d-customer";
export const CUSTOMER_BROWSER_COOKIE = "__Host-ab3d-auth-browser";
export const AUTH_CALLBACK = "/api/auth/callback/shopify";
export const AUTH_WINDOW_MS = 10 * 60_000;
export const SESSION_WINDOW_MS = 30 * 60_000;
export const EMAIL_CODE_ISSUER = "urn:ab3d:verified-email-code";
/** Only the existing Sites deployment may rely on the platform identity headers. */
export function standaloneHost() {
  return process.env.CAPPATEX_HOST_MODE !== undefined;
}
const bytes = (value: string) => new TextEncoder().encode(value);
const fail = (code = "auth_state_invalid"): never => { throw new Error(code); };
export const authRandom = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
export function base64url(value: Uint8Array): string {
  return btoa(String.fromCharCode(...value)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export function decode64(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length > 32_768) return fail();
  const decoded = Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
  if (base64url(decoded) !== value) return fail();
  return decoded;
}
export async function authHash(value: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(value))), b => b.toString(16).padStart(2, "0")).join("");
}
export async function pkceChallenge(value: string) {
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(value))));
}
export function safeAuthReturn(value: unknown): string {
  if (typeof value !== "string" || value.length > 1000 || !value.startsWith("/") || /[\\\u0000-\u0020\u007f]/.test(value) || value.startsWith("//")) return "/";
  try {
    const url = new URL(value, "https://return.invalid");
    if (url.origin !== "https://return.invalid" || /^\/(?:api\/auth(?:\/|$)|signin-with-chatgpt|signout-with-chatgpt|callback(?:\/|$))/.test(url.pathname)) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return "/"; }
}
export function authCookie(headers: Headers, name: string) {
  const values = (headers.get("cookie") || "").split(";").map(v => v.trim()).filter(v => v.startsWith(`${name}=`));
  if (!values.length) return null;
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(values[0].slice(name.length + 1))) return fail();
  return values[0].slice(name.length + 1);
}
export function setAuthCookie(name: string, value: string, seconds: number) {
  return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;
}
function httpsOrigin(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash || url.pathname !== "/") return fail("provider_unavailable");
  return url.origin;
}
export function customerSessionConfig(origin: string, settings: Record<string, string | undefined>) {
  if (settings.CUSTOMER_AUTH_ENABLED !== "true") return fail("provider_unavailable");
  const origins = (settings.CUSTOMER_AUTH_ALLOWED_ORIGINS || "").split(",").filter(Boolean).map(v => httpsOrigin(v.trim()));
  if (!origins.includes(httpsOrigin(origin))) return fail("provider_unavailable");
  const encryptionKey = settings.CUSTOMER_AUTH_ENCRYPTION_KEY || "";
  if (!/^[a-f0-9]{64}$/.test(encryptionKey)) return fail("provider_unavailable");
  return { origin, encryptionKey };
}
export type CustomerAuthConfig = { origin: string; clientId: string; issuer: string; shopDomain: string; endpointOrigins: string[]; encryptionKey: string };
export function customerAuthConfig(origin: string, settings: Record<string, string | undefined>): CustomerAuthConfig {
  const { encryptionKey } = customerSessionConfig(origin, settings);
  const clientId = settings.SHOPIFY_CUSTOMER_CLIENT_ID || "", issuer = settings.SHOPIFY_CUSTOMER_ISSUER || "";
  const shopDomain = settings.SHOPIFY_STORE_DOMAIN || "";
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(clientId) || !/^[a-z0-9-]+\.myshopify\.com$/.test(shopDomain)
    || !/^[a-f0-9]{64}$/.test(encryptionKey)) return fail("provider_unavailable");
  const endpointOrigins = (settings.SHOPIFY_CUSTOMER_ENDPOINT_ORIGINS || "").split(",").filter(Boolean).map(v => httpsOrigin(v.trim()));
  const result = { origin, clientId, issuer, shopDomain, endpointOrigins, encryptionKey };
  trustedAuthEndpoint(issuer, result);
  return result;
}
export function randomEmailCode() {
  const limit = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  let value; do { value = crypto.getRandomValues(new Uint32Array(1))[0]; } while (value >= limit);
  return String(value % 1_000_000).padStart(6, "0");
}
export async function emailCodeMac(value: string, secret: string) {
  const master = await crypto.subtle.importKey("raw", Uint8Array.from(secret.match(/../g) || [], v => parseInt(v, 16)), "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: bytes("ab3d-customer-auth-v1"), info: bytes("email-code-mac") }, master,
    { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(value))));
}
export function trustedAuthEndpoint(value: unknown, config: CustomerAuthConfig) {
  if (typeof value !== "string" || value.length > 1500) return fail("provider_unavailable");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash || url.search
    || !config.endpointOrigins.includes(url.origin)) return fail("provider_unavailable");
  return url.toString();
}
async function cipherKey(key: string) {
  return crypto.subtle.importKey("raw", Uint8Array.from(key.match(/../g) || [], v => parseInt(v, 16)), "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function sealAuth(value: unknown, key: string, binding: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: bytes(binding) }, await cipherKey(key), bytes(JSON.stringify(value)));
  return `${base64url(iv)}.${base64url(new Uint8Array(cipher))}`;
}
export async function openAuth(value: string, key: string, binding: string): Promise<unknown> {
  const parts = value.split(".");
  if (parts.length !== 2) return fail();
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode64(parts[0]), additionalData: bytes(binding) }, await cipherKey(key), decode64(parts[1]));
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
}
export type VerifiedCustomerIdentity = { issuer: string; subject: string; email: string; expiresAt: number };
/** Verify the signature first. A decoded JWT alone is never an identity proof. */
export async function verifyCustomerIdToken(token: string, jwks: { keys?: Array<JsonWebKey & { kid?: string }> }, config: CustomerAuthConfig, nonce: string, now = Date.now()): Promise<VerifiedCustomerIdentity> {
  const parts = token.split(".");
  if (parts.length !== 3 || token.length > 16_000 || !Array.isArray(jwks.keys) || jwks.keys.length > 20) return fail();
  const read = (value: string) => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decode64(value)));
  const header = read(parts[0]);
  if (!header || header.alg !== "RS256" || typeof header.kid !== "string" || header.crit !== undefined || header.jku !== undefined || header.jwk !== undefined) return fail();
  const matches = jwks.keys.filter(key => key.kid === header.kid && key.kty === "RSA" && key.use === "sig" && (!key.alg || key.alg === "RS256"));
  if (matches.length !== 1 || typeof matches[0].n !== "string" || decode64(matches[0].n).byteLength < 256) return fail();
  const key = await crypto.subtle.importKey("jwk", matches[0], { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decode64(parts[2]), bytes(`${parts[0]}.${parts[1]}`))) return fail();
  const claims = read(parts[1]), second = Math.floor(now / 1000);
  if (!claims || claims.iss !== config.issuer || claims.aud !== config.clientId || claims.nonce !== nonce
    || typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 200
    || !Number.isSafeInteger(claims.exp) || claims.exp <= second || !Number.isSafeInteger(claims.iat) || claims.iat > second + 30
    || claims.iat < second - AUTH_WINDOW_MS / 1000 || claims.exp <= claims.iat
    || (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > second))
    || (claims.azp !== undefined && claims.azp !== config.clientId)) return fail();
  // Until the live provider contract proves a verified address, never guess one
  // from a GraphQL profile, an access token, a browser form or an unsigned claim.
  if (claims.email_verified !== true || typeof claims.email !== "string" || claims.email.length > 254
    || !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(claims.email)) return fail("email_unverified");
  return { issuer: claims.iss, subject: claims.sub, email: claims.email, expiresAt: claims.exp * 1000 };
}

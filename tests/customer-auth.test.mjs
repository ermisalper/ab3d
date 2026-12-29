import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const origin = "https://ab3d.example.test", shop = "offline-store.myshopify.com", issuer = "https://shopify.com/authentication/offline-shop";
const initialEnv = { ...process.env }, nativeFetch = globalThis.fetch;
const runtime = { headers: new Headers(), env: {} }; globalThis.__customerAuthOffline = runtime;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (["cloudflare:workers", "next/headers", "next/navigation"].includes(specifier)) return { url: `auth-offline:${specifier}`, shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(candidate)) return next(candidate.href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    const source = {
      "auth-offline:cloudflare:workers": "export const env = globalThis.__customerAuthOffline.env;",
      "auth-offline:next/headers": "export async function headers(){return globalThis.__customerAuthOffline.headers;}",
      "auth-offline:next/navigation": "export function redirect(url){throw new Error('redirect:'+url);}",
    }[url];
    return source ? { format: "module", source, shortCircuit: true } : next(url, context);
  },
});
const auth = await import("../app/customer-auth.ts");
const store = await import("../db/customer-auth.ts");
const { getCurrentUser, getChatGPTUser, requireChatGPTUser, chatGPTSignInPath } = await import("../app/chatgpt-auth.ts");
const { POST: start } = await import("../app/api/auth/start/route.ts");
const { POST: verifyCode } = await import("../app/api/auth/verify/route.ts");
const { GET: callback } = await import("../app/api/auth/callback/shopify/route.ts");
const { POST: logout } = await import("../app/api/auth/logout/route.ts");
const { GET: session } = await import("../app/api/auth/session/route.ts");
const { GET: account } = await import("../app/api/account/route.ts");
const { GET: designMetadata } = await import("../app/api/cappatex/designs/[id]/route.ts");
const signing = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const publicKey = { ...await crypto.subtle.exportKey("jwk", signing.publicKey), kid: "offline-key", use: "sig", alg: "RS256" };
let db, calls, nonce, tokenMutation, fetchMutation, mails;
class D1 {
  constructor() {
    this.sqlite = new DatabaseSync(":memory:"); this.sqlite.exec("PRAGMA foreign_keys=ON"); this.failBatch = false; this.uncertain = false;
    for (const name of readdirSync(new URL("../drizzle", import.meta.url)).filter(n => n.endsWith(".sql")).sort())
      this.sqlite.exec(readFileSync(new URL(`../drizzle/${name}`, import.meta.url), "utf8"));
  }
  prepare(sql) {
    const statement = (args = []) => ({ bind: (...values) => statement(values),
      first: async () => { const result = this.sqlite.prepare(sql).get(...args); return result ? { ...result } : null; },
      all: async () => ({ success: true, results: this.sqlite.prepare(sql).all(...args).map(r => ({ ...r })) }),
      run: async () => ({ success: true, meta: { changes: Number(this.sqlite.prepare(sql).run(...args).changes) } }),
    }); return statement();
  }
  async batch(statements) {
    this.sqlite.exec("BEGIN");
    try {
      const results = [];
      for (const statement of statements) { results.push(await statement.run()); if (this.failBatch) throw Error("PRIVATE_D1_DETAIL"); }
      this.sqlite.exec("COMMIT");
      return this.uncertain ? results.map(r => ({ ...r, success: false })) : results;
    } catch (error) { this.sqlite.exec("ROLLBACK"); throw error; }
  }
}
async function signedToken(changes = {}, headerChanges = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = auth.base64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", kid: publicKey.kid, ...headerChanges })));
  const payload = auth.base64url(new TextEncoder().encode(JSON.stringify({ iss: issuer, aud: "offline-client", sub: "offline-customer", nonce,
    iat: now, exp: now + 1800, email: "customer@example.test", email_verified: true, ...changes })));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signing.privateKey, new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${auth.base64url(new Uint8Array(signature))}`;
}
function request(path, body, cookie = "", requestOrigin = origin) {
  return new Request(`${origin}${path}`, { method: body === undefined ? "GET" : "POST", headers: {
    origin: requestOrigin, host: new URL(origin).host, cookie, "Content-Type": "application/json",
  }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
async function begin(cookie = "") {
  const response = await start(request("/api/auth/start", { provider: "shopify", returnTo: "/cappatex/gestaltungen" }, cookie));
  assert.equal(response.status, 200, await response.clone().text());
  const url = new URL((await response.json()).redirectUrl); nonce = url.searchParams.get("nonce");
  return { url, cookie: response.headers.getSetCookie()[0].split(";")[0], state: url.searchParams.get("state") };
}
const complete = flow => callback(request(`/api/auth/callback/shopify?state=${flow.state}&code=offline-code`, undefined, flow.cookie));
beforeEach(() => {
  process.env.CUSTOMER_AUTH_ENABLED = "true"; process.env.CUSTOMER_AUTH_ALLOWED_ORIGINS = origin;
  delete process.env.CUSTOMER_LOGIN_REDIRECT_ENABLED;
  process.env.SHOPIFY_CUSTOMER_CLIENT_ID = "offline-client"; process.env.SHOPIFY_CUSTOMER_ISSUER = issuer;
  process.env.SHOPIFY_CUSTOMER_ENDPOINT_ORIGINS = "https://shopify.com";
  process.env.SHOPIFY_STORE_DOMAIN = shop; process.env.CUSTOMER_AUTH_ENCRYPTION_KEY = "ab".repeat(32);
  for (const name of ["AB3D_OWNER_EMAILS", "AB3D_UNLIMITED_EMAILS", "CAPPATEX_GENERATION_ALLOWED_EMAILS"]) delete process.env[name];
  for (const key of ["EMAIL_CODE_LOGIN_ENABLED", "EMAIL_CODE_PROVIDER_APPROVED", "EMAIL_CODE_MAIL_PROVIDER", "BREVO_LOGIN_API_KEY", "AB3D_LOGIN_FROM_EMAIL", "CAPPATEX_LOGIN_FROM_EMAIL"]) delete process.env[key];
  db = new D1(); runtime.env.DB = db; runtime.headers = new Headers(); calls = []; mails = []; tokenMutation = {}; fetchMutation = null;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const override = await fetchMutation?.(String(url), init); if (override) return override;
    if (url === "https://api.brevo.com/v3/smtp/email") {
      assert.equal(init.redirect, "error"); assert.equal(init.headers["api-key"], "OFFLINE_BREVO_CREDENTIAL");
      const message = JSON.parse(init.body); mails.push(message);
      return Response.json({ messageId: "offline-message-id" }, { status: 201 });
    }
    if (url === `https://${shop}/.well-known/openid-configuration`) return Response.json({ issuer,
      authorization_endpoint: "https://shopify.com/offline/authorize", token_endpoint: "https://shopify.com/offline/token", jwks_uri: "https://shopify.com/offline/jwks" });
    if (url === "https://shopify.com/offline/token") {
      assert.equal(init.method, "POST"); assert.equal(init.redirect, "error");
      const form = init.body; assert.equal(form.get("grant_type"), "authorization_code");
      const challenge = await auth.pkceChallenge(form.get("code_verifier")); assert.ok(challenge);
      return Response.json({ id_token: await signedToken(tokenMutation), access_token: "OFFLINE_PROVIDER_BEARER", expires_in: 1800 });
    }
    if (url === "https://shopify.com/offline/jwks") return Response.json({ keys: [publicKey] });
    throw Error("Unexpected external URL");
  };
});
test("customer page redirect is opt-in, host-bound and keeps platform login for operator pages", async () => {
  runtime.headers = new Headers({ host: new URL(origin).host });
  const expectRedirect = (path, page, target = path) => assert.rejects(requireChatGPTUser(path), {
    message: `redirect:${page}?return_to=${encodeURIComponent(target)}`,
  });
  enableEmail();
  await expectRedirect("/konto", "/signin-with-chatgpt");
  process.env.CUSTOMER_LOGIN_REDIRECT_ENABLED = "true";
  await expectRedirect("/konto", "/anmelden");
  await expectRedirect("/sammlung", "/anmelden");
  await expectRedirect("/cappatex/sammlung", "/cappatex/anmelden");
  await expectRedirect("/cappatex/konto", "/cappatex/anmelden");
  await expectRedirect("/cappatex/gestaltungen?filter=1", "/cappatex/anmelden");
  for (const page of ["/betrieb", "/cappatex/betrieb", "/galerie/pruefung", "/cappatex/galerie/pruefung", "/new-page"]) {
    await expectRedirect(page, "/signin-with-chatgpt");
  }
  for (const target of ["https://outside.example.test", "//outside.example.test", "/\\outside.example.test"]) {
    await expectRedirect(target, "/signin-with-chatgpt", "/");
  }
  runtime.headers = new Headers({ host: "other.example.test", "x-forwarded-host": new URL(origin).host });
  await expectRedirect("/konto", "/signin-with-chatgpt");
  runtime.headers = new Headers({ host: new URL(origin).host });
  delete process.env.EMAIL_CODE_PROVIDER_APPROVED;
  await expectRedirect("/konto", "/signin-with-chatgpt");
  enableEmail(); delete process.env.CAPPATEX_LOGIN_FROM_EMAIL;
  await expectRedirect("/cappatex/gestaltungen", "/signin-with-chatgpt");
  await expectRedirect("/konto", "/anmelden");
  delete process.env.EMAIL_CODE_LOGIN_ENABLED;
  await expectRedirect("/konto", "/signin-with-chatgpt");
  enableEmail(); delete process.env.CUSTOMER_AUTH_ENABLED;
  await expectRedirect("/konto", "/signin-with-chatgpt");
  assert.deepEqual(calls, []);
});

test("guest entry to protected routes does not access D1 or providers", async () => {
  const resources = { params: Promise.resolve({ id: "offline-id" }) };
  const original = runtime.env.DB;
  let storageAccesses = 0;
  runtime.env.DB = new Proxy({}, { get() { storageAccesses++; throw Error("unexpected storage access"); } });
  runtime.headers = new Headers({ host: new URL(origin).host });
  process.env.CAPPATEX_CHECKOUT_ENABLED = "true";
  const routes = [
    ["account", "GET", 401], ["account", "POST", 401], ["orders", "GET", 401],
    ["production-orders", "GET", 401], ["production-orders", "POST", 401], ["production-orders", "PATCH", 401],
    ["ab3d/operations", "GET", 401], ["ab3d/operations/[id]", "GET", 401], ["ab3d/operations/[id]", "PATCH", 401],
    ["ab3d/operations/[id]/offer", "GET", 401], ["ab3d/operations/[id]/offer", "PUT", 401],
    ["ab3d/operations/[id]/file", "GET", 401], ["checkout-reservations", "GET", 401],
    ["cappatex/operations", "GET", 403], ["cappatex/audit", "GET", 403],
    ["cappatex", "POST", 401], ["cappatex/upload", "POST", 401], ["cappatex/checkout", "POST", 401],
    ["cappatex/preparations", "GET", 401], ["cappatex/preparations", "POST", 401],
    ["cappatex/preparations/[id]", "GET", 401], ["cappatex/designs/[id]", "GET", 401], ["cappatex/artwork/[id]", "GET", 401],
    ["meshy", "POST", 401], ["meshy", "GET", 401], ["token-purchases", "GET", 401], ["token-purchases/checkout", "POST", 401],
    ["creations?scope=mine", "GET", 401], ["creations?scope=review", "GET", 401], ["creations/[id]", "POST", 401],
  ];
  try {
    for (const [path, method, status] of routes) {
      const [modulePath] = path.split("?");
      const handler = (await import(`../app/api/${modulePath}/route.ts`))[method];
      const req = new Request(`${origin}/api/${path.replace("[id]", "offline-id")}`, {
        method, headers: { Origin: origin, "Content-Type": "application/json" }, ...(method === "GET" ? {} : { body: "{}" }),
      });
      assert.equal((await handler(req, resources)).status, status, `${method} /api/${path}`);
    }
    assert.equal(storageAccesses, 0);
    assert.deepEqual(calls, []);
  } finally { runtime.env.DB = original; }
});

function enableEmail() {
  process.env.EMAIL_CODE_LOGIN_ENABLED = "true"; process.env.EMAIL_CODE_PROVIDER_APPROVED = "true";
  process.env.EMAIL_CODE_MAIL_PROVIDER = "brevo"; process.env.BREVO_LOGIN_API_KEY = "OFFLINE_BREVO_CREDENTIAL";
  process.env.AB3D_LOGIN_FROM_EMAIL = "login@ab3d.example.test"; process.env.CAPPATEX_LOGIN_FROM_EMAIL = "login@cappatex.example.test";
}
async function beginEmail(email = "customer@example.test", brand = "cappatex", cookie = "") {
  const response = await start(request("/api/auth/start", { email, brand, returnTo: brand === "cappatex" ? "/cappatex/sammlung" : "/konto" }, cookie));
  assert.equal(response.status, 202, await response.clone().text());
  const body = await response.json();
  assert.deepEqual(Object.keys(body).sort(), ["ok", "challengeId", "expiresInSeconds", "resendAfterSeconds"].sort());
  assert.equal(body.ok, true); assert.ok(body.expiresInSeconds > 0 && body.expiresInSeconds <= 600);
  assert.ok(body.resendAfterSeconds >= 0 && body.resendAfterSeconds <= 60);
  const code = mails.at(-1).textContent.match(/Anmeldecode: (\d{6})/)[1];
  assert.doesNotMatch(JSON.stringify(body), new RegExp(`"${code}"`));
  return { id: body.challengeId, cookie: response.headers.getSetCookie()[0].split(";")[0], code };
}
const finishEmail = (flow, code = flow.code) => verifyCode(request("/api/auth/verify", { challengeId: flow.id, code }, flow.cookie));
afterEach(() => {
  db.sqlite.close(); globalThis.fetch = nativeFetch;
  for (const key of Object.keys(process.env)) if (!Object.hasOwn(initialEnv, key)) delete process.env[key];
  Object.assign(process.env, initialEnv);
});
after(() => { hooks.deregister(); delete globalThis.__customerAuthOffline; });

test("disabled customer login performs no provider/database writes and preserves the existing platform identity", async () => {
  process.env.CUSTOMER_AUTH_ENABLED = "false";
  const result = await start(request("/api/auth/start", { provider: "shopify", returnTo: "/konto" }));
  assert.equal(result.status, 503); assert.equal(calls.length, 0);
  runtime.headers = new Headers({ "oai-authenticated-user-email": "legacy@example.test" });
  assert.equal((await getChatGPTUser()).email, "legacy@example.test");
  assert.equal((await getCurrentUser()).provider, "chatgpt");
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_auth_challenges").get().n, 0);
});
test("start rejects cross-origin, oversized, malformed and browser identity/price fields before all provider reads", async () => {
  for (const body of [null, [], { provider: "other", returnTo: "/" }, { provider: "shopify", returnTo: "/", email: "operator@example.test" },
    { provider: "shopify", returnTo: "/", tokens: 50 }, { provider: "shopify", returnTo: "/".repeat(3000) }])
    assert.equal((await start(request("/api/auth/start", body))).status, 400);
  assert.equal((await start(request("/api/auth/start", { provider: "shopify", returnTo: "/" }, "", "https://foreign.example.test"))).status, 403);
  assert.equal(calls.length, 0);
});
test("PKCE, state and browser binding are random; only encrypted transient values and hashes are stored", async () => {
  const a = await begin(), b = await begin();
  assert.notEqual(a.state, b.state); assert.notEqual(a.cookie, b.cookie);
  assert.equal(a.url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(a.url.searchParams.get("redirect_uri"), `${origin}${auth.AUTH_CALLBACK}`);
  const row = db.sqlite.prepare("SELECT * FROM customer_auth_challenges WHERE state_hash=?").get(await auth.authHash(a.state));
  assert.doesNotMatch(JSON.stringify(row), new RegExp(a.state)); assert.doesNotMatch(row.encrypted_payload, new RegExp(nonce));
  const stored = await auth.openAuth(row.encrypted_payload, process.env.CUSTOMER_AUTH_ENCRYPTION_KEY, `${origin}:${row.state_hash}`);
  assert.equal(await auth.pkceChallenge(stored.verifier), a.url.searchParams.get("code_challenge"));
  await assert.rejects(auth.openAuth(row.encrypted_payload, process.env.CUSTOMER_AUTH_ENCRYPTION_KEY, "wrong binding"));
  await assert.rejects(auth.openAuth(row.encrypted_payload, "cd".repeat(32), `${origin}:${row.state_hash}`));
});
test("a complete signed offline login retains the existing paid account, tokens, ledger and designs", async () => {
  db.sqlite.prepare("INSERT INTO accounts(email,display_name,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,'Legacy name',73,'complete','active',1,2)").run("customer@example.test");
  db.sqlite.prepare("INSERT INTO token_ledger(email,delta,reason,created_at) VALUES(?,73,'offline prior credit',1)").run("customer@example.test");
  db.sqlite.prepare(`INSERT INTO cappatex_designs(id,email,prompt,production_prompt,style,product_key,preview_base64,status,created_at,updated_at)
    VALUES('CPX-AAAAAAAAAAAA',?,'offline motif','offline prompt','Minimal','test','','preview_ready',1,2)`).run("customer@example.test");
  const before = db.sqlite.prepare("SELECT * FROM accounts").all();
  const beforeDesigns = db.sqlite.prepare("SELECT * FROM cappatex_designs").all();
  const flow = await begin(), result = await complete(flow);
  assert.equal(result.status, 303, await result.clone().text()); assert.equal(result.headers.get("location"), `${origin}/cappatex/gestaltungen`);
  const cookies = result.headers.getSetCookie(); assert.match(cookies[0], /Secure; HttpOnly; SameSite=Lax/);
  assert.deepEqual(db.sqlite.prepare("SELECT * FROM accounts").all(), before);
  assert.deepEqual(db.sqlite.prepare("SELECT * FROM cappatex_designs").all(), beforeDesigns);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM token_ledger").get().n, 1);
  const sessions = db.sqlite.prepare("SELECT * FROM customer_auth_sessions").all();
  assert.equal(sessions.length, 1); assert.doesNotMatch(JSON.stringify(sessions), /OFFLINE_PROVIDER_BEARER/);
  runtime.headers = new Headers({ cookie: cookies[0].split(";")[0], host: new URL(origin).host });
  assert.equal((await getCurrentUser()).provider, "shopify");
  const accountResponse = await account(); assert.equal(accountResponse.status, 200);
  assert.equal((await accountResponse.json()).account.tokenBalance, 73);
  const identity = await session(); assert.equal((await identity.json()).signedIn, true);
  const savedCookie = cookies[0].split(";")[0];
  const revoked = await logout(request("/api/auth/logout", {}, savedCookie)); assert.equal(revoked.status, 204);
  assert.equal(await getCurrentUser(), null); assert.ok(db.sqlite.prepare("SELECT revoked_at FROM customer_auth_sessions").get().revoked_at);
});
test("new customer accounts receive zero tokens and no new subscription or ledger credit", async () => {
  assert.equal((await complete(await begin())).status, 303);
  assert.equal(db.sqlite.prepare("SELECT token_balance,plan,subscription_status FROM accounts").get().token_balance, 0);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM token_ledger").get().n, 0);
});
test("a new confirmed login rotates the old local session and issuer changes invalidate existing sessions", async () => {
  const first = await complete(await begin()), oldCookie = first.headers.getSetCookie()[0].split(";")[0];
  const flow = await begin(), next = await callback(request(`/api/auth/callback/shopify?state=${flow.state}&code=offline-code`, undefined, `${flow.cookie}; ${oldCookie}`));
  assert.equal(next.status, 303);
  runtime.headers = new Headers({ host: new URL(origin).host, cookie: oldCookie }); assert.equal(await getCurrentUser(), null);
  runtime.headers = new Headers({ host: new URL(origin).host, cookie: next.headers.getSetCookie()[0].split(";")[0] });
  assert.equal((await getCurrentUser()).email, "customer@example.test");
  process.env.SHOPIFY_CUSTOMER_ISSUER = "https://shopify.com/authentication/another-shop";
  assert.equal(await getCurrentUser(), null);
});
test("foreign browser, wrong state, wrong host, expired and replayed callbacks never exchange a code twice", async () => {
  const flow = await begin();
  assert.equal((await callback(request(`/api/auth/callback/shopify?state=${flow.state}&code=offline`, undefined, `${auth.CUSTOMER_BROWSER_COOKIE}=${auth.authRandom()}`))).status, 400);
  assert.equal((await callback(request(`/api/auth/callback/shopify?state=${auth.authRandom()}&code=offline`, undefined, flow.cookie))).status, 400);
  const results = await Promise.all([complete(flow), complete(flow)]);
  assert.deepEqual(results.map(r => r.status).sort(), [303, 400]);
  assert.equal(calls.filter(c => c.init.method === "POST").length, 1);
  const expired = await begin(); db.sqlite.exec("UPDATE customer_auth_challenges SET expires_at=0");
  assert.equal((await complete(expired)).status, 400);
  assert.equal(calls.filter(c => c.init.method === "POST").length, 1);
});
test("provider/client configuration changes cannot reuse a pending login transaction", async () => {
  const flow = await begin(), previousCalls = calls.length;
  process.env.SHOPIFY_CUSTOMER_CLIENT_ID = "another-client";
  assert.equal((await complete(flow)).status, 400);
  assert.equal(calls.length, previousCalls, "No code forwarded after a transaction/client mismatch.");
});
for (const [label, changes] of Object.entries({ wrongIssuer: { iss: "https://attacker.example" }, wrongAudience: { aud: "other" },
  wrongNonce: { nonce: "wrong" }, expired: { exp: 1 }, future: { iat: 4_000_000_000 }, unverified: { email_verified: false },
  missingVerified: { email_verified: null }, malformedEmail: { email: "customer\n@example.test" } })) {
  test(`signed but unacceptable identity is rejected: ${label}`, async () => {
    tokenMutation = changes; const result = await complete(await begin());
    assert.equal(result.status, 400); assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM accounts").get().n, 0);
    assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_auth_sessions").get().n, 0);
  });
}
test("signature tampering, none algorithm, duplicate signing keys and token-directed key URLs are rejected", async () => {
  nonce = auth.authRandom(); const config = auth.customerAuthConfig(origin, process.env), token = await signedToken();
  const parts = token.split("."); parts[1] = auth.base64url(new TextEncoder().encode(JSON.stringify({ email_verified: true, email: "operator@example.test" })));
  await assert.rejects(auth.verifyCustomerIdToken(parts.join("."), { keys: [publicKey] }, config, nonce));
  for (const header of [{ alg: "none" }, { jku: "https://attacker.example" }, { crit: ["unknown"] }])
    await assert.rejects(auth.verifyCustomerIdToken(await signedToken({}, header), { keys: [publicKey] }, config, nonce));
  await assert.rejects(auth.verifyCustomerIdToken(token, { keys: [publicKey, publicKey] }, config, nonce));
});
test("discovery cannot redirect bearer tokens or codes to an unconfigured origin", async () => {
  fetchMutation = url => url.includes("openid-configuration") ? Response.json({ issuer, authorization_endpoint: "https://attacker.example/authorize", token_endpoint: "https://attacker.example/token" }) : null;
  const result = await start(request("/api/auth/start", { provider: "shopify", returnTo: "/" }));
  assert.equal(result.status, 503); assert.equal(calls.length, 1);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_auth_challenges").get().n, 0);
});
test("ambiguous provider or D1 outcomes stay closed without auto-retry and expose no internal error", async () => {
  for (const mode of ["provider202", "providerTransport", "dbRollback", "dbReceipt"]) {
    const flow = await begin(); db.failBatch = mode === "dbRollback"; db.uncertain = mode === "dbReceipt";
    fetchMutation = url => { if (!url.endsWith("/token")) return null;
      if (mode === "provider202") return new Response("PRIVATE_PROVIDER_DETAIL", { status: 202 });
      if (mode === "providerTransport") throw Error("PRIVATE_PROVIDER_DETAIL"); return null; };
    const result = await complete(flow); assert.notEqual(result.status, 303); assert.equal(result.headers.get("set-cookie"), null);
    assert.doesNotMatch(await result.text(), /PRIVATE_/);
    const previous = calls.filter(c => c.init.method === "POST").length;
    assert.equal((await complete(flow)).status, 400); assert.equal(calls.filter(c => c.init.method === "POST").length, previous);
  }
});
test("case collisions, changed subject email and protected operator/pilot emails require explicit account linking", async () => {
  db.sqlite.prepare("INSERT INTO accounts(email,token_balance,created_at,updated_at) VALUES(?,73,1,1)").run("Customer@example.test");
  assert.equal((await complete(await begin())).status, 400);
  assert.equal(db.sqlite.prepare("SELECT token_balance FROM accounts").get().token_balance, 73);
  db.sqlite.exec("DELETE FROM accounts");
  for (const name of ["AB3D_OWNER_EMAILS", "AB3D_UNLIMITED_EMAILS", "CAPPATEX_GENERATION_ALLOWED_EMAILS"]) {
    process.env[name] = "customer@example.test";
    assert.equal((await complete(await begin())).status, 400); delete process.env[name];
  }
  assert.equal((await complete(await begin())).status, 303);
  tokenMutation = { email: "changed@example.test" };
  assert.equal((await complete(await begin())).status, 400);
  assert.equal(db.sqlite.prepare("SELECT email FROM customer_auth_identities").get().email, "customer@example.test");
});
test("sessions are opaque, host-bound, expiring and do not fall back to a different platform account", async () => {
  const response = await complete(await begin()), cookie = response.headers.getSetCookie()[0].split(";")[0];
  runtime.headers = new Headers({ cookie, host: "other.example.test", "x-ab3d-request-origin": origin });
  assert.equal(await getCurrentUser(), null);
  runtime.headers = new Headers({ cookie, host: new URL(origin).host, "oai-authenticated-user-email": "other@example.test" });
  assert.equal(await getCurrentUser(), null);
  runtime.headers = new Headers({ cookie: `${cookie}; ${cookie}`, host: new URL(origin).host }); assert.equal(await getCurrentUser(), null);
  runtime.headers = new Headers({ cookie, host: new URL(origin).host });
  db.sqlite.exec("UPDATE customer_auth_sessions SET expires_at=0"); assert.equal(await getCurrentUser(), null);
  assert.equal((await logout(request("/api/auth/logout", {}, cookie, "https://foreign.example.test"))).status, 403);
});
test("the persistent admission gate bounds one browser and concurrent global starts", async () => {
  const browser = auth.authRandom(), now = Date.now();
  const data = () => ({ browser, state: auth.authRandom(), origin, encrypted: "offline" });
  const results = await Promise.allSettled(Array.from({ length: 7 }, () => store.reserveCustomerLogin(db, data(), now)));
  assert.equal(results.filter(r => r.status === "fulfilled").length, 5);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_auth_challenges").get().n, 5);
  await store.reserveCustomerLogin(db, data(), now + auth.AUTH_WINDOW_MS + 1);
});
test("return paths cannot leave the origin or loop through auth, and ChatGPT start stays available", async () => {
  for (const value of ["//evil.example", "/\\evil.example", "/api/auth/start", "https://evil.example", "/callback", "/\nfoo"])
    assert.equal(auth.safeAuthReturn(value), "/");
  assert.equal(auth.safeAuthReturn("/cappatex/gestaltungen?x=1#studio"), "/cappatex/gestaltungen?x=1#studio");
  const response = await start(request("/api/auth/start", { provider: "chatgpt", returnTo: "/konto" }));
  assert.equal(response.status, 200); assert.match((await response.json()).redirectUrl, /^\/signin-with-chatgpt/);
  assert.equal(calls.length, 0);
});
test("the generated schema-only auth migration preserves legacy rows and rolls back fully on interruption", () => {
  const legacy = new DatabaseSync(":memory:");
  try {
    const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter(n => n.endsWith(".sql")).sort();
    for (const file of files.filter(n => n < "0017_")) legacy.exec(readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8"));
    legacy.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'complete','active',1,2)").run("legacy@example.test");
    const before = legacy.prepare("SELECT * FROM accounts").all(), sql = files.filter(n => n >= "0017_").map(file => readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8")).join("\n");
    assert.ok(sql.replace(/-->[^\r\n]*/g, "").split(";").filter(statement => statement.trim())
      .every(statement => /^\s*CREATE (?:UNIQUE )?(?:TABLE|INDEX)\b/.test(statement)), "Only schema additions, no data updates or column replacement.");
    legacy.exec("BEGIN"); legacy.exec(sql); legacy.exec("ROLLBACK");
    assert.equal(legacy.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='customer_auth_sessions'").get().n, 0);
    assert.deepEqual(legacy.prepare("SELECT * FROM accounts").all(), before);
    legacy.exec(sql); assert.deepEqual(legacy.prepare("SELECT * FROM accounts").all(), before);
    assert.deepEqual(legacy.prepare("PRAGMA foreign_key_check").all(), []);
  } finally { legacy.close(); }
});

test("Cloudflare rejects platform headers and alternative providers before any external request", async () => {
  process.env.CAPPATEX_HOST_MODE = "cloudflare";
  runtime.headers = new Headers({ host: new URL(origin).host, "oai-authenticated-user-email": "owner@example.test" });
  process.env.CAPPATEX_GENERATION_ALLOWED_EMAILS = "owner@example.test";
  assert.equal(await getCurrentUser(), null);
  assert.equal((await account()).status, 401);
  assert.equal((await (await session()).json()).signedIn, false);
  assert.equal((await (await import("../app/api/cappatex/operations/route.ts")).GET()).status, 403);
  assert.equal((await (await import("../app/api/cappatex/artwork/[id]/route.ts")).GET(
    request("/api/cappatex/artwork/CPX-AAAAAAAAAAAA"), { params: Promise.resolve({ id: "CPX-AAAAAAAAAAAA" }) })).status, 401);
  for (const provider of ["chatgpt", "shopify"]) {
    assert.equal((await start(request("/api/auth/start", { provider, returnTo: "/cappatex/konto" }))).status, 503);
  }
  assert.equal((await callback(request("/api/auth/callback/shopify"))).status, 503);
  assert.equal((await start(request("/api/auth/start", { email: "customer@example.test", brand: "cappatex", returnTo: "/cappatex" }))).status, 503);
  assert.deepEqual(calls, []);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM accounts").get().n, 0);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_email_codes").get().n, 0);
  await assert.rejects(requireChatGPTUser("/cappatex/konto"), { message: "redirect:/cappatex" });
  assert.equal(chatGPTSignInPath("/cappatex/konto"), "");
  enableEmail();
  process.env.CUSTOMER_LOGIN_REDIRECT_ENABLED = "true";
  await assert.rejects(requireChatGPTUser("/cappatex/konto"), { message: "redirect:/cappatex/anmelden?return_to=%2Fcappatex%2Fkonto" });
  await assert.rejects(requireChatGPTUser("/cappatex/betrieb"), { message: "redirect:/cappatex" });
  assert.equal((await start(request("/api/auth/start", { email: "customer@example.test", brand: "ab3d", returnTo: "/konto" }))).status, 503);
  assert.deepEqual(calls, []);
});

test("Cloudflare accepts only the verified email session on the intended host and honours logout", async () => {
  const shopify = await complete(await begin());
  assert.equal(shopify.status, 303);
  const otherCookie = shopify.headers.getSetCookie()[0].split(";")[0];
  process.env.CAPPATEX_HOST_MODE = "cloudflare";
  enableEmail();
  runtime.headers = new Headers({ host: new URL(origin).host, cookie: otherCookie });
  assert.equal(await getCurrentUser(), null);
  const result = await finishEmail(await beginEmail("new@example.test"));
  assert.equal(result.status, 200);
  const cookie = result.headers.getSetCookie()[0].split(";")[0];
  runtime.headers = new Headers({ host: new URL(origin).host, cookie });
  assert.equal((await getCurrentUser()).provider, "email-code");
  assert.equal((await (await account()).json()).account.tokenBalance, 0);
  runtime.headers.set("oai-authenticated-user-email", "owner@example.test");
  assert.equal(await getCurrentUser(), null);
  runtime.headers.delete("oai-authenticated-user-email");
  runtime.headers.set("host", "different.example.test");
  assert.equal(await getCurrentUser(), null);
  runtime.headers.set("host", new URL(origin).host);
  process.env.EMAIL_CODE_LOGIN_ENABLED = "false";
  assert.equal(await getCurrentUser(), null);
  process.env.EMAIL_CODE_LOGIN_ENABLED = "true";
  assert.equal((await logout(request("/api/auth/logout", {}, cookie))).status, 204);
  assert.equal(await getCurrentUser(), null);
});

test("D.4 stays unavailable without mail-provider approval and never sends or reserves a code", async () => {
  const result = await start(request("/api/auth/start", { email: "customer@example.test", brand: "ab3d", returnTo: "/konto" }));
  assert.equal(result.status, 503); assert.deepEqual(await result.json(), { error: "login_unavailable" });
  assert.equal(calls.length, 0); assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_email_codes").get().n, 0);
  enableEmail(); process.env.EMAIL_CODE_PROVIDER_APPROVED = "false";
  assert.equal((await start(request("/api/auth/start", { email: "customer@example.test", brand: "ab3d", returnTo: "/konto" }))).status, 503);
  assert.equal(calls.length, 0);
});
for (const brand of ["ab3d", "cappatex"]) test(`D.4 ${brand}: real start/verify/session/account/logout routes with simulated mail preserve paid tokens and files`, async () => {
  enableEmail();
  // Direct code login needs no Shopify client ID, discovery, JWT or provider bearer token.
  delete process.env.SHOPIFY_CUSTOMER_CLIENT_ID; delete process.env.SHOPIFY_CUSTOMER_ISSUER;
  db.sqlite.prepare("INSERT INTO accounts(email,token_balance,plan,subscription_status,created_at,updated_at) VALUES(?,73,'complete','active',1,2)").run("customer@example.test");
  const before = db.sqlite.prepare("SELECT * FROM accounts").all();
  const flow = await beginEmail("customer@example.test", brand);
  assert.equal(mails[0].sender.name, brand === "ab3d" ? "AB3D Swiss" : "CAPPATEX");
  const legalBase = `https://ab3d-swiss-design.berk-ermis.chatgpt.site${brand === "cappatex" ? "/cappatex" : ""}/recht`;
  assert.ok(mails[0].textContent.includes(`Datenschutz: ${legalBase}/datenschutz`));
  assert.ok(mails[0].textContent.includes(`Impressum: ${legalBase}/impressum`));
  assert.equal(mails[0].sender.email, process.env[brand === "ab3d" ? "AB3D_LOGIN_FROM_EMAIL" : "CAPPATEX_LOGIN_FROM_EMAIL"]);
  const persisted = JSON.stringify(db.sqlite.prepare("SELECT * FROM customer_email_codes").all());
  assert.doesNotMatch(persisted, /customer@example\.test/); assert.doesNotMatch(persisted, new RegExp(`"${flow.code}"`));
  const result = await finishEmail(flow); assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { ok: true, returnTo: brand === "ab3d" ? "/konto" : "/cappatex/sammlung" });
  assert.deepEqual(db.sqlite.prepare("SELECT * FROM accounts").all(), before);
  const cookie = result.headers.getSetCookie()[0].split(";")[0]; assert.notEqual(cookie, flow.cookie);
  runtime.headers = new Headers({ cookie, host: new URL(origin).host });
  assert.equal((await getCurrentUser()).provider, "email-code");
  assert.equal((await (await account()).json()).account.tokenBalance, 73);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM token_ledger").get().n, 0);
  assert.equal((await finishEmail(flow)).status, 400);
  assert.equal((await logout(request("/api/auth/logout", {}, cookie))).status, 204); assert.equal(await getCurrentUser(), null);
  assert.ok(calls.every(c => c.url === "https://api.brevo.com/v3/smtp/email"));
});
test("D.4 start is neutral for new and existing accounts; new verified users receive zero tokens", async () => {
  enableEmail();
  db.sqlite.prepare("INSERT INTO accounts(email,token_balance,created_at,updated_at) VALUES(?,73,1,1)").run("existing@example.test");
  const prior = await beginEmail("existing@example.test"), fresh = await beginEmail("fresh@example.test");
  assert.equal(prior.id.length, fresh.id.length); assert.equal((await finishEmail(fresh)).status, 200);
  assert.equal(db.sqlite.prepare("SELECT token_balance FROM accounts WHERE email='fresh@example.test'").get().token_balance, 0);
  assert.equal(db.sqlite.prepare("SELECT token_balance FROM accounts WHERE email='existing@example.test'").get().token_balance, 73);
});
test("D.4 syntax, origin and forged identity fields are rejected before mail or account writes", async () => {
  enableEmail();
  for (const body of [{ email: "no-email", brand: "ab3d", returnTo: "/" }, { email: "a@example.test", brand: "other", returnTo: "/" },
    { email: "a@example.test", brand: "ab3d", returnTo: "/", tokens: 100 }]) {
    const result = await start(request("/api/auth/start", body)); assert.equal(result.status, 400); assert.equal((await result.json()).error, "invalid_email");
  }
  assert.equal((await start(request("/api/auth/start", { email: "a@example.test", brand: "ab3d", returnTo: "/" }, "", "https://foreign.example.test"))).status, 403);
  assert.equal((await verifyCode(request("/api/auth/verify", { challengeId: auth.authRandom(), code: "123456" }, "", "https://foreign.example.test"))).status, 403);
  assert.equal(mails.length, 0); assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM accounts").get().n, 0);
});
test("D.4 invalid, expired, stolen and over-attempted codes cannot create a session", async () => {
  enableEmail(); const flow = await beginEmail();
  const wrong = flow.code === "000000" ? "000001" : "000000";
  const stolen = await verifyCode(request("/api/auth/verify", { challengeId: flow.id, code: flow.code }, `${auth.CUSTOMER_BROWSER_COOKIE}=${auth.authRandom()}`));
  assert.equal(stolen.status, 400); assert.equal(db.sqlite.prepare("SELECT attempts FROM customer_email_codes").get().attempts, 0);
  for (let attempt = 1; attempt <= 4; attempt++) {
    const result = await finishEmail(flow, wrong); assert.equal(result.status, 400); assert.deepEqual(await result.json(), { error: "invalid_code", attemptsRemaining: 5 - attempt });
  }
  assert.equal((await finishEmail(flow, wrong)).status, 429); assert.equal((await finishEmail(flow)).status, 429);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM customer_auth_sessions").get().n, 0);
  db.sqlite.exec("UPDATE customer_email_codes SET expires_at=0");
  const expired = await finishEmail(flow); assert.equal(expired.status, 410); assert.equal((await expired.json()).error, "code_expired");
});
test("D.4 simultaneous verification consumes the correct code once and rotates any previous session", async () => {
  enableEmail(); const flow = await beginEmail();
  const results = await Promise.all([finishEmail(flow), finishEmail(flow)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  const firstCookie = results.find(r => r.status === 200).headers.getSetCookie()[0].split(";")[0];
  db.sqlite.exec("UPDATE customer_email_codes SET created_at=created_at-61000");
  const next = await beginEmail("customer@example.test", "cappatex", flow.cookie);
  const result = await verifyCode(request("/api/auth/verify", { challengeId: next.id, code: next.code }, `${next.cookie}; ${firstCookie}`));
  assert.equal(result.status, 200);
  runtime.headers = new Headers({ cookie: firstCookie, host: new URL(origin).host }); assert.equal(await getCurrentUser(), null);
  runtime.headers = new Headers({ cookie: result.headers.getSetCookie()[0].split(";")[0], host: new URL(origin).host });
  assert.equal((await getCurrentUser()).email, "customer@example.test");
});
test("D.4 cooldown and daily cap prevent unbounded sends and do not invalidate a valid previous code on failed delivery", async () => {
  enableEmail(); const old = await beginEmail();
  const retry = await start(request("/api/auth/start", { email: "customer@example.test", brand: "cappatex", returnTo: "/" }, old.cookie));
  assert.equal(retry.status, 429); assert.equal((await retry.json()).error, "rate_limited"); assert.equal(mails.length, 1);
  db.sqlite.exec("UPDATE customer_email_codes SET created_at=created_at-61000");
  fetchMutation = url => { if (url === "https://api.brevo.com/v3/smtp/email") throw Error("PRIVATE_MAIL_DETAIL"); return null; };
  const failed = await start(request("/api/auth/start", { email: "customer@example.test", brand: "cappatex", returnTo: "/" }, old.cookie));
  assert.equal(failed.status, 503); assert.doesNotMatch(await failed.text(), /PRIVATE/);
  assert.equal((await finishEmail(old)).status, 200, "Only a confirmed new delivery can supersede the old code.");
  const insert = db.sqlite.prepare("INSERT INTO customer_email_codes(id,email_hash,browser_hash,origin,brand,code_hash,encrypted_payload,created_at,expires_at) VALUES(?,'offline','offline',?,'ab3d','offline','offline',?,?)");
  for (let i = 0; i < 100; i++) insert.run(auth.authRandom(), origin, Date.now(), Date.now() + 600000);
  fetchMutation = null; const before = calls.length;
  const capped = await start(request("/api/auth/start", { email: "another@example.test", brand: "ab3d", returnTo: "/" }));
  assert.equal(capped.status, 429); assert.equal(calls.length, before);
});
test("D.4 confirmed resend invalidates the previous code, while cases and operator mailboxes do not merge or gain rights", async () => {
  enableEmail(); const old = await beginEmail();
  db.sqlite.exec("UPDATE customer_email_codes SET created_at=created_at-61000");
  const fresh = await beginEmail("customer@example.test", "cappatex", old.cookie);
  assert.equal((await finishEmail(old)).status, 400); assert.equal((await finishEmail(fresh)).status, 200);
  const operator = await beginEmail("operator@example.test"); process.env.AB3D_OWNER_EMAILS = "operator@example.test";
  assert.equal((await finishEmail(operator)).status, 503);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM accounts WHERE email='operator@example.test'").get().n, 0);
  db.sqlite.prepare("INSERT INTO accounts(email,token_balance,created_at,updated_at) VALUES('Case@example.test',73,1,1)").run();
  const collision = await beginEmail("case@example.test"); assert.equal((await finishEmail(collision)).status, 503);
  assert.equal(db.sqlite.prepare("SELECT token_balance FROM accounts WHERE email='Case@example.test'").get().token_balance, 73);
});
test("D.4 provider uncertainty and unconfirmed D1 activation never return a fabricated challenge receipt", async () => {
  enableEmail();
  fetchMutation = url => url === "https://api.brevo.com/v3/smtp/email" ? Response.json({ messageId: "offline" }, { status: 202 }) : null;
  const response = await start(request("/api/auth/start", { email: "unknown@example.test", brand: "ab3d", returnTo: "/konto" }));
  assert.equal(response.status, 503); assert.equal(response.headers.get("set-cookie"), null);
  assert.equal(db.sqlite.prepare("SELECT delivery_state FROM customer_email_codes").get().delivery_state, "sending");
  fetchMutation = null; db.uncertain = true;
  const unconfirmed = await start(request("/api/auth/start", { email: "another@example.test", brand: "ab3d", returnTo: "/konto" }));
  assert.equal(unconfirmed.status, 503); assert.equal(unconfirmed.headers.get("set-cookie"), null);
});
test("D.4 a challenge expiring during provider handoff is not activated or reported as usable", async () => {
  enableEmail();
  fetchMutation = url => { if (url !== "https://api.brevo.com/v3/smtp/email") return null;
    db.sqlite.exec("UPDATE customer_email_codes SET expires_at=0"); return Response.json({ messageId: "offline" }, { status: 201 }); };
  const result = await start(request("/api/auth/start", { email: "unknown@example.test", brand: "ab3d", returnTo: "/konto" }));
  assert.equal(result.status, 503); assert.equal(result.headers.get("set-cookie"), null);
  assert.equal(db.sqlite.prepare("SELECT delivery_state FROM customer_email_codes").get().delivery_state, "sending");
});
test("D.4 cookies cannot cross the two brand origins, and a verified customer cannot read another customer's design", async () => {
  enableEmail(); const otherOrigin = "https://cappatex.example.test";
  process.env.CUSTOMER_AUTH_ALLOWED_ORIGINS = `${origin},${otherOrigin}`;
  const flow = await beginEmail(), result = await finishEmail(flow), cookie = result.headers.getSetCookie()[0].split(";")[0];
  runtime.headers = new Headers({ cookie, host: new URL(otherOrigin).host }); assert.equal(await getCurrentUser(), null);
  const stolen = new Request(`${otherOrigin}/api/auth/verify`, { method: "POST", headers: { origin: otherOrigin, cookie: flow.cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ challengeId: flow.id, code: flow.code }) });
  assert.equal((await verifyCode(stolen)).status, 400);
  runtime.headers = new Headers({ cookie, host: new URL(origin).host });
  db.sqlite.prepare("INSERT INTO accounts(email,token_balance,created_at,updated_at) VALUES('other@example.test',73,1,1)").run();
  db.sqlite.prepare(`INSERT INTO cappatex_designs(id,email,prompt,production_prompt,style,product_key,preview_base64,status,artwork_key,artwork_sha256,
    artwork_width,artwork_height,preview_key,preview_sha256,created_at,updated_at)
    VALUES('CPX-BBBBBBBBBBBB','other@example.test','','','Upload','test','','preview_ready','private/original.png',?,512,512,'private/preview.png',?,1,1)`)
    .run("a".repeat(64), "b".repeat(64));
  const foreign = await designMetadata(request("/api/cappatex/designs/CPX-BBBBBBBBBBBB"), { params: Promise.resolve({ id: "CPX-BBBBBBBBBBBB" }) });
  assert.equal(foreign.status, 404); assert.doesNotMatch(await foreign.text(), /private\/|other@example/);
  assert.ok(calls.every(c => c.url === "https://api.brevo.com/v3/smtp/email"));
});

// Optional cross-PR probe: pass an explicit, locally materialized actual frontend
// adapter. CI remains self-contained; no network/git lookup or skipped test.
if (process.env.AB3D_FRONTEND_AUTH_CLIENT || existsSync(new URL("../app/login/auth-client.ts", import.meta.url))) test("actual Claude D.4 auth-client interoperates with the real backend routes and simulated provider", async () => {
  enableEmail(); const client = await import(process.env.AB3D_FRONTEND_AUTH_CLIENT ? pathToFileURL(process.env.AB3D_FRONTEND_AUTH_CLIENT).href : new URL("../app/login/auth-client.ts", import.meta.url).href);
  const providerFetch = globalThis.fetch, cookies = new Map();
  globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith("/api/auth/")) return providerFetch(url, init);
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.headers["Content-Type"], "application/json");
    const call = request(String(url), JSON.parse(init.body), [...cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    const isLogout = String(url).endsWith("/logout");
    if (isLogout) assert.equal(init.body, "{}");
    const response = isLogout ? await logout(call) : String(url).endsWith("/verify") ? await verifyCode(call) : await start(call);
    if (isLogout) assert.equal(response.status, 204);
    for (const value of response.headers.getSetCookie()) {
      const pair = value.split(";")[0], at = pair.indexOf("=");
      if (/Max-Age=0(?:;|$)/i.test(value)) cookies.delete(pair.slice(0, at));
      else cookies.set(pair.slice(0, at), pair.slice(at + 1));
    }
    return response;
  };
  const sent = await client.startEmailLogin({ email: "customer@example.test", brand: "cappatex", returnTo: "/cappatex/sammlung" });
  assert.equal(sent.kind, "sent");
  const code = mails.at(-1).textContent.match(/Anmeldecode: (\d{6})/)[1];
  const bad = await client.verifyEmailCode({ challengeId: sent.challengeId, code: code === "000000" ? "000001" : "000000" }, "/cappatex");
  assert.deepEqual(bad, { kind: "invalid_code", attemptsRemaining: 4 });
  const accepted = await client.verifyEmailCode({ challengeId: sent.challengeId, code }, "/cappatex");
  assert.deepEqual(accepted, { kind: "verified", returnTo: "/cappatex/sammlung" });
  runtime.headers = new Headers({ host: new URL(origin).host, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") });
  assert.equal((await getCurrentUser()).provider, "email-code");
  const priorCookie = runtime.headers.get("cookie");
  assert.equal(await client.signOutCustomer(), true);
  assert.equal(cookies.size, 0);
  assert.equal(await getCurrentUser(), null, "the old customer cookie has been revoked server-side");
  runtime.headers = new Headers({ host: new URL(origin).host, cookie: priorCookie, "oai-authenticated-user-email": "customer@example.test" });
  assert.equal(await getCurrentUser(), null);
  runtime.headers.delete("cookie");
  assert.equal((await getCurrentUser()).provider, "chatgpt", "customer logout does not end the platform session");
});

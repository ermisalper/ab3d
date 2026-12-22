import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

// The actual checkout handler and catalogue parser run against local SQLite and fetch fixtures.
const ORIGIN = "https://checkout.example.test", DOMAIN = "checkout-fixture.myshopify.com";
const runtimeKey = "__shopifyCheckoutInputFixture", runtime = { env: {} };
globalThis[runtimeKey] = runtime;
const sources = new Map([
  ["cloudflare:workers", `export const env = globalThis.${runtimeKey}.env;`],
  ["next/headers", "export async function headers() { return new Headers(); }"],
  ["next/navigation", "export function redirect() { throw new Error('Unexpected redirect'); }"],
]);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (sources.has(specifier)) return { url: `checkout-input:${specifier}`, shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const file = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(file)) return next(file.href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    return url.startsWith("checkout-input:")
      ? { format: "module", source: sources.get(url.slice("checkout-input:".length)), shortCircuit: true }
      : next(url, context);
  },
});
const { POST } = await import("../app/api/shopify/checkout/route.ts");
const { LEGAL_VERSION } = await import("../app/legal-version.ts");

const configured = { AB3D_CHECKOUT_ENABLED: "true", SHOPIFY_STORE_DOMAIN: DOMAIN, SHOPIFY_API_VERSION: "2026-07", SHOPIFY_STOREFRONT_ACCESS_TOKEN: "offline-storefront-fixture" };
const previousEnv = Object.fromEntries(Object.keys(configured).map(name => [name, process.env[name]]));
const originalFetch = globalThis.fetch;
let sqlite, calls, writes, available, warnings, checkoutUrl, writeResult, changeCart, cartTimeout, cartStatus, uncertainCommit;
beforeEach(() => {
  Object.assign(process.env, configured);
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  const folder = new URL("../drizzle/", import.meta.url);
  for (const name of readdirSync(folder).filter(name => name.endsWith(".sql")).sort()) sqlite.exec(readFileSync(new URL(name, folder), "utf8"));
  calls = []; writes = 0; available = true;
  warnings = []; checkoutUrl = `https://${DOMAIN}/checkouts/offline`; writeResult = undefined;
  changeCart = undefined; cartTimeout = false; cartStatus = 200; uncertainCommit = false;
  runtime.env.DB = { prepare(sql) { return { bind(...args) { return { async run() {
    writes++; if(writeResult) return writeResult;
    const changes=Number(sqlite.prepare(sql).run(...args).changes);
    return { success: !(uncertainCommit && sql.startsWith("UPDATE checkout_sessions")), meta: { changes } };
  } }; } }; } };
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), `https://${DOMAIN}/api/2026-07/graphql.json`, "No live provider network is permitted");
    assert.equal(init.method, "POST");
    const request = JSON.parse(init.body); calls.push(request);
    if (request.query.includes("Ab3dCollectionCatalog")) return Response.json({ data: { collection: {
      id: "gid://shopify/Collection/1", handle: "ab3d-3d-produkte", title: "Offline collection",
      products: { pageInfo: { hasNextPage: false }, nodes: [{
        id: "gid://shopify/Product/10", handle: "offline-object", title: "Offline object", description: "Synthetic fixture",
        variants: { pageInfo: { hasNextPage: false }, nodes: [{ id: "gid://shopify/ProductVariant/20", title: "Standard",
          sku: "OFFLINE-OBJECT", availableForSale: available, price: { amount: "20.00", currencyCode: "CHF" },
          selectedOptions: [{ name: "Size", value: "S" }, { name: "Color", value: "White" }] }] },
      }] },
    } } });
    assert.match(request.query, /Ab3dCartCreate/);
    if (cartTimeout) throw new Error("Offline timeout");
    const cartInput = request.variables.input;
    const cart = { id: "gid://shopify/Cart/offline", checkoutUrl, attributes: cartInput.attributes,
      totalQuantity: cartInput.lines.reduce((sum, line) => sum + line.quantity, 0),
      lines: { pageInfo: { hasNextPage: false }, nodes: cartInput.lines.map(line => ({quantity: line.quantity,
        merchandise: { id: line.merchandiseId }, cost: { amountPerQuantity: { amount: "20.00", currencyCode: "CHF" },
          subtotalAmount: {amount: (20 * line.quantity).toFixed(2), currencyCode: "CHF"},
          totalAmount: {amount: (20 * line.quantity).toFixed(2), currencyCode: "CHF"} } })) } };
    changeCart?.(cart);
    return Response.json({ data: { cartCreate: { cart, userErrors: [], warnings } } },{status:cartStatus});
  };
});
afterEach(() => {
  sqlite.close(); globalThis.fetch = originalFetch;
  for (const [name, value] of Object.entries(previousEnv)) {
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
});
after(() => { hooks.deregister(); delete globalThis[runtimeKey]; });

const item = () => ({ productHandle: "offline-object", variantId: "gid://shopify/ProductVariant/20", quantity: 2 });
const body = () => ({ termsAccepted: true, items: [item()], requestId: crypto.randomUUID() });
function request(value, extraHeaders = {}) {
  return new Request(`${ORIGIN}/api/shopify/checkout`, { method: "POST", body: typeof value === "string" ? value : JSON.stringify(value),
    headers: { Origin: ORIGIN, Host: "checkout.example.test", "Content-Type": "application/json", ...extraHeaders } });
}
function noEffects() { assert.equal(calls.length, 0); assert.equal(writes, 0); }

test("ordinary checkout stays closed without its own exact sales switch, before any storage or Shopify effect", async () => {
  for (const value of [undefined, "", "false", "TRUE", "1"]) {
    if (value === undefined) delete process.env.AB3D_CHECKOUT_ENABLED; else process.env.AB3D_CHECKOUT_ENABLED = value;
    const response = await POST(request(body()));
    assert.equal(response.status, 503); assert.equal((await response.json()).code, "checkout_disabled");
    noEffects();
  }
});

for (const declared of [undefined, "1", "20001"]) test(`ordinary checkout bounds actual streamed bytes (declared length ${declared ?? "absent"})`, async () => {
  const state = { reads: 0, cancelled: false };
  const stream = new ReadableStream({
    pull(controller) { state.reads++; if (state.reads > 3) controller.close(); else controller.enqueue(new Uint8Array(10_000).fill(32)); },
    cancel() { state.cancelled = true; },
  }, { highWaterMark: 0 });
  const response = await POST(new Request(`${ORIGIN}/api/shopify/checkout`, { method: "POST", body: stream, duplex: "half",
    headers: { Origin: ORIGIN, Host: "checkout.example.test", ...(declared === undefined ? {} : { "Content-Length": declared }) } }));
  assert.equal(response.status, 413); assert.equal((await response.json()).code, "request_too_large");
  assert.equal(state.reads, declared === "20001" ? 0 : 3); assert.equal(state.cancelled, declared !== "20001");
  noEffects();
});

for (const value of [null, [], "invalid", 1, true]) test(`ordinary checkout rejects a non-object JSON body: ${JSON.stringify(value)}`, async () => {
  const response = await POST(request(value)); assert.equal(response.status, 400); noEffects();
});
for (const value of [null, [], "invalid", 1, true, {}, { ...item(), quantity: "2" }, { ...item(), quantity: true },
  { ...item(), quantity: 1.5 }, { ...item(), quantity: 0 }, { ...item(), productHandle: 7 }, { ...item(), variantId: {} }]) {
  test(`ordinary checkout rejects malformed cart items without effects: ${JSON.stringify(value)}`, async () => {
    const response = await POST(request({ termsAccepted: true, items: [value] }));
    assert.equal(response.status, 400); assert.equal((await response.json()).code, "invalid_item"); noEffects();
  });
}
test("ordinary checkout rejects malformed JSON and UTF-8 before reading the catalogue", async () => {
  assert.equal((await POST(request('{"termsAccepted":'))).status, 400);
  const response = await POST(new Request(`${ORIGIN}/api/shopify/checkout`, { method: "POST", body: new Uint8Array([0x22, 0xff, 0x22]),
    headers: { Origin: ORIGIN, Host: "checkout.example.test" } }));
  assert.equal(response.status, 400); noEffects();
});
test("ordinary checkout retains origin and explicit terms checks", async () => {
  assert.equal((await POST(request(body(), { Origin: "https://other.example.test" }))).status, 403);
  const response = await POST(request({ ...body(), termsAccepted: false }));
  assert.equal(response.status, 400); assert.equal((await response.json()).code, "terms_required"); noEffects();
});
test("ordinary checkout still binds SKU, variant, quantities and versioned consent to the server catalogue", async () => {
  const response = await POST(request({ ...body(), priceCents: 1, email: "untrusted@example.test" }));
  assert.equal(response.status, 200); const receipt = await response.json();
  assert.equal(receipt.checkoutUrl, `https://${DOMAIN}/checkouts/offline`); assert.match(receipt.sessionId, /^CHK-[A-Z0-9]{16}$/);
  assert.equal(calls.length, 2); assert.equal(writes, 2);
  const cart = calls[1].variables.input;
  assert.deepEqual(cart.lines[0].merchandiseId, item().variantId); assert.equal(cart.lines[0].quantity, 2);
  assert.ok(cart.attributes.some(value => value.key === "LEGAL_TERMS_VERSION" && value.value === LEGAL_VERSION));
  assert.equal(cart.buyerIdentity, undefined);
  const session = sqlite.prepare("SELECT * FROM checkout_sessions").get();
  assert.equal(session.currency, "CHF"); assert.equal(session.status, "checkout_created");
  assert.equal(session.estimated_total_cents, 4900); assert.equal(session.legal_version, LEGAL_VERSION);
  const saved = JSON.parse(session.items_json)[0]; assert.equal(saved.sku, "OFFLINE-OBJECT"); assert.equal(saved.unitPriceCents, 2000);
});
test("ordinary checkout retains unknown variant and unavailable stock rejection", async () => {
  const mismatch = body(); mismatch.items[0].variantId = "gid://shopify/ProductVariant/999";
  assert.equal((await POST(request(mismatch))).status, 400); assert.equal(writes, 0);
  available = false;
  assert.equal((await POST(request(body()))).status, 409); assert.equal(writes, 0);
  assert.ok(calls.every(call => call.query.includes("Ab3dCollectionCatalog")));
});

test("duplicate variants cannot bypass the server quantity limit", async () => {
  for (const quantity of [1,20]) {
    const response=await POST(request({termsAccepted:true,items:[{...item(),quantity},{...item(),quantity}]}));
    assert.equal(response.status,400);assert.equal((await response.json()).code,"invalid_item");
  }
  noEffects();
});
for (const origin of ["http://checkout.example.test", "https://checkout.example.test:444", "null", ""]) {
  test(`checkout requires the exact request origin (${origin || "absent"})`,async()=>{
    const req=request(body(),{Origin:origin,"sec-fetch-site":"same-origin"});if(!origin)req.headers.delete("origin");
    assert.equal((await POST(req)).status,403);noEffects();
  });
}
for (const url of [`http://${DOMAIN}/checkout`,`https://outside.example.test/checkout`,`https://${DOMAIN}:444/checkout`,
  `https://fixture@${DOMAIN}/checkout`,`https://${DOMAIN}/checkout#fragment`]) {
  test(`untrusted checkout target is not persisted: ${url}`,async()=>{
    checkoutUrl=url;const response=await POST(request(body()));
    assert.equal(response.status,502);assert.equal((await response.json()).code,"invalid_checkout_url");assert.equal(writes,1);
    assert.equal(sqlite.prepare("SELECT status FROM checkout_sessions").get().status,"checkout_pending");
  });
}
test("provider warnings cannot confirm a checkout or leak the provider message",async()=>{
  warnings=[{code:"OFFLINE",message:"synthetic provider internals"}];
  const response=await POST(request(body()));assert.equal(response.status,502);assert.equal(writes,1);
  assert.equal(sqlite.prepare("SELECT status FROM checkout_sessions").get().status,"checkout_pending");
  assert.doesNotMatch(await response.text(),/synthetic provider internals/);
});
for(const result of [{success:false,meta:{changes:1}},{meta:{changes:1}}]) {
  test(`unconfirmed checkout storage never returns a redirect: ${JSON.stringify(result)}`,async()=>{
    writeResult=result;const response=await POST(request(body()));assert.equal(response.status,502);
    assert.equal((await response.json()).code,"checkout_failed");assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM checkout_sessions").get().n,0);
  });
}

test("an existing attempt is returned as pending before another provider mutation", async()=>{
  writeResult={success:true,meta:{changes:0}};
  const response=await POST(request(body()));assert.equal(response.status,409);
  assert.equal((await response.json()).state,"checkout_pending");assert.equal(calls.length,1);
});

const requestId="01234567-0123-4123-8123-0123456789ab";
test("an unconfirmed final database acknowledgement cannot repeat the handoff",async()=>{
  uncertainCommit=true;
  assert.equal((await POST(request({...body(),requestId}))).status,502);
  assert.equal((await POST(request({...body(),requestId}))).status,409);
  assert.equal(calls.filter(c=>c.query.includes("mutation Ab3dCartCreate")).length,1);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM checkout_sessions").get().n,1);
});
test("an accepted but unfinished provider response does not confirm a checkout",async()=>{
  cartStatus=202;
  assert.equal((await POST(request({...body(),requestId}))).status,502);
  assert.equal((await POST(request({...body(),requestId:requestId.toUpperCase()}))).status,409);
  assert.equal(calls.filter(c=>c.query.includes("mutation Ab3dCartCreate")).length,1);
});
test("checkout requires a stable caller reference before reading providers",async()=>{
  for(const value of [undefined,null,"invalid",7]) {
    const response=await POST(request({...body(),requestId:value}));assert.equal(response.status,400);noEffects();
  }
});
for(const timeout of [false,true]) test(`a stable checkout reference permits one provider handoff (timeout=${timeout})`,async()=>{
  cartTimeout=timeout;
  const value={...body(),requestId};
  const responses=await Promise.all([POST(request(value)),POST(request(value))]);
  assert.deepEqual(responses.map(r=>r.status).sort(),timeout?[409,502]:[200,409]);
  for(const retry of [value,{...value,items:[{...item(),quantity:3}]}]) {
    const response=await POST(request(retry));assert.equal(response.status,409);
    const json=await response.json();assert.equal(json.state,"checkout_pending");assert.equal(json.retryable,false);assert.equal(json.checkoutUrl,undefined);
  }
  assert.equal(calls.filter(c=>c.query.includes("mutation Ab3dCartCreate")).length,1);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM checkout_sessions").get().n,1);
});
for(const [label,change] of Object.entries({
  quantity:c=>c.lines.nodes[0].quantity++, variant:c=>c.lines.nodes[0].merchandise.id="gid://shopify/ProductVariant/999",
  price:c=>c.lines.nodes[0].cost.amountPerQuantity.amount="19.00", subtotal:c=>c.lines.nodes[0].cost.subtotalAmount.amount="39.00",
  total:c=>c.lines.nodes[0].cost.totalAmount.amount="0", currency:c=>c.lines.nodes[0].cost.totalAmount.currencyCode="USD",
  missing:c=>delete c.lines, pagination:c=>c.lines.pageInfo.hasNextPage=true,
  reference:c=>c.attributes.pop(), duplicate:c=>c.lines.nodes.push(c.lines.nodes[0]),
})) test(`checkout requires confirmed ${label}`,async()=>{
  changeCart=change;const response=await POST(request({...body(),requestId}));assert.equal(response.status,502);
  assert.equal(sqlite.prepare("SELECT status FROM checkout_sessions").get().status,"checkout_pending");
  assert.equal((await POST(request({...body(),requestId}))).status,409);
  assert.equal(calls.filter(c=>c.query.includes("mutation Ab3dCartCreate")).length,1);
});

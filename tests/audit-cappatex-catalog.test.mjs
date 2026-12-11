import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CAPPATEX_DESIGN_PROFILES } from "../app/cappatex-design-profiles.ts";
import { AUDIT_TARGET, auditCatalog, inspectProfile, parseAuditEnvironment, readOnlyTransport, verifyReferencePhotos } from "../scripts/audit-cappatex-catalog.mjs";

const NOW = Date.parse("2026-11-22T12:00:00Z"), TOKEN = "OFFLINE-ONLY-READ-CREDENTIAL";
const endpoint = `https://${AUDIT_TARGET.shopifyDomain}/api/2026-07/graphql.json`;
const profile = id => structuredClone(CAPPATEX_DESIGN_PROFILES.find(p => p.id === id));
// Historical/synthetic states exercise expiry, rear checks and the held ID
// without adding any of these variants or sides back to the current registry.
const expired = p => ({ ...p, verifiedAt: "2026-10-20T12:00:00Z", validUntil: "2026-11-09T00:00:00Z" });
const tee = () => {
  const p = expired(profile("gildan-64000-opt-front"));
  p.backVariants = p.variants.map(v => ({ ...structuredClone(v), area: { ...v.area, position: "back" } }));
  return p;
};
const tank = () => {
  const p = expired(profile("bella-3480-tde-front"));
  const held = structuredClone(p.variants.find(v => v.color === "Black"));
  held.printifyVariantId = 24640; held.size = "M";
  held.shopifyVariantId = "gid://shopify/ProductVariant/99924640"; held.sku = "OFFLINE-HELD-24640";
  p.variants.push(held);
  p.backVariants.push({ ...structuredClone(held), area: { ...p.backVariants[0].area } });
  return p;
};
const json = value => Response.json(value);

function productFor(p) {
  return { id: p.printifyProductId, blueprint_id: p.blueprintId, print_provider_id: p.providerId, visible: false,
    variants: p.variants.map(v => ({ id: v.printifyVariantId, sku: v.sku, is_enabled: true, is_available: true })),
    images: [...p.variants, ...(p.backVariants || [])].map(v => ({ src: v.mockup.url, position: v.area.position, variant_ids: [v.printifyVariantId] })) };
}
function providerFor(p) {
  return { variants: p.variants.map(v => ({ id: v.printifyVariantId, options: { [p.optionKey || "color"]: v.color, size: v.size },
    placeholders: [v, ...(p.backVariants || []).filter(b => b.printifyVariantId === v.printifyVariantId)].map(side => ({ position: side.area.position,
      decoration_method: side.area.decorationMethod, width: side.area.widthPx, height: side.area.heightPx })) })) };
}
function shopifyFor(p) {
  return { id: p.shopifyProductId, handle: p.id, title: "Synthetic blank", productType: "Offline fixture", vendor: "Offline fixture", description: "Synthetic only",
    variants: { pageInfo: { hasNextPage: false }, nodes: p.variants.map(v => ({ id: v.shopifyVariantId, title: `${v.color} / ${v.size}`, sku: v.sku,
      availableForSale: true, price: { amount: "20.00", currencyCode: "CHF" }, selectedOptions: [{ name: p.optionKey || "Color", value: v.color }, { name: "Size", value: v.size }] })) } };
}
function fixture(profiles, override) {
  const calls = [];
  return { calls, fetchImpl: async (address, init = {}) => {
    const url = new URL(address); calls.push({ url, init });
    const replacement = await override?.(url, init); if (replacement) return replacement;
    if (url.pathname === "/v1/shops.json") return json([{ id: Number(AUDIT_TARGET.shopId), title: "CAPPATEX", sales_channel: "shopify" }]);
    if (init.method === "POST") {
      const { variables } = JSON.parse(init.body);
      return json({ data: { collection: { id: "gid://shopify/Collection/123", handle: variables.handle, title: "Synthetic collection",
        products: { pageInfo: { hasNextPage: false }, nodes: profiles.map(shopifyFor) } } } });
    }
    const product = profiles.find(p => url.pathname === `/v1/shops/${p.shopId}/products/${p.printifyProductId}.json`);
    if (product) return json(productFor(product));
    const provider = profiles.find(p => url.pathname === `/v1/catalog/blueprints/${p.blueprintId}/print_providers/${p.providerId}/variants.json`);
    if (provider) return json(providerFor(provider));
    if (url.pathname === "/v1/catalog/blueprints/457/print_providers.json") return json([{ id: 999 }]);
    throw new Error("Unexpected offline request");
  } };
}

test("audit import and environment parsing neither load real credentials nor accept ambiguous/wrong-shop configuration", () => {
  const parsed = parseAuditEnvironment(`PRINTIFY_API_TOKEN=${TOKEN}\nPRINTIFY_CATALOG_API_TOKEN=READ-ONLY-PREFERRED\nPRINTIFY_SHOP_ID=23104859`);
  assert.equal(parsed.token, "READ-ONLY-PREFERRED");
  assert.throws(() => parseAuditEnvironment(`PRINTIFY_API_TOKEN=${TOKEN}\nPRINTIFY_API_TOKEN=SECOND`), /ambiguous/);
  assert.throws(() => parseAuditEnvironment(`PRINTIFY_API_TOKEN=${TOKEN}\nPRINTIFY_SHOP_ID=999`), /mismatch/);
  assert.throws(() => parseAuditEnvironment(`PRINTIFY_API_TOKEN=${TOKEN}\nSHOPIFY_STORE_DOMAIN=foreign.myshopify.com`), /unexpected_shopify/);
  assert.throws(() => parseAuditEnvironment("PRINTIFY_API_TOKEN='contains whitespace'"), /invalid_read_token/);
  assert.throws(() => parseAuditEnvironment(""), /invalid_read_token/);
  assert.throws(() => parseAuditEnvironment(`PRINTIFY_API_TOKEN=${TOKEN}`, { requireCatalogToken: true }), /invalid_read_token/);
});

test("transport blocks mutations, other shops, unregistered photos and non-collection Shopify reads", async () => {
  const p = tee(), calls = [], requests = [], photo = p.variants[0].mockup.url;
  assert.throws(() => readOnlyTransport({ profiles: [p], endpoint: "https://foreign.myshopify.com/api/2026-07/graphql.json", requests,
    fetchImpl: async () => { throw new Error("Must not dispatch"); } }), /invalid_read_configuration/);
  const fetch = readOnlyTransport({ profiles: [p], endpoint, photoUrls: [photo], requests, fetchImpl: async (...args) => { calls.push(args); return json({}); } });
  for (const [url, init] of [
    ["https://api.printify.com/v1/shops/999/products/unknown.json", {}],
    [`https://api.printify.com/v1/shops/${p.shopId}/products/${p.printifyProductId}.json`, { method: "PUT" }],
    [`https://api.printify.com/v1/shops/${p.shopId}/orders.json`, { method: "POST", body: "{}" }],
    [endpoint, { method: "POST", body: JSON.stringify({ query: "mutation Ab3dCollectionCatalog { checkoutCreate }", variables: { handle: "cappatex" } }) }],
    [endpoint, { method: "POST", body: JSON.stringify({ query: "query Other { customers }", variables: { handle: "cappatex" } }) }],
    [endpoint, { method: "POST", body: JSON.stringify({ query: "query Ab3dCollectionCatalog($handle: String!) { collection(handle: $handle) { id } customers { id } }", variables: { handle: "cappatex" } }) }],
    ["https://images.printify.com/not-registered.jpg", {}],
  ]) await assert.rejects(fetch(url, init), /non_read_request_blocked/);
  assert.equal(calls.length, 0); assert.equal(requests.length, 0);
  await fetch(photo, { headers: { Authorization: TOKEN, Cookie: "synthetic", "X-Shopify-Storefront-Access-Token": TOKEN } });
  assert.deepEqual(calls[0][1].headers, { Accept: "image/jpeg" });
  assert.equal(calls[0][1].redirect, "error");
});

test("real profile and Shopify functions distinguish fresh provider matches from expired approvals and the held tanktop", async () => {
  const profiles = [tee(), tank()], before = JSON.stringify(profiles), f = fixture(profiles);
  const report = await auditCatalog({ profiles, token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
  assert.equal(report.shop.id, AUDIT_TARGET.shopId); assert.equal(report.shop.salesChannel, "shopify");
  assert.deepEqual(report.collections.map(c => c.readable), [true, true]);
  assert.equal(report.totals.expiredProfiles, 2);
  assert.equal(report.totals.frontDataMatches, 16); assert.equal(report.totals.backDataMatches, 16);
  assert.equal(report.totals.shopifyMappingMatches, 16);
  assert.ok(report.products.every(p => p.currentProfileGeometryAccepted === false && p.profileStatus === "expired" && p.purchaseReady === false));
  const held = report.products[1].variants.find(v => v.printifyVariantId === 24640);
  assert.equal(held.frontDataMatches, false); assert.ok(held.reasons.includes("existing_variant_hold"));
  assert.ok(report.totals.unconfirmedPhotoReferences > 0);
  assert.equal(JSON.stringify(profiles), before, "No date, profile version or variant was renewed");
  assert.doesNotMatch(JSON.stringify(report), new RegExp(TOKEN));
  assert.equal(f.calls.filter(c => c.init.method === "POST").length, 2);
  assert.ok(f.calls.every(c => c.init.method === "GET" || JSON.parse(c.init.body).query.includes("Ab3dCollectionCatalog")));
});

test("native Shopify product links are observed separately from variant matches and order-import proof", async () => {
  const profiles = [tee(), tank()];
  const [pilot, linked] = profiles;
  const expectedId = linked.shopifyProductId.split("/").at(-1);
  const f = fixture(profiles, url => {
    if (url.pathname.endsWith(`/${pilot.printifyProductId}.json`)) return json({ ...productFor(pilot), external: { id: "" } });
    if (url.pathname.endsWith(`/${linked.printifyProductId}.json`)) return json({ ...productFor(linked), external: { id: expectedId } });
  });
  const result = await auditCatalog({ profiles, token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
  assert.deepEqual(result.products.map(item => item.nativeShopifyLink), ["missing", "matches_expected_product"]);
  assert.ok(result.products.every(item => item.shopifyMappingMatches > 0 && !item.purchaseReady));
  assert.equal(result.scope.verifiesNativeOrderImport, false);
  assert.equal(result.scope.grantsCheckout, false);

  const provider = providerFor(linked), product = productFor(linked);
  const observe = data => inspectProfile(linked, data, provider, null, new Set(), NOW).nativeShopifyLink;
  assert.equal(observe({ ...product, external: { id: Number(expectedId) } }), "matches_expected_product");
  assert.equal(observe({ ...product, external: { id: "1234" } }), "different_product");
  assert.equal(observe({ ...product, external: { id: TOKEN } }), "unavailable");
  assert.equal(observe({ ...product, external: [] }), "unavailable");
  assert.equal(observe({ ...product, id: "foreign", external: { id: expectedId } }), "unavailable");
  assert.equal(observe(null), "unavailable");
});

test("a wrong or malformed Printify shop stops all product/provider/Shopify reads", async () => {
  for (const shops of [[{ id: 999, sales_channel: "shopify" }], [{ id: 23104859, sales_channel: "etsy" }], {}, [null]]) {
    const f = fixture([tee()], url => url.pathname === "/v1/shops.json" ? json(shops) : undefined);
    const report = await auditCatalog({ profiles: [tee()], token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
    assert.deepEqual(report.products, []); assert.equal(report.shop, undefined);
    assert.deepEqual(report.issues, ["connected_shop_not_verified"]); assert.equal(f.calls.length, 1);
  }
});

function providerRate(variantId, countries, first = 1250, additional = 300) {
  return { variant_ids: [variantId], countries, first_item: { cost: first, currency: "USD" },
    additional_items: { cost: additional, currency: "USD" } };
}

test("Printify-only audit observes exact CH rates and leaves ambiguous and catch-all rates open", async () => {
  const p = tee();
  const [first, second] = p.variants.map(variant => variant.printifyVariantId);
  const f = fixture([p], url => url.pathname.endsWith("/shipping.json") ? json({ profiles: [
    providerRate(first, ["CH"]), providerRate(first, ["REST_OF_THE_WORLD"]),
    providerRate(second, ["CH", "LI"]), providerRate(second, ["LI"], 1300),
  ] }) : undefined);
  const report = await auditCatalog({ profiles: [p], token: TOKEN, verifyShipping: true, readShopify: false, now: NOW, fetchImpl: f.fetchImpl });
  assert.deepEqual(report.collections, []);
  assert.ok(f.calls.every(call => call.url.hostname === "api.printify.com" && call.init.method === "GET"));
  assert.equal(report.products[0].purchaseReady, false);
  const shipping = report.products[0].providerShipping;
  assert.equal(shipping.httpStatus, 200);
  assert.equal(shipping.confirmsShopifyRates, false);
  assert.equal(shipping.variants.length, p.variants.length, "a variant offered on both sides is listed once");
  assert.deepEqual(shipping.variants[0].countries, [
    { country: "CH", status: "observed", currency: "USD", firstMinor: 1250, additionalMinor: 300 },
    { country: "LI", status: "not_explicitly_listed" },
  ]);
  assert.deepEqual(shipping.variants[1].countries[1], { country: "LI", status: "ambiguous" });
});

test("dispatch permits shipping only for opted-in registered provider GETs", async () => {
  const p = tee(), requests = [];
  const shipping = `https://api.printify.com/v1/catalog/blueprints/${p.blueprintId}/print_providers/${p.providerId}/shipping.json`;
  const transport = options => readOnlyTransport({ profiles: [p], endpoint, requests,
    fetchImpl: async () => json({}), ...options });
  await assert.rejects(transport({})(shipping), /non_read_request_blocked/);
  const read = transport({ verifyShipping: true, readShopify: false });
  await assert.rejects(read(shipping, { method: "POST", body: "{}" }), /non_read_request_blocked/);
  await assert.rejects(read(shipping.replace(`/${p.providerId}/shipping`, "/0/shipping")), /non_read_request_blocked/);
  assert.equal((await read(shipping)).status, 200);
  assert.deepEqual(requests.map(request => request.method), ["GET"]);
});

test("unreadable and malformed shipping data do not produce a zero or inferred rate", async () => {
  const p = tee();
  for (const [reply, issue] of [[() => new Response(null, { status: 403 }), "http_error"],
    [() => json({ profiles: [providerRate(p.variants[0].printifyVariantId, ["CH"], -1)] }), "invalid_shipping_response"]]) {
    const f = fixture([p], url => url.pathname.endsWith("/shipping.json") ? reply() : undefined);
    const report = await auditCatalog({ profiles: [p], token: TOKEN, verifyShipping: true, readShopify: false, fetchImpl: f.fetchImpl });
    const shipping = report.products[0].providerShipping;
    assert.equal(shipping.issue, issue);
    assert.deepEqual(shipping.variants[0].countries, [{ country: "CH", status: "unavailable" }, { country: "LI", status: "unavailable" }]);
  }
});

test("the pullover product remains present when only its provider returns 404", async () => {
  const p = profile("bc-wui23-tde-front");
  const f = fixture([p], url => url.pathname.endsWith("/26/variants.json") ? new Response(null, { status: 404 }) : undefined);
  const report = await auditCatalog({ profiles: [p], token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
  const result = report.products[0];
  assert.equal(result.productReadStatus, 200); assert.equal(result.providerReadStatus, 404);
  assert.equal(result.issue, "provider_read_unavailable"); assert.equal(result.providerListReadStatus, 200);
  assert.equal(result.targetProviderListed, false); assert.equal(result.frontDataMatches, 0);
  assert.equal(f.calls.filter(c => c.url.pathname.endsWith("print_providers.json")).length, 1);
});

test("SKU ambiguity, changed options, print areas, back geometry and photo linkage stay separate observations", () => {
  const p = tee(), product = productFor(p), provider = providerFor(p), first = p.variants[0];
  const initial = inspectProfile(p, product, provider, null, new Set(), NOW);
  assert.equal(initial.frontDataMatches, 10); assert.equal(initial.backDataMatches, 10); assert.equal(initial.shopifyMappingMatches, 0);
  product.variants.push({ ...product.variants[0], id: 999 });
  assert.ok(inspectProfile(p, product, provider, null, new Set(), NOW).variants[0].reasons.includes("variant_mapping"));
  product.variants.pop(); provider.variants[0].options.color = "Unexpected";
  assert.ok(inspectProfile(p, product, provider, null, new Set(), NOW).variants[0].reasons.includes("options"));
  provider.variants[0].options.color = first.color; provider.variants[0].placeholders[0].width++;
  assert.ok(inspectProfile(p, product, provider, null, new Set(), NOW).variants[0].reasons.includes("front_print_area"));
  provider.variants[0].placeholders[0].width--; provider.variants[0].placeholders[1].height++;
  const changedBack = inspectProfile(p, product, provider, null, new Set(), NOW);
  assert.equal(changedBack.frontDataMatches, 10); assert.equal(changedBack.backDataMatches, 9);
  product.images = product.images.filter(i => !i.variant_ids.includes(first.printifyVariantId));
  assert.ok(inspectProfile(p, product, provider, null, new Set(), NOW).variants[0].reasons.includes("front_photo_reference"));
});

test("missing Shopify collection cannot masquerade as confirmed mappings or renew Printify approval", async () => {
  const p = tee(), f = fixture([p], (_url, init) => init.method === "POST" ? json({ data: { collection: null } }) : undefined);
  const report = await auditCatalog({ profiles: [p], token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
  assert.ok(report.collections.every(c => !c.readable && c.issue === "shopify_collection_missing"));
  assert.equal(report.totals.frontDataMatches, 10); assert.equal(report.totals.shopifyMappingMatches, 0);
  assert.equal(report.scope.grantsCheckout, false); assert.equal(report.scope.renewsEvidence, false);
});

test("unconfirmed HTTP202, invalid JSON and unavailable reads never expose provider error bodies", async () => {
  for (const response of [() => new Response("PRIVATE_PROVIDER_DETAILS", { status: 202 }),
    () => new Response("PRIVATE_PROVIDER_DETAILS", { status: 200 }), () => { throw new Error("PRIVATE_PROVIDER_DETAILS"); }]) {
    const p = tee(), f = fixture([p], url => url.pathname.endsWith(`/products/${p.printifyProductId}.json`) ? response() : undefined);
    const report = await auditCatalog({ profiles: [p], token: TOKEN, now: NOW, fetchImpl: f.fetchImpl });
    assert.equal(report.products[0].frontDataMatches, 0); assert.equal(report.products[0].issue, "product_read_unavailable");
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE_PROVIDER_DETAILS/);
  }
});

test("optional photo verification compares committed calibrated JPEG bytes with exact unauthenticated references", async () => {
  const evidence = JSON.parse(readFileSync(new URL("../docs/evidence/cappatex-mockup-assets.json", import.meta.url), "utf8"));
  const reference = evidence.assets[0], bytes = readFileSync(new URL(`../public${reference.src}`, import.meta.url)), p = tee();
  let imageCalls = 0;
  const f = fixture([p], (url, init) => {
    if (url.href !== reference.sourceUrl) return undefined;
    imageCalls++; assert.deepEqual(init.headers, { Accept: "image/jpeg" }); assert.equal(init.redirect, "error");
    return new Response(bytes, { headers: { "Content-Type": "image/jpeg" } });
  });
  const report = await auditCatalog({ profiles: [p], token: TOKEN, now: NOW, fetchImpl: f.fetchImpl,
    verifyPhotos: true, photoReferences: [reference], readLocalPhoto: async src => { assert.equal(src, reference.src); return bytes; } });
  assert.equal(imageCalls, 1); assert.equal(report.photos[0].status, "bytes_unchanged");
  assert.equal(report.totals.unchangedPhotos, 1); assert.ok(report.totals.unconfirmedPhotoReferences > 0);
  assert.equal(report.products[0].purchaseReady, false); assert.equal(report.scope.renewsEvidence, false);
  const changed = await verifyReferencePhotos({ references: [reference], readLocalPhoto: async () => bytes,
    fetch: async () => new Response(Buffer.concat([bytes, Buffer.from("changed")])) });
  assert.equal(changed[0].status, "live_bytes_changed"); assert.equal(changed[0].liveBytesMatch, false);
  let reads = 0;
  const localChange = await verifyReferencePhotos({ references: [{ ...reference, bytes: bytes.length + 1 }], readLocalPhoto: async () => bytes,
    fetch: async () => { reads++; throw new Error("Must not read remote after local mismatch"); } });
  assert.equal(localChange[0].status, "local_bytes_changed"); assert.equal(reads, 0);
});

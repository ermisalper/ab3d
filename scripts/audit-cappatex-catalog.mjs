import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { parseEnv } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CAPPATEX_DESIGN_PROFILES } from "../app/cappatex-design-profiles.ts";
import { profileGeometryIsVerified, providerPrintAreaMatches } from "../app/cappatex-print-profile.ts";
import { duplicateShopifySkus } from "../app/printify-catalog.ts";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS, shopifyStorefrontConfig, shopifyVariantOption } from "../app/shopify-catalog.ts";
import { customerImageSize } from "../app/cappatex-upload-client.ts";

const WORKSPACE = "C:/Users/berk1/OneDrive/Desktop/ab3d";
export const AUDIT_TARGET = Object.freeze({ shopId: "23104859", shopifyDomain: "1hagfh-b0.myshopify.com" });
const normalized = value => path.resolve(value).replaceAll("\\", "/").toLowerCase();
const list = value => Array.isArray(value) ? value : [];
const sha = value => createHash("sha256").update(value).digest("hex");
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const configurationKeys = ["PRINTIFY_CATALOG_API_TOKEN", "PRINTIFY_API_TOKEN", "PRINTIFY_SHOP_ID", "SHOPIFY_STORE_DOMAIN", "SHOPIFY_STOREFRONT_ACCESS_TOKEN", "SHOPIFY_API_VERSION"];
const storefrontKeys = configurationKeys.filter(key => key.startsWith("SHOPIFY_"));
// Pin the existing application query; changed fields require a new read-scope review.
const COLLECTION_QUERY_SHA256 = "dc159a768697a0bbf82b0aa505208516ef51e6e0e00ab8d18ec4768b68508a8b";
const issue = code => new Error(code);

/** Parsing is importable for offline checks; only the explicit CLI reads .env.local. */
export function parseAuditEnvironment(content, { requireCatalogToken = false, readShopify = true } = {}) {
  const counts = new Map();
  for (const line of content.split(/\r?\n/)) {
    const key = line.match(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/)?.[1];
    if (configurationKeys.includes(key)) counts.set(key, (counts.get(key) || 0) + 1);
  }
  if ([...counts.values()].some(count => count !== 1)) throw issue("ambiguous_local_configuration");
  const settings = parseEnv(content.replace(/^\uFEFF/, ""));
  const token = (settings.PRINTIFY_CATALOG_API_TOKEN || (!requireCatalogToken ? settings.PRINTIFY_API_TOKEN : "") || "").trim();
  if (!token || /[\u0000-\u0020\u007f]/.test(token)) throw issue("missing_or_invalid_read_token");
  if (settings.PRINTIFY_SHOP_ID && settings.PRINTIFY_SHOP_ID.trim() !== AUDIT_TARGET.shopId) throw issue("shop_profile_mismatch");
  if (readShopify && settings.SHOPIFY_STORE_DOMAIN && settings.SHOPIFY_STORE_DOMAIN.trim().toLowerCase() !== AUDIT_TARGET.shopifyDomain) throw issue("unexpected_shopify_store");
  return { settings, token };
}

function targets(profiles, verifyShipping = false) {
  if (!Array.isArray(profiles) || !profiles.length || profiles.length > 6 || profiles.some(p =>
    p.shopId !== AUDIT_TARGET.shopId || typeof p.printifyProductId !== "string" || !/^[a-zA-Z0-9-]+$/.test(p.printifyProductId)
    || !Number.isSafeInteger(p.blueprintId) || p.blueprintId < 1 || !Number.isSafeInteger(p.providerId) || p.providerId < 1)) throw issue("shop_profile_mismatch");
  return new Set(["https://api.printify.com/v1/shops.json", ...profiles.flatMap(p => [
    `https://api.printify.com/v1/shops/${p.shopId}/products/${p.printifyProductId}.json`,
    `https://api.printify.com/v1/catalog/blueprints/${p.blueprintId}/print_providers/${p.providerId}/variants.json`,
    ...(verifyShipping ? [`https://api.printify.com/v1/catalog/blueprints/${p.blueprintId}/print_providers/${p.providerId}/shipping.json`] : []),
    ...(p.blueprintId === 457 && p.providerId === 26 ? ["https://api.printify.com/v1/catalog/blueprints/457/print_providers.json"] : []),
  ])]);
}

/** Restricts the real application collection query as well as this tool's fixed GETs. */
export function readOnlyTransport({ profiles, endpoint, photoUrls = [], verifyShipping = false, readShopify = true, fetchImpl, requests }) {
  if (readShopify && !/^https:\/\/1hagfh-b0\.myshopify\.com\/api\/20\d{2}-(01|04|07|10)\/graphql\.json$/.test(endpoint)) throw issue("invalid_read_configuration");
  const allowed = targets(profiles, verifyShipping), photos = new Set(photoUrls);
  return async (url, init = {}) => {
    const address = new URL(String(url)), method = (init.method || "GET").toUpperCase();
    if (address.username || address.password || address.hash) throw issue("non_read_request_blocked");
    const printify = allowed.has(address.href) && method === "GET" && init.body === undefined;
    const photo = photos.has(address.href) && address.origin === "https://images.printify.com" && method === "GET" && init.body === undefined;
    let shopify = false;
    if (readShopify && address.href === endpoint && method === "POST") {
      let body; try { body = JSON.parse(init.body); } catch { throw issue("non_read_request_blocked"); }
      shopify = record(body) && Object.keys(body).every(key => ["query", "variables"].includes(key))
        && typeof body.query === "string" && sha(body.query) === COLLECTION_QUERY_SHA256
        && record(body.variables) && Object.keys(body.variables).length === 1
        && [SHOPIFY_COLLECTIONS.cappatex, SHOPIFY_COLLECTIONS.cappatexBlanks].includes(body.variables?.handle);
    }
    if (!printify && !shopify && !photo) throw issue("non_read_request_blocked");
    const service = printify ? "printify" : shopify ? "shopify" : "photo";
    try {
      // Public reference images must never receive either provider's credentials.
      const options = photo ? { method: "GET", headers: { Accept: "image/jpeg" }, signal: init.signal } : init;
      const response = await fetchImpl(address.href, { ...options, redirect: "error" });
      requests.push({ service, path: photo ? `reference:${sha(address.href)}` : address.pathname, method, status: response.status });
      return response;
    } catch { requests.push({ service, path: photo ? `reference:${sha(address.href)}` : address.pathname, method, status: null }); throw issue("read_unavailable"); }
  };
}

async function boundedBytes(response, limit) {
  const reader = response.body?.getReader();
  if (!reader) throw issue("unreadable_response");
  const chunks = []; let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw issue("response_too_large"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, size);
}

async function getJson(fetch, url, headers) {
  try {
    const response = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(15_000) });
    if (response.status !== 200) { await response.body?.cancel(); return { status: response.status, issue: "http_error" }; }
    try { return { status: 200, data: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await boundedBytes(response, 8 * 1024 * 1024))) }; }
    catch { return { status: 200, issue: "invalid_response" }; }
  } catch { return { status: null, issue: "read_unavailable" }; }
}

function observedShipping(profile, result) {
  const rates = result.data?.profiles;
  const isMoney = value => record(value) && Number.isSafeInteger(value.cost) && value.cost >= 0
    && typeof value.currency === "string" && /^[A-Z]{3}$/.test(value.currency);
  const dataIssue = result.issue || (!Array.isArray(rates) || !rates.every(rate => record(rate)
    && Array.isArray(rate.variant_ids) && rate.variant_ids.every(id => Number.isSafeInteger(id) && id > 0)
    && Array.isArray(rate.countries) && rate.countries.every(country => typeof country === "string" && /^(?:[A-Z]{2}|REST_OF_THE_WORLD)$/.test(country))
    && isMoney(rate.first_item) && isMoney(rate.additional_items) && rate.first_item.currency === rate.additional_items.currency)
    ? "invalid_shipping_response" : null);
  const variants = new Set([...profile.variants, ...list(profile.backVariants)].map(variant => variant.printifyVariantId));
  return { httpStatus: result.status, issue: dataIssue, source: "printify_v1_provider_shipping", confirmsShopifyRates: false,
    variants: [...variants].map(printifyVariantId => ({ printifyVariantId, countries: ["CH", "LI"].map(country => {
      if (dataIssue) return { country, status: "unavailable" };
      const matches = rates.filter(rate => rate.variant_ids.includes(printifyVariantId) && rate.countries.includes(country));
      // A catch-all rate does not prove delivery to one of the requested countries.
      if (matches.length !== 1) return { country, status: matches.length ? "ambiguous" : "not_explicitly_listed" };
      const rate = matches[0];
      return { country, status: "observed", currency: rate.first_item.currency,
        firstMinor: rate.first_item.cost, additionalMinor: rate.additional_items.cost };
    }) })) };
}

function photoReference(p) {
  return { referenceSha256: sha(p.mockup.url), width: p.mockup.width, height: p.mockup.height, bytesStatus: "not_checked" };
}

function sideObservation(profile, variant, options, product, side) {
  return { position: side, widthPx: variant.area.widthPx, heightPx: variant.area.heightPx,
    widthMm: variant.area.widthMm, heightMm: variant.area.heightMm, minimumDpi: variant.area.minDpi,
    providerAreaMatches: variant.area.position === side && providerPrintAreaMatches(variant.area, options?.placeholders),
    photoLinked: list(product.images).some(image => image?.src === variant.mockup.url
      && image.position === (side === "front" ? profile.mockupPosition || "front" : "back") && list(image.variant_ids).includes(variant.printifyVariantId)),
    photo: photoReference(variant) };
}

function nativeShopifyLink(product, expectedProductGid) {
  const expected = /^gid:\/\/shopify\/Product\/([1-9]\d*)$/.exec(expectedProductGid)?.[1];
  if (!expected) return "unavailable";
  if (product.external == null) return "missing";
  if (!record(product.external)) return "unavailable";
  const actual = product.external.id;
  if (actual == null || actual === "") return "missing";
  const id = typeof actual === "string" ? actual
    : Number.isSafeInteger(actual) && actual > 0 ? String(actual) : null;
  if (id === null || !/^[1-9]\d*$/.test(id)) return "unavailable";
  return id === expected ? "matches_expected_product" : "different_product";
}

/** These observations never renew dates or grant preview, checkout or production rights. */
export function inspectProfile(profile, product, provider, shopifyCatalog, duplicateSkus, now) {
  const until = Date.parse(profile.validUntil), verifiedAt = Date.parse(profile.verifiedAt);
  const identityMatches = record(product) && product.id === profile.printifyProductId
    && product.blueprint_id === profile.blueprintId && product.print_provider_id === profile.providerId;
  const summary = { id: profile.id, name: profile.name, profileVersion: profile.version,
    printifyProductId: profile.printifyProductId, blueprintId: profile.blueprintId, providerId: profile.providerId,
    shopifyProductId: profile.shopifyProductId, verifiedAt: profile.verifiedAt, validUntil: profile.validUntil,
    nativeShopifyLink: identityMatches ? nativeShopifyLink(product, profile.shopifyProductId) : "unavailable",
    profileStatus: !Number.isFinite(until) || !Number.isFinite(verifiedAt) || until <= verifiedAt ? "invalid" : verifiedAt > now ? "future" : until <= now ? "expired" : "current",
    currentProfileGeometryAccepted: profileGeometryIsVerified(profile, AUDIT_TARGET.shopId, now),
    registeredVariants: profile.variants.length, frontDataMatches: 0, backDataMatches: 0, shopifyMappingMatches: 0, variants: [], purchaseReady: false };
  if (!record(product) || !record(provider) || !Array.isArray(product.variants) || !Array.isArray(provider.variants) || !Array.isArray(product.images)) {
    return { ...summary, issue: "invalid_product_or_provider_data" };
  }
  if (!identityMatches || product.visible !== false) {
    return { ...summary, issue: "identity_or_visibility_changed" };
  }
  const shopifyProducts = list(shopifyCatalog?.products).filter(p => p.shopifyId === profile.shopifyProductId);
  for (const variant of profile.variants) {
    const matches = product.variants.filter(item => item?.id === variant.printifyVariantId || item?.sku === variant.sku);
    const options = provider.variants.filter(item => item?.id === variant.printifyVariantId);
    const reasons = [];
    if (profile.id === "bella-3480-tde-front" && variant.printifyVariantId === 24640) reasons.push("existing_variant_hold");
    if (matches.length !== 1 || matches[0].id !== variant.printifyVariantId || matches[0].sku !== variant.sku) reasons.push("variant_mapping");
    if (matches.length !== 1 || matches[0].is_enabled !== true || matches[0].is_available !== true) reasons.push("unavailable");
    if (options.length !== 1 || options[0].options?.[profile.optionKey || "color"] !== variant.color || options[0].options?.size !== variant.size) reasons.push("options");
    const front = sideObservation(profile, variant, options.length === 1 ? options[0] : null, product, "front");
    if (!front.providerAreaMatches) reasons.push("front_print_area");
    if (!front.photoLinked) reasons.push("front_photo_reference");
    const candidate = list(profile.backVariants).filter(back => back.printifyVariantId === variant.printifyVariantId && back.shopifyVariantId === variant.shopifyVariantId && back.sku === variant.sku);
    const back = candidate.length === 1 ? sideObservation(profile, candidate[0], options.length === 1 ? options[0] : null, product, "back") : null;
    const mapped = shopifyProducts.length === 1 ? list(shopifyProducts[0].variants).filter(item => item.id === variant.shopifyVariantId && item.sku === variant.sku) : [];
    const shopifyMatches = mapped.length === 1 && mapped[0].available === true && !duplicateSkus.has(variant.sku)
      && shopifyVariantOption(mapped[0], profile.optionKey || "color") === variant.color && shopifyVariantOption(mapped[0], "size") === variant.size;
    if (!reasons.length) summary.frontDataMatches++;
    if (!reasons.length && back?.providerAreaMatches && back.photoLinked) summary.backDataMatches++;
    if (!reasons.length && shopifyMatches) summary.shopifyMappingMatches++;
    summary.variants.push({ printifyVariantId: variant.printifyVariantId, shopifyVariantId: variant.shopifyVariantId, sku: variant.sku,
      color: variant.color, size: variant.size, frontDataMatches: !reasons.length, reasons, front, back,
      shopifyMappingMatches: shopifyMatches, purchaseReady: false });
  }
  return summary;
}

export async function verifyReferencePhotos({ references, fetch, readLocalPhoto }) {
  const results = [];
  for (const reference of references) {
    const result = { referenceSha256: sha(reference.sourceUrl), expectedContentSha256: reference.sha256,
      localBytesMatch: false, liveBytesMatch: false, status: "unconfirmed" };
    results.push(result);
    try {
      const expectedSrc = `/cappatex/mockups/${reference.sha256}.jpg`;
      if (!/^[a-f0-9]{64}$/.test(reference.sha256) || reference.src !== expectedSrc) throw issue("invalid_photo_manifest");
      const bytes = await readLocalPhoto(reference.src);
      const size = customerImageSize(bytes, "image/jpeg");
      result.localBytesMatch = sha(bytes) === reference.sha256 && bytes.length === reference.bytes && size.width === reference.width && size.height === reference.height;
      if (!result.localBytesMatch) { result.status = "local_bytes_changed"; continue; }
      const response = await fetch(reference.sourceUrl, { method: "GET", signal: AbortSignal.timeout(15_000) });
      if (response.status !== 200) { await response.body?.cancel(); result.status = "live_read_unavailable"; continue; }
      const live = await boundedBytes(response, 2 * 1024 * 1024);
      result.liveBytesMatch = sha(live) === reference.sha256;
      result.status = result.liveBytesMatch ? "bytes_unchanged" : "live_bytes_changed";
    } catch { result.status = "photo_check_unavailable"; }
  }
  return results;
}

export async function auditCatalog({ token, profiles = CAPPATEX_DESIGN_PROFILES, now = Date.now(), fetchImpl = globalThis.fetch,
  verifyPhotos = false, verifyShipping = false, readShopify = true, photoReferences = [], readLocalPhoto }) {
  const config = readShopify ? shopifyStorefrontConfig() : null;
  if ((config && config.domain !== AUDIT_TARGET.shopifyDomain) || !token || /[\u0000-\u0020\u007f]/.test(token)) throw issue("invalid_read_configuration");
  targets(profiles);
  const report = { schemaVersion: 1, checkedAt: new Date(now).toISOString(), requests: [], issues: [], collections: [], products: [], photos: [],
    scope: { existingProductsOnly: true, readOnly: true, photoByteChecksRequested: verifyPhotos, providerShippingReadRequested: verifyShipping,
      shopifyStorefrontReadRequested: readShopify, renewsEvidence: false, confirmsShippingOrLabels: false,
      verifiesNativeOrderImport: false, confirmsWriteRights: false, grantsCheckout: false } };
  const photos = verifyPhotos ? photoReferences.filter(p => profiles.some(profile => [...profile.variants, ...list(profile.backVariants)].some(v => v.mockup.url === p.sourceUrl))) : [];
  const fetch = readOnlyTransport({ profiles, endpoint: config?.endpoint, photoUrls: photos.map(p => p.sourceUrl), verifyShipping, readShopify,
    fetchImpl, requests: report.requests });
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "AB3D-CAPPATEX-ReadOnlyAudit/1.0" };
  const shops = await getJson(fetch, "https://api.printify.com/v1/shops.json", headers);
  const matching = list(shops.data).filter(shop => (typeof shop?.id === "number" || typeof shop?.id === "string") && String(shop.id) === AUDIT_TARGET.shopId);
  if (matching.length !== 1 || matching[0].sales_channel !== "shopify") {
    report.issues.push(shops.issue || "connected_shop_not_verified"); report.shopReadStatus = shops.status; return report;
  }
  report.shop = { id: AUDIT_TARGET.shopId, title: typeof matching[0].title === "string" ? matching[0].title.slice(0, 120).replaceAll(token, "[redacted]") : null, salesChannel: "shopify" };
  const catalogs = new Map(), previousFetch = globalThis.fetch;
  try {
    if (readShopify) globalThis.fetch = fetch;
    for (const handle of readShopify ? [SHOPIFY_COLLECTIONS.cappatex, SHOPIFY_COLLECTIONS.cappatexBlanks] : []) {
      try {
        const catalog = await fetchShopifyCollection(handle); catalogs.set(handle, catalog);
        report.collections.push({ handle, readable: true, products: catalog.products.length, variants: catalog.products.reduce((sum, p) => sum + p.variants.length, 0) });
      } catch (caught) {
        const safe = ["shopify_collection_missing", "shopify_catalog_incomplete", "shopify_graphql_error"];
        report.collections.push({ handle, readable: false, issue: safe.includes(caught?.message) ? caught.message : "shopify_read_unavailable" });
      }
    }
  } finally { globalThis.fetch = previousFetch; }
  const blankCatalog = catalogs.get(SHOPIFY_COLLECTIONS.cappatexBlanks), duplicateSkus = duplicateShopifySkus(blankCatalog?.products || []);
  for (const profile of profiles) {
    const base = `https://api.printify.com/v1/catalog/blueprints/${profile.blueprintId}/print_providers`;
    const [product, provider] = await Promise.all([
      getJson(fetch, `https://api.printify.com/v1/shops/${profile.shopId}/products/${profile.printifyProductId}.json`, headers),
      getJson(fetch, `${base}/${profile.providerId}/variants.json`, headers),
    ]);
    const observation = inspectProfile(profile, product.data, provider.data, blankCatalog, duplicateSkus, now);
    observation.productReadStatus = product.status; observation.providerReadStatus = provider.status;
    if (product.issue || provider.issue) observation.issue = product.issue ? "product_read_unavailable" : "provider_read_unavailable";
    if (verifyShipping) {
      observation.providerShipping = observedShipping(profile, await getJson(fetch, `${base}/${profile.providerId}/shipping.json`, headers));
    }
    if (profile.blueprintId === 457 && profile.providerId === 26 && provider.status === 404) {
      const providers = await getJson(fetch, `${base}.json`, headers);
      observation.providerListReadStatus = providers.status;
      observation.targetProviderListed = Array.isArray(providers.data) ? providers.data.some(p => p?.id === 26) : null;
    }
    report.products.push(observation);
  }
  if (verifyPhotos) report.photos = await verifyReferencePhotos({ references: photos, fetch, readLocalPhoto });
  const photoStates = new Map(report.photos.map(photo => [photo.referenceSha256, photo.status]));
  const references = new Set();
  for (const product of report.products) for (const variant of product.variants) for (const side of [variant.front, variant.back].filter(Boolean)) {
    references.add(side.photo.referenceSha256);
    if (verifyPhotos) side.photo.bytesStatus = photoStates.get(side.photo.referenceSha256) || "unregistered_reference";
  }
  report.totals = { profiles: report.products.length, expiredProfiles: report.products.filter(p => p.profileStatus === "expired").length,
    frontDataMatches: report.products.reduce((sum, p) => sum + p.frontDataMatches, 0), backDataMatches: report.products.reduce((sum, p) => sum + p.backDataMatches, 0),
    shopifyMappingMatches: report.products.reduce((sum, p) => sum + p.shopifyMappingMatches, 0), unchangedPhotos: report.photos.filter(p => p.status === "bytes_unchanged").length,
    unconfirmedPhotoReferences: [...references].filter(reference => photoStates.get(reference) !== "bytes_unchanged").length };
  return report;
}

async function main() {
  const flags = process.argv.slice(2);
  if (flags.some(arg => !["--verify-photos", "--verify-shipping", "--printify-only"].includes(arg))
    || new Set(flags).size !== flags.length) throw issue("unsupported_arguments");
  const root = fs.realpathSync(process.cwd()), scriptRoot = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
  if (normalized(root) !== normalized(WORKSPACE) || normalized(scriptRoot) !== normalized(root)) throw issue("wrong_workspace");
  execFileSync("git", ["check-ignore", "--quiet", "--", ".env.local"], { stdio: "ignore" });
  const envPath = path.join(root, ".env.local");
  if (normalized(fs.realpathSync(envPath)) !== normalized(envPath) || fs.lstatSync(envPath).isSymbolicLink()) throw issue("redirected_env");
  const readShopify = !flags.includes("--printify-only");
  const verifyShipping = flags.includes("--verify-shipping");
  const { token, settings } = parseAuditEnvironment(fs.readFileSync(envPath, "utf8"), { requireCatalogToken: !readShopify || verifyShipping, readShopify });
  const oldValues = new Map((readShopify ? storefrontKeys : []).map(key => [key, process.env[key]]));
  let report;
  try {
    for (const key of oldValues.keys()) { if (settings[key] === undefined) delete process.env[key]; else process.env[key] = settings[key]; }
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/evidence/cappatex-mockup-assets.json"), "utf8"));
    report = await auditCatalog({ token, readShopify, verifyShipping, verifyPhotos: flags.includes("--verify-photos"),
      photoReferences: manifest.assets,
      readLocalPhoto: src => {
        const target = path.join(root, "public", src);
        if (normalized(fs.realpathSync(target)) !== normalized(target) || fs.lstatSync(target).isSymbolicLink()) throw issue("redirected_photo");
        return fs.readFileSync(target);
      } });
  } finally { for (const [key, value] of oldValues) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } }
  const outputDir = path.join(root, "outputs"); fs.mkdirSync(outputDir, { recursive: true });
  if (normalized(fs.realpathSync(outputDir)) !== normalized(outputDir)) throw issue("redirected_output");
  const filename = `cappatex-catalog-audit-${report.checkedAt.replaceAll(":", "-")}.json`, relative = `outputs/${filename}`;
  execFileSync("git", ["check-ignore", "--quiet", "--", relative], { stdio: "ignore" });
  let json = JSON.stringify(report, null, 2);
  for (const secret of [token, settings.SHOPIFY_STOREFRONT_ACCESS_TOKEN].filter(Boolean)) json = json.replaceAll(secret, "[redacted]");
  const fd = fs.openSync(path.join(outputDir, filename), "wx");
  try { fs.writeFileSync(fd, `${json}\n`, "utf8"); } finally { fs.closeSync(fd); }
  console.log(JSON.stringify({ output: relative, shopConfirmed: Boolean(report.shop), totals: report.totals || null, issues: report.issues }));
  if (!report.shop) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main().catch(() => {
  console.error("Audit could not complete safely. Check the workspace, ignored local configuration and existing read permissions."); process.exitCode = 1;
});

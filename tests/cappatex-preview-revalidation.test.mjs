import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CAPPATEX_DESIGN_PROFILES } from "../app/cappatex-design-profiles.ts";
import { CAPPATEX_PRINT_PROFILES } from "../app/cappatex-profiles.ts";
import { profileGeometryIsVerified, profileIsVerified } from "../app/cappatex-print-profile.ts";
import { resolveMockupAsset } from "../app/cappatex-mockup-assets.ts";
import { customerImageSize } from "../app/cappatex-upload-client.ts";

const root = new URL("../", import.meta.url);
const evidencePath = "docs/evidence/cappatex-preview-revalidation-2026-11-22.json";
const json = path => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const evidence = json(evidencePath);
const admin = json("docs/evidence/cappatex-shopify-admin-2026-11-22.json");
const inventory = json("docs/evidence/cappatex-mockup-assets.json");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const canonical = value => Array.isArray(value) ? value.map(canonical)
  : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
const canonicalDigest = value => digest(JSON.stringify(canonical(value)));
const expected = [
  ["gildan-64000-opt-front", 10, 0, "2026-10-09T19:15:00Z"],
  ["bella-3480-tde-front", 6, 6, "2026-10-10T15:02:00Z"],
  ["gildan-2400-opt-front", 14, 0, "2026-10-10T15:29:06.664Z"],
  ["poster-eu-opt-front", 4, 0, "2026-10-10T15:32:40.471Z"],
];
const at = Date.parse(evidence.checkedAt);
const renewed = expected.map(([id]) => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id));

test("the dated recheck renews exactly 34 front and six rear private variants, with no sales grant", () => {
  assert.equal(evidence.checkedAt, "2026-11-22T14:58:51.146Z");
  assert.deepEqual(evidence.scope, { privatePreviewOnly: true, grantsCheckout: false, grantsFulfillment: false,
    confirmsStorefrontAvailability: false, confirmsShippingPricesOrLabels: false });
  assert.deepEqual(evidence.counts, { frontVariants: 34, backVariants: 6 });
  assert.deepEqual(evidence.profiles.map(profile => profile.id), expected.map(([id]) => id));
  assert.deepEqual(CAPPATEX_DESIGN_PROFILES.filter(profile => profileGeometryIsVerified(profile, "23104859", at))
    .map(profile => profile.id), expected.map(([id]) => id));
  for (const [id, fronts, backs] of expected) {
    const profile = renewed.find(item => item.id === id);
    const proof = evidence.profiles.find(item => item.id === id);
    assert.equal(profile.version, "2026-11-22-preview-2");
    assert.equal(profile.variants.length, fronts);
    assert.equal(profile.backVariants?.length || 0, backs);
    assert.equal(proof.purchaseReady, false);
    assert.equal(profileIsVerified(profile, "23104859", at), false);
    assert.equal("preparedCheckout" in profile, false);
    assert.equal(CAPPATEX_PRINT_PROFILES.some(item => item.id === id || item.printifyProductId === profile.printifyProductId), false);
    assert.ok(profile.evidence.includes(evidencePath));
  }
});

test("renewal preserves each original verification duration and enforces both time boundaries", () => {
  for (const [id, , , priorVerifiedAt] of expected) {
    const profile = renewed.find(item => item.id === id);
    const proof = evidence.profiles.find(item => item.id === id);
    assert.equal(proof.previousVerifiedAt, priorVerifiedAt);
    assert.equal(proof.previousValidUntil, "2026-11-09T00:00:00Z");
    assert.equal(profile.verifiedAt, evidence.checkedAt);
    assert.equal(profile.validUntil, proof.validUntil);
    assert.equal(Date.parse(profile.validUntil) - Date.parse(profile.verifiedAt),
      Date.parse(proof.previousValidUntil) - Date.parse(proof.previousVerifiedAt));
    assert.equal(profileGeometryIsVerified(profile, "23104859", at - 1), false);
    assert.equal(profileGeometryIsVerified(profile, "23104859", at), true);
    assert.equal(profileGeometryIsVerified(profile, "23104859", Date.parse(profile.validUntil) - 1), true);
    assert.equal(profileGeometryIsVerified(profile, "23104859", Date.parse(profile.validUntil)), false);
    assert.equal(profileGeometryIsVerified(profile, "23104859", Date.parse("2027-01-01T00:00:00Z")), false);
    assert.equal(profileGeometryIsVerified(profile, "another-shop", at), false);
  }
});

test("evidence source fingerprints are portable across Git line endings and need no ignored CI output", () => {
  assert.equal(evidence.sources.length, 3);
  const providerAudit = evidence.sources[0];
  assert.equal(providerAudit.path, "outputs/cappatex-catalog-audit-2026-11-22T14-58-51.146Z.json");
  assert.equal(providerAudit.hashScope, "raw_file_bytes");
  assert.equal(providerAudit.sha256, "6e0abe54415ba417cdd9f805e759b25a46ed224cafdce2384886e7d140958a65");
  // The necessary provider observations are embedded below; ignored outputs are not CI inputs.
  for (const source of evidence.sources.slice(1)) {
    assert.equal(source.hashScope, "canonical_json_v1_sorted_keys_recursive_no_whitespace_utf8");
    assert.equal(canonicalDigest(json(source.path)), source.sha256);
    assert.equal(canonicalDigest(JSON.parse(readFileSync(new URL(source.path, root), "utf8").replace(/\r?\n/g, "\r\n"))), source.sha256);
  }
  assert.equal(admin.observedOn, "2026-11-22");
  assert.equal(admin.collection.publishedChannels, 0);
});

test("each renewed side matches exact current provider dimensions, Admin SKU/options and calibrated JPEG bytes", () => {
  const references = new Set();
  for (const proof of evidence.profiles) {
    const profile = renewed.find(item => item.id === proof.id);
    for (const key of ["shopId", "printifyProductId", "blueprintId", "providerId", "shopifyProductId", "version"])
      assert.equal(profile[key], proof[key]);
    assert.equal(proof.productReadStatus, 200); assert.equal(proof.providerReadStatus, 200);
    assert.ok(proof.historicalCalibrationEvidence.length > 0);
    for (const path of proof.historicalCalibrationEvidence) assert.ok(readFileSync(new URL(path, root)).length > 0);
    assert.deepEqual(proof.variants.map(variant => variant.printifyVariantId), profile.variants.map(variant => variant.printifyVariantId));
    const product = admin.products.find(item => `gid://shopify/Product/${item.productId}` === profile.shopifyProductId);
    assert.equal(product.status, "draft");
    for (const variant of proof.variants) {
      assert.equal(variant.purchaseReady, false);
      assert.equal(variant.currentProviderEnabledAndAvailable, true);
      assert.equal(variant.shopifyAdminDraftMappingMatches, true);
      const row = product.rows.filter(item => `gid://shopify/ProductVariant/${item[0]}` === variant.shopifyVariantId);
      assert.equal(row.length, 1);
      const [, sku, groupBy, groupValue, otherOption] = row[0];
      assert.equal(sku, variant.sku);
      assert.equal(groupBy === "Size" ? groupValue : otherOption, variant.size);
      assert.equal(groupBy === "Size" ? otherOption : groupValue, variant.color);
      const front = profile.variants.find(item => item.printifyVariantId === variant.printifyVariantId);
      for (const key of ["shopifyVariantId", "sku", "color", "size"]) assert.equal(front[key], variant[key]);
      assert.deepEqual(variant.sides.map(side => side.position), profile.backVariants ? ["front", "back"] : ["front"]);
      for (const side of variant.sides) {
        const source = side.position === "front" ? front
          : profile.backVariants.find(item => item.printifyVariantId === variant.printifyVariantId);
        assert.deepEqual(source.area, side.area);
        assert.equal(profileGeometryIsVerified({ ...profile, variants: [source] }, "23104859", at), true);
        assert.equal(side.providerAreaMatches, true); assert.equal(side.photoLinked, true);
        const observed = side.providerObservation;
        for (const key of ["position", "widthPx", "heightPx", "widthMm", "heightMm"])
          assert.equal(observed[key], source.area[key]);
        assert.equal(observed.minimumDpi, source.area.minDpi);
        assert.equal(observed.providerAreaMatches, true); assert.equal(observed.photoLinked, true);
        assert.equal(observed.photo.bytesStatus, "bytes_unchanged");
        assert.equal(observed.photo.referenceSha256, side.photo.sourceUrlSha256);
        assert.equal(digest(source.mockup.url), side.photo.sourceUrlSha256);
        assert.equal(canonicalDigest(source.mockup), side.photo.calibrationSha256);
        assert.equal(side.photo.bytesUnchanged, true);
        assert.equal(side.photo.localBytesMatch, true); assert.equal(side.photo.liveBytesMatch, true);
        const inventoryRow = inventory.assets.find(item => item.sourceUrl === source.mockup.url);
        assert.equal(inventoryRow.sha256, side.photo.contentSha256);
        assert.equal(inventoryRow.src, side.photo.src);
        assert.equal(resolveMockupAsset(source.mockup).src, side.photo.src);
        const bytes = readFileSync(new URL(`public${side.photo.src}`, root));
        assert.equal(digest(bytes), side.photo.contentSha256);
        const size = { width: side.photo.width, height: side.photo.height };
        assert.deepEqual(customerImageSize(bytes, "image/jpeg"), size);
        assert.deepEqual({ width: source.mockup.width, height: source.mockup.height }, size);
        references.add(side.photo.sourceUrlSha256);
      }
    }
  }
  assert.equal(references.size, 12);
  for (const excluded of evidence.excludedReferences) {
    assert.equal(references.has(excluded.sourceUrlSha256), false);
    assert.ok(["unregistered_reference", "live_bytes_changed"].includes(excluded.bytesStatus));
  }
});

test("held tanktop and unproven rear references stay absent; hoodie and pullover remain expired", () => {
  assert.deepEqual(evidence.heldVariants, [{ profileId: "bella-3480-tde-front", printifyVariantId: 24640,
    reason: "existing_variant_hold_and_unavailable" }]);
  const tank = renewed.find(profile => profile.id === "bella-3480-tde-front");
  for (const variants of [tank.variants, tank.backVariants])
    assert.equal(variants.some(variant => variant.printifyVariantId === 24640), false);
  assert.deepEqual(evidence.excludedSides.map(item => [item.profileId, item.side]),
    [["gildan-64000-opt-front", "back"], ["gildan-2400-opt-front", "back"]]);
  for (const side of evidence.excludedSides) assert.equal(renewed.find(profile => profile.id === side.profileId).backVariants, undefined);
  assert.equal(evidence.excludedProfiles.length, 2);
  for (const excluded of evidence.excludedProfiles) {
    const profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === excluded.id);
    for (const key of ["version", "verifiedAt", "validUntil"]) assert.equal(profile[key], excluded[key]);
    assert.equal(profile.validUntil, "2026-11-09T00:00:00Z");
    assert.equal(profileGeometryIsVerified(profile, "23104859", at), false);
  }
  assert.equal(evidence.excludedProfiles.find(profile => profile.id === "bc-wui23-tde-front").providerReadStatus, 404);
});

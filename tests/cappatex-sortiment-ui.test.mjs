// CAPPATEX range in the UI: groups and status come only from what the server delivers,
// the finished collection explains a loading problem differently from an empty list.
// Offline: registry geometry and invented fixture names; no product, price or approval is added.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, mount } from "./helpers/component-dom.mjs";

const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { deliveredGroups, designProductStatus, productGroup, variantSummary } = await import("../app/cappatex/design-product-groups.ts");
const { default: FinishedCollection } = await import("../app/cappatex/finished-collection.tsx");
after(closeHarness);

const registry = id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id);
// Server-shaped product as /api/cappatex/catalog delivers it (available flag per variant, back only where registered).
const delivered = (profile, { available = () => true, purchaseReady = false } = {}) => ({
  id: profile.id, name: profile.name, kind: profile.kind, purchaseReady, optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
  variants: profile.variants.map(variant => ({ ...variant, available: available(variant),
    ...(profile.backVariants?.some(back => back.printifyVariantId === variant.printifyVariantId) ? { back: {} } : {}) })),
});

test("every registered product lands in its own customer group; candidates get prepared groups", () => {
  const groups = Object.fromEntries(CAPPATEX_DESIGN_PROFILES.map(profile => [profile.id, productGroup(profile).label]));
  assert.deepEqual(groups, {
    "gildan-64000-opt-front": "T-Shirts", "bc-king-hoodie-opt-front": "Hoodies", "bella-3480-tde-front": "Tanktops",
    "bc-wui23-tde-front": "Pullover", "gildan-2400-opt-front": "Langarmshirts", "poster-eu-opt-front": "Poster",
  });
  // Invented candidate names (not registered, not delivered): only the group label is prepared.
  assert.equal(productGroup({ kind: "accessory", name: "Keramiktasse EU · Rundumdruck" }).label, "Tassen");
  assert.equal(productGroup({ kind: "accessory", name: "Mug 11oz" }).label, "Tassen");
  assert.equal(productGroup({ kind: "accessory", name: "Tough Case · Handyhülle" }).label, "Handyhüllen");
  assert.equal(productGroup({ kind: "accessory", name: "Stofftasche" }).label, "Accessoires");
  assert.equal(productGroup({ kind: "accessory", name: "Tassenuntersetzer" }).label, "Accessoires", "A word that only starts with «Tasse» is no mug");
});

test("only groups the server delivered appear, in a stable order with counts", () => {
  const active = ["poster-eu-opt-front", "bella-3480-tde-front", "gildan-2400-opt-front", "gildan-64000-opt-front"].map(registry);
  assert.deepEqual(deliveredGroups(active).map(group => `${group.label} ${group.count}`), ["Langarmshirts 1", "T-Shirts 1", "Tanktops 1", "Poster 1"]);
  assert.deepEqual(deliveredGroups([]), []);
  // Hoodie and pullover only show up once the server delivers them again.
  assert.ok(!deliveredGroups(active).some(group => ["hoodie", "sweatshirt", "mug", "phonecase"].includes(group.id)));
});

test("viewable, designable and orderable strictly follow the server answer", () => {
  const tank = registry("bella-3480-tde-front");
  assert.deepEqual(designProductStatus(delivered(tank), true), { viewable: true, designable: true, orderable: false });
  assert.deepEqual(designProductStatus(delivered(tank, { purchaseReady: true }), true), { viewable: true, designable: true, orderable: true });
  assert.deepEqual(designProductStatus(delivered(tank, { purchaseReady: true }), false), { viewable: true, designable: true, orderable: false },
    "A purchase-ready product is not orderable while the catalogue reports checkoutEnabled false");
  assert.deepEqual(designProductStatus(delivered(tank, { available: () => false, purchaseReady: true }), true), { viewable: true, designable: false, orderable: false },
    "Without an available variant nothing is designable or orderable, whatever purchaseReady says");
});

test("the range text counts only delivered, available variants and registered backs", () => {
  for (const id of ["gildan-64000-opt-front", "bella-3480-tde-front", "gildan-2400-opt-front", "poster-eu-opt-front"]) {
    const profile = registry(id), summary = variantSummary(delivered(profile));
    assert.deepEqual(summary.options.sort(), [...new Set(profile.variants.map(variant => variant.color))].sort(), id);
    assert.equal(summary.sides, profile.backVariants?.length ? "Vorder- & Rückseite" : "Vorderseite", id);
  }
  assert.match(variantSummary(delivered(registry("bella-3480-tde-front"))).text, /^\d+ Farben? · [0-9X]*[SML]+–[0-9X]*[SML]+ · Vorder- & Rückseite$/);
  assert.match(variantSummary(delivered(registry("poster-eu-opt-front"))).text, /^\d+ Papiere? · 2 Formate · Vorderseite$/);
  const onlyWhiteS = variantSummary(delivered(registry("gildan-64000-opt-front"), { available: variant => variant.color === "White" && variant.size === "S" }));
  assert.equal(onlyWhiteS.text, "1 Farbe · 1 Format · Vorderseite", "Unavailable variants are not advertised");
});

// Invented fixture article; no real ID or price.
const fixture = { id: "fixture-shirt", shopifyId: "gid://shopify/Product/1", handle: "fixture-shirt", name: "Fixture Shirt", category: "T-Shirt",
  vendor: "Fixture", price: 30, currency: "CHF", image: null, imageAlt: "", description: "Fixture.", leadTime: "Angabe im Checkout", colors: [], sizes: [],
  variants: [{ id: "v1", title: "S", sku: "F-1", available: true, price: 30, priceAmount: "30.0", currency: "CHF", size: "S", color: "", selectedOptions: [], image: null, imageAlt: null }] };

test("the finished collection tells a loading problem apart from an empty list and never invents articles", async () => {
  const unavailable = await mount(FinishedCollection, { products: null });
  assert.match(unavailable.text(), /gerade nicht erreichbar/);
  assert.equal(unavailable.container.querySelectorAll(".product-card").length, 0);
  assert.deepEqual([...unavailable.container.querySelectorAll("a")].map(link => link.getAttribute("href")), ["#studio"]);
  await unavailable.close();

  const empty = await mount(FinishedCollection, { products: [] });
  assert.match(empty.text(), /keine fertigen Artikel angezeigt/);
  assert.doesNotMatch(empty.text(), /nicht erreichbar/, "An empty list is not reported as an outage");
  await empty.close();

  const listed = await mount(FinishedCollection, { products: [fixture] });
  assert.equal(listed.container.querySelectorAll(".product-card").length, 1);
  assert.equal(listed.container.querySelector('[role="status"]'), null);
  await listed.close();
});

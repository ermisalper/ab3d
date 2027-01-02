// Start range: customers see the T-shirt only. The other studio products and the finished articles stay in code, Shopify and
// the server answer; CAPPATEX_FULL_RANGE_ENABLED=true shows them again. Display only, never an approval.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, json, mount, until } from "./helpers/component-dom.mjs";

const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const { START_PRODUCT_IDS, shownRange, startRangeOnly } = await import("../app/cappatex/start-range.ts");
const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { default: CappatexStudio } = await import("../app/cappatex/cappatex-studio.tsx");
after(closeHarness);

const [SHIRT, TANK, POSTER] = ["gildan-64000-opt-front", "bella-3480-tde-front", "poster-eu-opt-front"], ALL = [TANK, SHIRT, POSTER];
const products = orderable => ALL.map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
  id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, purchaseReady: orderable.includes(profile.id), blockedReason: null,
  mockupReferenceSize: profile.mockupReferenceSize, optionLabel: "Farbe", orderable: orderable.includes(profile.id),
  variants: profile.variants.map(variant => ({ ...structuredClone(variant), available: true, price: null, title: variant.size,
    orderOptions: orderable.includes(profile.id) ? [{ country: "CH", quantity: 1, sideSets: [["front"]] }] : [] })) }));
const answer = (list, orderable) => ({ products: list, catalogState: !list.length ? "empty" : orderable.length ? "orderable" : "design_only", checkoutEnabled: orderable.length > 0 });
const studio = (body, account = {}) => ({ url: "https://ab3d.example.test/cappatex#studio", fetch: async path => path === "/api/cappatex/catalog" ? json(body)
  : path === "/api/account" ? json({ account: { email: "kundin@example.test", cappatexGeneration: { enabled: false, pilotOwner: false }, cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false }, ...account } })
  : json({ error: "unexpected" }, 404) });
const notice = ui => ui.container.querySelector(".cappatex-catalog-notice"), state = ui => notice(ui)?.getAttribute("data-catalog-state");
const cards = ui => [...ui.container.querySelectorAll(".cappatex-product-card")].map(card => card.getAttribute("data-product-id") || card.querySelector(".cappatex-product-card-name").textContent);

test("the start range is the default; only the exact value true shows everything", () => {
  assert.deepEqual(START_PRODUCT_IDS, [SHIRT]);
  assert.ok(CAPPATEX_DESIGN_PROFILES.some(profile => profile.id === SHIRT), "The start product is a registered profile");
  for (const value of [undefined, "", "false", "TRUE", "1"]) assert.equal(startRangeOnly(value), true, String(value));
  assert.equal(startRangeOnly("true"), false);
});

test("the shown range never labels more than the server did", () => {
  const list = ALL.map(id => ({ id }));
  const mixed = { view: "orderable", orderable: [TANK] };
  assert.deepEqual(shownRange(list, mixed, true), { products: [{ id: SHIRT }], labels: { view: "design-only", orderable: [] } }, "A hidden orderable product opens nothing for the T-shirt");
  assert.deepEqual(shownRange(list, { view: "orderable", orderable: [SHIRT, TANK] }, true).labels, { view: "orderable", orderable: [SHIRT] });
  assert.deepEqual(shownRange([{ id: TANK }], mixed, true), { products: [], labels: { view: "empty", orderable: [] } }, "No substitute is shown");
  assert.deepEqual(shownRange(list, mixed, false), { products: list, labels: mixed });
});

test("the studio shows only the T-shirt, without product choice, mixed-list hint or link to articles", async () => {
  let ui = await mount(CappatexDesigner, { startRange: true }, studio(answer(products([SHIRT, POSTER]), [SHIRT, POSTER])));
  try {
    await until(() => assert.equal(state(ui), "orderable"));
    assert.equal(cards(ui).length, 1);
    assert.equal(ui.container.querySelector("#cappatex-product-heading") !== null, true);
    assert.doesNotMatch(ui.container.textContent, /Tanktop|Poster|Einige Produkte/);
    assert.equal(ui.container.querySelector(".cappatex-product-filter"), null);
  } finally { await ui.close(); }
  ui = await mount(CappatexDesigner, { startRange: true }, studio(answer(products([POSTER]), [POSTER])));
  try { await until(() => assert.equal(state(ui), "design-only")); } finally { await ui.close(); }
  ui = await mount(CappatexDesigner, { startRange: true }, studio(answer([], [])));
  try {
    await until(() => assert.equal(state(ui), "empty"));
    assert.equal(notice(ui).querySelector('a[href="#kollektion"]'), null, "No link to the hidden collection");
  } finally { await ui.close(); }
});

test("blocked entries of hidden products stay hidden, also for the operator", async () => {
  const blocked = [{ id: SHIRT, name: "Unisex T-Shirt", kind: "tshirt", reasonCode: "profile_expired" }, { id: TANK, name: "Tanktop", kind: "tanktop", reasonCode: "profile_expired" }];
  const ui = await mount(CappatexDesigner, { startRange: true }, studio({ ...answer([], []), blockedProducts: blocked }, { cappatexGeneration: { enabled: false, pilotOwner: true } }));
  try {
    await until(() => assert.equal(ui.container.querySelectorAll(".cappatex-unavailable-card").length, 1));
    assert.match(ui.container.querySelector(".cappatex-unavailable-card").textContent, /T-Shirt/);
  } finally { await ui.close(); }
});

test("the start page has no product kinds, no collection and no link to them; the full range brings all back", async () => {
  const render = async startRange => {
    const ui = await mount(CappatexStudio, { startRange, finishedProducts: [] }, studio(answer(products([]), [])));
    try {
      await until(() => assert.equal(state(ui), "design-only"));
      return { categories: ui.container.querySelectorAll(".cx-categories").length, collection: ui.container.querySelectorAll("#kollektion").length,
        links: [...ui.container.querySelectorAll('a[href*="kollektion"]')].length, cards: cards(ui).length };
    } finally { await ui.close(); }
  };
  assert.deepEqual(await render(true), { categories: 0, collection: 0, links: 0, cards: 1 });
  const full = await render(false);
  assert.deepEqual([full.categories, full.collection, full.cards], [1, 1, 3]);
  assert.ok(full.links >= 1);
});

test("pages use the switch: no article is loaded at the start and old article links lead to the start page", () => {
  const home = readFileSync("app/cappatex/page.tsx", "utf8"), article = readFileSync("app/cappatex/kollektion/[handle]/page.tsx", "utf8");
  assert.match(home, /startRange \? null : fetchCollectionForPage\("cappatex"\)/);
  assert.match(article, /if \(startRangeOnly\(\)\) redirect\("\/cappatex"\);/);
  for (const path of ["app/cappatex/page.tsx", "app/cappatex/layout.tsx", "app/brand.ts"]) assert.doesNotMatch(readFileSync(path, "utf8"), /Poster|Tanktop|Langarm|Accessoires/, path);
});

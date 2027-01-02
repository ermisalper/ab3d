// Product step of the real CAPPATEX studio with the catalogue contract of GET /api/cappatex/catalog: HTTP 200 with
// catalogState (empty | design_only | orderable), a boolean `orderable` on every product and checkoutEnabled as the
// alias for «at least one product orderable»; HTTP 503 with code catalog_unavailable and no catalogState.
// The labels only mark products and the step: the studio offers no checkout of its own, whatever the catalogue says.
// Offline: catalogue, account and motif answers are synthetic stubs. Nothing is created, saved, paid or ordered,
// no provider is contacted and prices stay null. The server texts below are synthetic test texts.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, emulateFocus, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { catalogLabels } = await import("../app/cappatex/design-product-groups.ts");
const { customerProductName } = await import("../app/cappatex/display-names.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
after(closeHarness);
emulateFocus();

const [TANK, SHIRT, LONG, POSTER] = ["bella-3480-tde-front", "gildan-64000-opt-front", "gildan-2400-opt-front", "poster-eu-opt-front"];
const ALL = [TANK, SHIRT, LONG, POSTER];
const TEXT = { mixed: "Testkatalog: zwei Produkte sind bestellbar.", designOnly: "Testkatalog: Gestalten möglich, Bestellungen gesperrt.",
  empty: "Testkatalog: noch keine Blanko-Produkte.", outage: "Testkatalog: Verfügbarkeit nicht bestätigt.", legacy: "Testkatalog: ältere Antwort." };
// Customers read a short text of the page; the server message stays with the operator view and the answer itself.
const MIXED_HINT = "Einige Produkte kannst du schon gestalten, aber noch nicht bestellen.", DESIGN_HINT = "Gestalten kannst du schon jetzt.";
const LOCKED = "Bestellen ist noch nicht möglich";
const MOTIF_ID = "CPX-QUERFORMAT01";
const motif = { designId: MOTIF_ID, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400,
  previewUrl: `/api/cappatex/artwork/${MOTIF_ID}`, source: "upload", canDownloadOriginal: false };

// Server-shaped design products from the registry geometry. `ready` sets purchaseReady; `orderable` (when given) adds the
// boolean of the current contract to every product, otherwise the product has no such field (older answer).
function catalogProducts({ ready = [], orderable, available = () => true } = {}) {
  return ALL.map(id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id)).map(profile => ({
    id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version,
    purchaseReady: ready.includes(profile.id), blockedReason: ready.includes(profile.id) ? null : "Offline test; no sales approval",
    mockupReferenceSize: profile.mockupReferenceSize, optionLabel: profile.optionKey === "paper" ? "Papier" : "Farbe",
    ...(orderable ? { orderable: orderable.includes(profile.id) } : {}),
    variants: profile.variants.map(variant => ({ ...structuredClone(variant), available: available(profile), price: null, title: `${variant.color} / ${variant.size}`,
      ...(orderable ? { orderOptions: orderable.includes(profile.id) ? [{ country: "CH", quantity: 1, sideSets: [["front"]] }] : [] } : {}) })),
  }));
}
const nameOf = id => CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === id).name;
const customer = { account: { email: "kundin@example.test", cappatexGeneration: { enabled: false, pilotOwner: false },
  cappatexUpload: { enabled: false }, capabilities: { canDownloadHd: false } } };

function studio(catalog, { account = () => json(customer), url = "https://ab3d.example.test/cappatex#studio" } = {}) {
  const calls = [], writes = [], unexpected = [];
  let catalogAttempts = 0, accountAttempts = 0;
  return { calls, writes, unexpected, url, get catalogAttempts() { return catalogAttempts; }, fetch: async (path, init = {}) => {
    const method = init.method || "GET";
    calls.push(`${method} ${path}`);
    if (method !== "GET") { writes.push(`${method} ${path}`); return json({ error: "Im Test gesperrt." }, 405); }
    if (path === "/api/cappatex/catalog") return catalog(++catalogAttempts);
    if (path === "/api/account") return account(++accountAttempts);
    if (path === `/api/cappatex/designs/${MOTIF_ID}`) return json(motif);
    unexpected.push(path); return json({ error: "unexpected" }, 404);
  } };
}
const motifLink = productId => {
  const variant = CAPPATEX_DESIGN_PROFILES.find(profile => profile.id === productId).variants[0];
  return `https://ab3d.example.test/cappatex?designId=${MOTIF_ID}&profileId=${productId}&variantId=${encodeURIComponent(variant.shopifyVariantId)}#studio`;
};

const notice = ui => ui.container.querySelector(".cappatex-catalog-notice");
const noticeState = ui => notice(ui)?.getAttribute("data-catalog-state");
const stageOf = ui => ui.container.querySelector("#studio").getAttribute("data-stage");
const visible = element => { if (!element) return false; for (let node = element; node; node = node.parentElement) if (node.hasAttribute?.("hidden")) return false; return true; };
const missing = element => element === null || element === undefined;
const paragraphs = element => [...element.querySelectorAll("p")].map(paragraph => paragraph.textContent);
const badges = ui => [...ui.container.querySelectorAll(".cappatex-product-card")].map(card => [card.querySelector(".cappatex-product-card-name").textContent,
  ...[...card.querySelectorAll(".cappatex-product-badges span")].map(badge => badge.textContent)]);
const expectedBadges = orderable => ALL.map(id => [customerProductName(nameOf(id)), ...(orderable.includes(id) ? [] : ["Noch nicht bestellbar"])]);
// Where the focus is, as text: DOM nodes must never end up in an assertion diff (it would print the whole document).
const focusTarget = () => { const element = document.activeElement;
  return element === document.body ? "body" : element.id ? `#${element.id}` : `${element.tagName.toLowerCase()} ${element.textContent.trim().slice(0, 40)}`; };
function assertNoCheckoutPath(ui, label) {
  const links = [...ui.container.querySelectorAll("a")].map(link => link.getAttribute("href") || "");
  assert.ok(!links.some(href => /checkout|myshopify|\/cart/i.test(href)), `${label}: no checkout link (${links.join(", ")})`);
  const buttons = [...ui.container.querySelectorAll("button")].map(button => button.textContent.trim());
  assert.ok(!buttons.some(text => /kasse|checkout|jetzt bestellen|warenkorb|kaufen/i.test(text)), `${label}: no checkout button (${buttons.join(" | ")})`);
}
async function productStep(ui) {
  if (stageOf(ui) !== "2") await ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[1]);
  assert.equal(stageOf(ui), "2");
}

test("catalogLabels: each product by its own boolean orderable; an older answer keeps the previous rule; anything partial, invalid or contradictory labels nothing orderable", () => {
  const products = (ready, orderable, options) => catalogProducts({ ready, orderable, ...options });
  const locked = (view = "design-only") => ({ contract: "invalid", view, orderable: [] });
  const oneUnflagged = products([SHIRT], [SHIRT]); delete oneUnflagged[3].orderable;
  const textFlag = products([SHIRT], [SHIRT]); textFlag[1].orderable = "true";
  const twice = products([SHIRT], [SHIRT]); twice[3].id = SHIRT;
  const withOptions = (id, orderOptions) => products([SHIRT], [SHIRT]).map(product => product.id !== id ? product
    : { ...product, variants: product.variants.map(variant => ({ ...variant, orderOptions })) });
  const cases = [
    ["mixed list", { products: products([SHIRT, LONG, POSTER], [SHIRT, POSTER]), catalogState: "orderable", checkoutEnabled: true },
      { contract: "current", view: "orderable", orderable: [SHIRT, POSTER] }],
    ["every product orderable", { products: products(ALL, ALL), catalogState: "orderable", checkoutEnabled: true }, { contract: "current", view: "orderable", orderable: ALL }],
    ["design_only, one product purchaseReady", { products: products([SHIRT], []), catalogState: "design_only", checkoutEnabled: false },
      { contract: "current", view: "design-only", orderable: [] }],
    ["empty", { products: [], catalogState: "empty", checkoutEnabled: false }, { contract: "current", view: "empty", orderable: [] }],
    ["older answer, mixed", { products: products([SHIRT]), checkoutEnabled: true }, { contract: "legacy", view: "design-only", orderable: [SHIRT] }],
    ["older answer, every product ready", { products: products(ALL), checkoutEnabled: true }, { contract: "legacy", view: "orderable", orderable: ALL }],
    ["older answer, checkout off", { products: products(ALL), checkoutEnabled: false }, { contract: "legacy", view: "design-only", orderable: [] }],
    ["older answer, empty", { products: [], checkoutEnabled: false }, { contract: "legacy", view: "empty", orderable: [] }],
    ["catalogState without product flags", { products: products(ALL), catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["product flags without catalogState", { products: products([SHIRT], [SHIRT]), checkoutEnabled: true }, locked()],
    ["one product without flag", { products: oneUnflagged, catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["unknown catalogState", { products: products([SHIRT], [SHIRT]), catalogState: "bestellbar", checkoutEnabled: true }, locked()],
    ["catalogState null", { products: products([SHIRT], [SHIRT]), catalogState: null, checkoutEnabled: true }, locked()],
    ["orderable as text", { products: textFlag, catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["checkoutEnabled missing", { products: products([SHIRT], [SHIRT]), catalogState: "orderable" }, locked()],
    ["checkoutEnabled as text", { products: products([SHIRT], [SHIRT]), catalogState: "orderable", checkoutEnabled: "true" }, locked()],
    ["orderable state, checkout off", { products: products([SHIRT], [SHIRT]), catalogState: "orderable", checkoutEnabled: false }, locked()],
    ["checkout on, nothing orderable", { products: products([SHIRT], []), catalogState: "design_only", checkoutEnabled: true }, locked()],
    ["design_only with an orderable product", { products: products([SHIRT], [SHIRT]), catalogState: "design_only", checkoutEnabled: true }, locked()],
    ["orderable state, nothing orderable", { products: products([], []), catalogState: "orderable", checkoutEnabled: false }, locked()],
    ["empty state with products", { products: products([], []), catalogState: "empty", checkoutEnabled: false }, locked()],
    ["design_only without products", { products: [], catalogState: "design_only", checkoutEnabled: false }, locked("empty")],
    ["orderable without purchaseReady", { products: products([], [SHIRT]), catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["orderable without an available variant", { products: products([SHIRT], [SHIRT], { available: profile => profile.id !== SHIRT }),
      catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["orderable without order options (country, quantity, sides)", { products: withOptions(SHIRT, []), catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["orderable with an unreadable order option", { products: withOptions(SHIRT, [{ country: "CH", quantity: 0, sideSets: [["front"]] }]), catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["order options on a product that is not orderable", { products: withOptions(TANK, [{ country: "CH", quantity: 1, sideSets: [["front"]] }]), catalogState: "orderable", checkoutEnabled: true }, locked()],
    ["the same product id twice", { products: twice, catalogState: "orderable", checkoutEnabled: true }, locked()],
  ];
  for (const [label, answer, expected] of cases) assert.deepEqual(catalogLabels(answer), expected, label);
});

test("mixed list: each product is labelled by its own orderable, the step is not shown as locked and names the label; no checkout path", async () => {
  // LONG is purchaseReady but not orderable: the label follows `orderable`, never purchaseReady alone.
  const fixture = studio(() => json({ products: catalogProducts({ ready: [SHIRT, LONG, POSTER], orderable: [SHIRT, POSTER] }),
    catalogState: "orderable", checkoutEnabled: true, message: TEXT.mixed }), { url: motifLink(TANK) });
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "orderable"));
    await productStep(ui);
    assert.ok(visible(notice(ui)));
    assert.ok(missing(notice(ui).querySelector("h3")), "no lock heading when a product is orderable");
    assert.doesNotMatch(notice(ui).textContent, /gesperrt/);
    assert.deepEqual(paragraphs(notice(ui)), [MIXED_HINT], "a short hint; the products themselves carry the label");
    assert.equal(notice(ui).querySelector('[role="status"]').textContent, MIXED_HINT);
    assert.deepEqual(badges(ui), expectedBadges([SHIRT, POSTER]));
    // The label is part of each card's accessible name: nothing inside a card may replace its visible text with an aria-label.
    assert.deepEqual([...ui.container.querySelectorAll(".cappatex-product-card [aria-label]")].map(element => element.getAttribute("aria-label")), []);
    assertNoCheckoutPath(ui, "mixed product step");
    await ui.click(ui.container.querySelector(".cappatex-stage-actions .button.primary"));
    assert.equal(stageOf(ui), "3");
    assert.match(ui.text(), /Noch nicht bestellbar/);
    assert.ok(missing(ui.container.querySelector(".cappatex-preparation")), "a customer without the preparation release gets no save or checkout panel");
    assertNoCheckoutPath(ui, "mixed review step");
    assert.deepEqual(fixture.writes, []);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("design_only: the lock heading with the server text, no product «Bestellbar» although one is purchaseReady", async () => {
  const fixture = studio(() => json({ products: catalogProducts({ ready: [SHIRT], orderable: [] }), catalogState: "design_only",
    checkoutEnabled: false, message: TEXT.designOnly }));
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "design-only"));
    await productStep(ui);
    assert.ok(visible(notice(ui)));
    assert.equal(notice(ui).querySelector("h3").textContent, LOCKED);
    assert.deepEqual(paragraphs(notice(ui)), [DESIGN_HINT]);
    assert.ok(missing(notice(ui).querySelector("button")));
    assert.deepEqual(badges(ui), expectedBadges([]));
    assertNoCheckoutPath(ui, "design_only product step");
    assert.deepEqual(fixture.writes, []);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("empty: no selectable products, the finished collection instead, no retry and no product picker", async () => {
  const fixture = studio(() => json({ products: [], catalogState: "empty", checkoutEnabled: false, message: TEXT.empty }));
  const ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "empty"));
    await productStep(ui);
    assert.ok(visible(notice(ui)));
    assert.equal(notice(ui).querySelector("h3").textContent, "Zurzeit ist kein Produkt verfügbar");
    assert.deepEqual(paragraphs(notice(ui)), ["Dein Motiv kannst du trotzdem schon gestalten."]);
    assert.equal(notice(ui).querySelector("a").getAttribute("href"), "#kollektion");
    assert.ok(missing(notice(ui).querySelector("button")));
    assert.equal(visible(ui.container.querySelector(".cappatex-comparison")), false);
    assert.equal(ui.container.querySelectorAll(".cappatex-product-card").length, 0);
    assert.ok(missing(ui.container.querySelector('[role="alert"]')), "an empty catalogue is no error");
    assertNoCheckoutPath(ui, "empty product step");
    assert.deepEqual(fixture.calls.sort(), ["GET /api/account", "GET /api/cappatex/catalog"]);
  } finally { await ui.close(); }
});

test("HTTP503 with code catalog_unavailable: the existing outage with «Erneut prüfen», even beside a full contract; the focus returns to the retry, then to the product step", async () => {
  const outage = { code: "catalog_unavailable", message: TEXT.outage };
  const mixed = { products: catalogProducts({ ready: [SHIRT, POSTER], orderable: [SHIRT, POSTER] }), catalogState: "orderable", checkoutEnabled: true, message: TEXT.mixed };
  const fixture = studio(attempt => attempt === 1 ? json(outage, 503) : attempt === 2 ? json({ ...outage, ...mixed }, 503) : json(mixed));
  const ui = await mount(CappatexDesigner, {}, fixture);
  const assertOutage = label => {
    assert.equal(noticeState(ui), "unavailable", label);
    assert.equal(notice(ui).querySelector("h3").textContent, "Produkte gerade nicht erreichbar", label);
    assert.doesNotMatch(notice(ui).textContent, new RegExp(`${TEXT.outage}|${TEXT.mixed}`), `${label}: the outage keeps its own text`);
    assert.ok(notice(ui).querySelector("button[data-retry]"), `${label}: «Erneut prüfen» is offered`);
    assert.deepEqual(badges(ui), [], `${label}: nothing to choose, nothing labelled`);
    assert.equal(visible(ui.container.querySelector(".cappatex-comparison")), false, label);
  };
  try {
    await until(() => assert.equal(noticeState(ui), "unavailable"));
    await productStep(ui);
    assertOutage("first answer 503");
    assertNoCheckoutPath(ui, "outage");

    // Keyboard use: the retry has the focus. A second 503, now beside a complete orderable contract, is still the outage.
    notice(ui).querySelector("button[data-retry]").focus();
    await ui.click(notice(ui).querySelector("button[data-retry]"));
    await until(() => { assert.equal(fixture.catalogAttempts, 2); assertOutage("second answer 503 with a full contract"); });
    await until(() => assert.equal(focusTarget(), "button Erneut prüfen", "the focus is back on the «Erneut prüfen» offered again"));
    assert.ok(document.activeElement === notice(ui).querySelector("button[data-retry]"));

    await ui.click(notice(ui).querySelector("button[data-retry]"));
    await until(() => assert.equal(noticeState(ui), "orderable"));
    assert.deepEqual(badges(ui), expectedBadges([SHIRT, POSTER]));
    assert.deepEqual(paragraphs(notice(ui)), [MIXED_HINT]);
    await until(() => assert.equal(focusTarget(), "#cappatex-product", "the retry is gone; the focus goes to the product step, not to the page"));
    assert.equal(stageOf(ui), "2");
    assertNoCheckoutPath(ui, "after the retry");
    assert.equal(fixture.catalogAttempts, 3);
    assert.deepEqual(fixture.writes, []);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

test("older complete answer without catalogState and orderable: the previous fallback, both for a mixed list and for a fully ready one", async () => {
  // Mixed: the step keeps the lock heading next to the server text; the badge still follows purchaseReady and checkoutEnabled.
  let fixture = studio(() => json({ products: catalogProducts({ ready: [SHIRT] }), checkoutEnabled: true, message: TEXT.legacy }));
  let ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "design-only"));
    await productStep(ui);
    assert.equal(notice(ui).querySelector("h3").textContent, LOCKED);
    assert.deepEqual(paragraphs(notice(ui)), [DESIGN_HINT]);
    assert.deepEqual(badges(ui), expectedBadges([SHIRT]));
    assertNoCheckoutPath(ui, "older mixed answer");
  } finally { await ui.close(); }
  // Every product ready and checkout enabled: orderable without the lock and without the mixed-list hint.
  fixture = studio(() => json({ products: catalogProducts({ ready: ALL }), checkoutEnabled: true, message: TEXT.legacy }));
  ui = await mount(CappatexDesigner, {}, fixture);
  try {
    await until(() => assert.equal(noticeState(ui), "orderable"));
    await productStep(ui);
    assert.equal(visible(notice(ui)), false, "nothing to explain when everything can be ordered");
    assert.deepEqual(badges(ui), expectedBadges(ALL));
    assertNoCheckoutPath(ui, "older ready answer");
    assert.deepEqual(fixture.writes, []);
  } finally { await ui.close(); }
});

test("broken answers: a partial, invalid or contradictory contract labels nothing orderable; an unreadable list is the outage, never a crash", async () => {
  const flagged = (ready, orderable) => catalogProducts({ ready, orderable });
  const textFlag = flagged(ALL, ALL); textFlag[0].orderable = "true";
  const cases = [
    // Under the previous rule this list would be fully «Bestellbar»; a half-sent new contract must not fall back to it.
    ["catalogState without product flags", { products: catalogProducts({ ready: ALL }), catalogState: "orderable", checkoutEnabled: true }],
    ["product flags without catalogState", { products: flagged(ALL, ALL), checkoutEnabled: true }],
    ["unknown catalogState", { products: flagged(ALL, ALL), catalogState: "bestellbar", checkoutEnabled: true }],
    ["orderable as text", { products: textFlag, catalogState: "orderable", checkoutEnabled: true }],
    ["orderable state, checkout off", { products: flagged(ALL, ALL), catalogState: "orderable", checkoutEnabled: false }],
    ["orderable without purchaseReady", { products: flagged([], [SHIRT]), catalogState: "orderable", checkoutEnabled: true }],
    ["empty state beside products", { products: flagged([], []), catalogState: "empty", checkoutEnabled: false }],
  ];
  for (const [label, body] of cases) {
    const fixture = studio(() => json({ ...body, message: TEXT.mixed })), ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.equal(noticeState(ui), "design-only", label));
      await productStep(ui);
      assert.equal(notice(ui).querySelector("h3").textContent, LOCKED, `${label}: the step keeps the lock`);
      assert.deepEqual(badges(ui), expectedBadges([]), `${label}: no product «Bestellbar»`);
      assert.ok(!paragraphs(notice(ui)).includes(MIXED_HINT), `${label}: no mixed-list hint`);
      assertNoCheckoutPath(ui, label);
      assert.deepEqual(fixture.writes, []);
    } finally { await ui.close(); }
  }
  for (const [label, answer] of [["a product entry null", () => json({ products: [null], catalogState: "empty", checkoutEnabled: false, message: TEXT.mixed })],
    ["a product without variants", () => json({ products: [{ id: SHIRT, name: nameOf(SHIRT), kind: "tshirt", orderable: false }], catalogState: "design_only", checkoutEnabled: false })],
    ["no JSON", () => new Response("<html>Upstream</html>", { status: 200, headers: { "Content-Type": "text/html" } })]]) {
    const fixture = studio(answer), ui = await mount(CappatexDesigner, {}, fixture);
    try {
      await until(() => assert.equal(noticeState(ui), "unavailable", label));
      await productStep(ui);
      assert.ok(notice(ui).querySelector("button[data-retry]"), `${label}: «Erneut prüfen» is offered`);
      assert.deepEqual(badges(ui), [], label);
      assert.doesNotMatch(ui.text(), /Upstream|Testkatalog/, `${label}: nothing of the broken answer is shown`);
    } finally { await ui.close(); }
  }
});

test("an account that stays unconfirmed: the focus returns to the account notice's «Erneut prüfen», and to the current step once confirmed", async () => {
  const fixture = studio(() => json({ products: catalogProducts({ ready: [], orderable: [] }), catalogState: "design_only", checkoutEnabled: false, message: TEXT.designOnly }),
    { account: attempt => attempt < 3 ? json({ error: "Synthetisch nicht erreichbar." }, 500) : json(customer) });
  const ui = await mount(CappatexDesigner, {}, fixture);
  const retry = () => ui.container.querySelector(".cappatex-account-notice button[data-retry]");
  try {
    await until(() => assert.ok(retry()));
    retry().focus();
    await ui.click(retry());
    await until(() => assert.equal(focusTarget(), "button Erneut prüfen"));
    assert.ok(document.activeElement === retry(), "the same session offers the account check again and the focus is on it");
    await ui.click(retry());
    await until(() => assert.ok(missing(retry())));
    await until(() => assert.equal(focusTarget(), "#cappatex-motif", "confirmed: the notice is gone, the focus is on the current step"));
    assert.deepEqual(fixture.writes, []);
    assert.deepEqual(fixture.unexpected, []);
  } finally { await ui.close(); }
});

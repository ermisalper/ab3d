// The studio's order choices come only from the server-confirmed orderOptions per variant. Offline, synthetic answers and prices.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeHarness, emulateFocus, json, mount, until } from "./helpers/component-dom.mjs";

const { default: CappatexDesigner } = await import("../app/cappatex/cappatex-designer.tsx");
const { confirmedOrderOptions, orderChoice } = await import("../app/cappatex/order-options.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
after(closeHarness);
emulateFocus();

const PILOT = "gildan-64000-opt-front", ID = "CPX-QUERFORMAT01";
const front = (country, quantity) => ({ country, quantity, sideSets: [["front"]] });
const motif = { designId: ID, width: 2400, height: 1600, previewWidth: 600, previewHeight: 400, previewUrl: `/api/cappatex/artwork/${ID}`, source: "upload", canDownloadOriginal: false };
/** Server-shaped answer: `options(index)` gives the orderOptions of each variant. */
function answer(options, { back = false } = {}) {
  const profile = CAPPATEX_DESIGN_PROFILES.find(item => item.id === PILOT);
  const variants = profile.variants.map((variant, index) => ({ ...structuredClone(variant), available: true, title: `${variant.color} / ${variant.size}`,
    orderOptions: options(index), price: options(index).length ? { amount: "30.00", currencyCode: "CHF" } : null,
    ...(back ? { back: { area: { ...structuredClone(variant.area), position: "back" }, mockup: structuredClone(variant.mockup) } } : {}) }));
  const orderable = variants.some(variant => variant.orderOptions.length > 0);
  return { products: [{ id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version, optionLabel: "Farbe", orderable,
    purchaseReady: orderable, blockedReason: orderable ? null : "Offline test", variants }],
    catalogState: orderable ? "orderable" : "design_only", checkoutEnabled: orderable, message: "Testkatalog." };
}
const account = (overrides = {}) => ({ account: { email: "kundin@example.test", tokenBalance: 5, cappatexGeneration: { enabled: true, pilotOwner: false },
  cappatexUpload: { enabled: true }, capabilities: { canDownloadHd: false }, ...overrides } });
async function open(catalog, { status = 200, who = account(), query = "" } = {}) {
  const writes = [];
  const variant = CAPPATEX_DESIGN_PROFILES.find(item => item.id === PILOT).variants[0];
  const ui = await mount(CappatexDesigner, {}, {
    url: `https://pilot.example.test/cappatex?designId=${ID}&profileId=${PILOT}&variantId=${encodeURIComponent(variant.shopifyVariantId)}${query}#studio`,
    fetch: async (path, init = {}) => {
      if ((init.method || "GET") !== "GET") { writes.push(`${init.method} ${path}`); return json({ error: "gesperrt" }, 405); }
      return path === "/api/cappatex/catalog" ? json(catalog, status) : path === "/api/account" ? json(who) : path.startsWith("/api/cappatex/designs/") ? json(motif) : json({}, 404);
    } });
  await until(() => assert.notEqual(ui.container.querySelector(".cappatex-catalog-notice").getAttribute("data-catalog-state"), "loading"));
  await until(() => assert.ok(!ui.button(/^1Motiv/)?.disabled));
  return { ui, writes };
}
const selects = ui => ui.container.querySelectorAll(".cappatex-order-config select");
const labels = select => [...select.querySelectorAll("option")].map(option => option.textContent);
const state = ui => ui.container.querySelector("#cappatex-save .cappatex-order-state");
const step = (ui, number) => ui.click(ui.container.querySelectorAll(".cappatex-flow-steps button")[number - 1]);

test("only complete and readable options of an available variant count; anything else means none", () => {
  const options = [front("CH", 1), front("CH", 2)];
  assert.deepEqual(confirmedOrderOptions({ available: true, orderOptions: options }), options);
  for (const variant of [undefined, {}, { available: true }, { available: true, orderOptions: [] }, { available: false, orderOptions: options }, { available: true, orderOptions: "CH" },
    ...[null, front("DE", 1), front("CH", 0), front("CH", 6), front("CH", "1"), { country: "CH", quantity: 1 }, { country: "CH", quantity: 1, sideSets: [] },
      { country: "CH", quantity: 1, sideSets: [[]] }, { country: "CH", quantity: 1, sideSets: [["front", "front"]] }, { country: "CH", quantity: 1, sideSets: [["sleeve"]] }]
      .map(bad => ({ available: true, orderOptions: [front("CH", 3), bad] })), { available: true, orderOptions: [front("CH", 1), front("CH", 1)] }])
    assert.deepEqual(confirmedOrderOptions(variant), [], JSON.stringify(variant));
});

test("country, quantity and sides must match one option exactly; an unconfirmed value stays selected and marked", () => {
  const options = [front("CH", 1), front("CH", 3)];
  assert.equal(orderChoice(options, "CH", 1, ["front"]).state, "orderable");
  const two = orderChoice(options, "CH", 2, ["front"]);
  assert.equal(two.state, "amount");
  assert.match(two.text, /Schweiz mit 1 oder 3 Stück/);
  assert.deepEqual(two.quantities, [{ value: 1, confirmed: true }, { value: 2, confirmed: false }, { value: 3, confirmed: true }]);
  const abroad = orderChoice(options, "LI", 1, ["front"]);
  assert.equal(abroad.state, "amount");
  assert.deepEqual(abroad.countries, [{ value: "CH", confirmed: true }, { value: "LI", confirmed: false }]);
  for (const sides of [["back"], ["front", "back"]]) assert.equal(orderChoice(options, "CH", 1, sides).state, "sides");
  assert.equal(orderChoice([{ country: "CH", quantity: 1, sideSets: [["back", "front"]] }], "CH", 1, ["front", "back"]).state, "orderable", "order of sides is irrelevant");
  assert.equal(orderChoice([], "CH", 1, ["front"]).state, "locked");
  assert.deepEqual(orderChoice([], "CH", 1, ["front"]).countries, [{ value: "CH", confirmed: true }], "only Switzerland is offered");
});

test("Swiss pilot for a customer: only Switzerland, the confirmed quantities and the front; the saving step is there", async () => {
  const { ui, writes } = await open(answer(() => [front("CH", 1), front("CH", 2)]));
  try {
    await step(ui, 3);
    const [quantity, country] = selects(ui);
    assert.deepEqual(labels(quantity), ["1", "2"]);
    assert.deepEqual(labels(country), ["Schweiz"]);
    assert.equal(state(ui).getAttribute("data-order-state"), "orderable");
    await ui.change(quantity, "2");
    assert.equal(state(ui).getAttribute("data-order-state"), "orderable");
    assert.match(ui.container.querySelector(".cappatex-order-config strong").textContent, /60\.00/);
    assert.ok(ui.container.querySelector("#order-preparation"), "a customer can save, because the checkout needs a saved state");
    assert.deepEqual([...ui.container.querySelectorAll(".cappatex-side-status b")].map(item => item.textContent), ["Vorderseite"]);
    assert.doesNotMatch(ui.container.querySelector("#cappatex-save").textContent, /Rückseite|noch nicht freigegeben/);
    assert.deepEqual(writes, []);
  } finally { await ui.close(); }
});

test("a link with an unconfirmed country and quantity keeps the design and its values, marks them and names what is possible", async () => {
  const { ui } = await open(answer(() => [front("CH", 1)]), { query: "&quantity=3&country=LI" });
  try {
    await step(ui, 3);
    const [quantity, country] = selects(ui);
    assert.equal(quantity.value, "3"); assert.equal(country.value, "LI");
    assert.match(labels(country).join(), /Liechtenstein · nicht bestellbar/);
    assert.equal(state(ui).getAttribute("data-order-state"), "amount");
    assert.match(state(ui).textContent, /Bestellbar: Schweiz mit 1 Stück/);
    await ui.change(country, "CH"); await ui.change(selects(ui)[0], "1");
    assert.equal(state(ui).getAttribute("data-order-state"), "orderable");
    assert.deepEqual([labels(selects(ui)[0]), labels(selects(ui)[1])], [["1"], ["Schweiz"]]);
  } finally { await ui.close(); }
});

test("a variant without options stays designable, says so and locks ordering; a back side is not sold as orderable", async () => {
  const { ui } = await open(answer(index => index === 0 ? [] : [front("CH", 1)], { back: true }));
  try {
    await step(ui, 2);
    const hint = () => ui.container.querySelector('[data-order-state="hint"]');
    assert.match(hint().textContent, /Diese Variante ist gerade nicht bestellbar/);
    await step(ui, 3);
    assert.equal(state(ui).getAttribute("data-order-state"), "locked");
    await step(ui, 2);
    const size = ui.container.querySelectorAll(".cappatex-variant-fields select")[1];
    await ui.change(size, size.querySelectorAll("option")[1].value);
    assert.ok(!hint());
    await ui.click(ui.button("Rückseite"));
    assert.match(hint().textContent, /nur die Vorderseite/);
    await step(ui, 3);
    assert.equal(state(ui).getAttribute("data-order-state"), "sides");
  } finally { await ui.close(); }
});

test("design_only keeps the design and locks ordering for customer and operator", async () => {
  for (const pilotOwner of [false, true]) {
    const { ui, writes } = await open(answer(() => []), { who: account({ cappatexGeneration: { enabled: true, pilotOwner } }) });
    try {
      await step(ui, 3);
      assert.equal(state(ui).getAttribute("data-order-state"), "locked");
      assert.deepEqual(labels(selects(ui)[1]), ["Schweiz"]);
      assert.match(ui.container.querySelector("#cappatex-save").textContent, /Bestellungen sind noch nicht freigegeben/);
      assert.equal(Boolean(ui.container.querySelector("#order-preparation")), pilotOwner);
      assert.deepEqual(writes, []);
    } finally { await ui.close(); }
  }
});

test("before a token is spent the studio says when the motif cannot be ordered yet; not in the way when it can", async () => {
  const caution = ui => ui.container.querySelector("#cappatex-token-caution")?.textContent ?? "";
  const empty = { products: [], catalogState: "empty", checkoutEnabled: false, message: "Testkatalog: leer." };
  for (const [catalog, options, expected] of [[answer(() => [front("CH", 1)]), {}, /^$/], [answer(() => []), {}, /noch nicht bestellen.*1 Design-Token/],
    [empty, {}, /kein Produkt auswählen.*1 Design-Token/], [{ code: "catalog_unavailable" }, { status: 503 }, /nicht erreichbar.*1 Design-Token/],
    [empty, { who: account({ cappatexGeneration: { enabled: true, pilotOwner: true } }) }, /API-Kosten/],
    [empty, { who: account({ cappatexGeneration: { enabled: false, pilotOwner: false } }) }, /^$/]]) {
    const { ui, writes } = await open(catalog, options);
    try { assert.match(caution(ui), expected); assert.deepEqual(writes, []); } finally { await ui.close(); }
  }
});

test("«Produkt» with an empty catalogue moves to the explanation, with a product to the product", async () => {
  for (const [catalog, target] of [[{ products: [], catalogState: "empty", checkoutEnabled: false, message: "Testkatalog: leer." }, "cappatex-catalog"], [answer(() => []), "cappatex-product"]]) {
    const { ui } = await open(catalog);
    try { await step(ui, 1); await step(ui, 2); await until(() => assert.equal(document.activeElement.id, target)); } finally { await ui.close(); }
  }
});

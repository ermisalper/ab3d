import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, afterEach, test } from "node:test";
import { registerHooks } from "node:module";
import { closeHarness, MemoryStorage, mount } from "./helpers/component-dom.mjs";

// Synthetic Storefront responses. The shapes, option names and text formats mirror the connected store as read
// (Admin API, read-only, 08.12.2026): AB3D "Grösse"/"Farbe" with "…Text.Fertigung: 5–7 Werktage. …";
// CAPPATEX Printify "Size"/"Color", "Surface" on phone cases, "One size" caps, colour-dependent hoodie prices,
// and blank products that sit in both the "cappatex" and the "cappatex-selbst-gestalten" collection.
// IDs, SKUs, handles and prices here are invented fixtures, never production data. No network is used.
const { fetchCappatexFinishedCollection, fetchShopifyCollection, SHOPIFY_COLLECTIONS } = await import("../app/shopify-catalog.ts");
const finished = await import("../app/cappatex/finished-products.ts");
const { default: FinishedCollection } = await import("../app/cappatex/finished-collection.tsx");
const { default: FinishedProductDetail } = await import("../app/cappatex/kollektion/[handle]/finished-product-detail.tsx");
after(closeHarness);

const pageAuth = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "../chatgpt-auth" && context.parentURL?.endsWith("/app/cappatex/page.tsx"))
      return { url: "offline-cappatex:page-auth", shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === "offline-cappatex:page-auth")
      return { format: "module", shortCircuit: true, source: "export const getChatGPTUser = async () => null;" };
    return next(url, context);
  },
});
after(() => pageAuth.deregister());

const oldFetch = globalThis.fetch, oldDomain = process.env.SHOPIFY_STORE_DOMAIN;
afterEach(() => {
  globalThis.fetch = oldFetch;
  if (oldDomain === undefined) delete process.env.SHOPIFY_STORE_DOMAIN; else process.env.SHOPIFY_STORE_DOMAIN = oldDomain;
});

let nextId = 1;
const variant = (options, amount, available = true) => ({ id: `gid://shopify/ProductVariant/${nextId++}`, title: options.map(([, value]) => value).join(" / "),
  sku: `FIXTURE-${nextId}`, availableForSale: available, price: { amount, currencyCode: "CHF" },
  selectedOptions: options.map(([name, value]) => ({ name, value })), image: null });
const product = (handle, title, productType, description, variants) => ({ id: `gid://shopify/Product/${nextId++}`, handle, title, vendor: "Fixture",
  productType, description, featuredImage: { url: `https://cdn.shopify.com/s/files/1/0000/0000/files/${handle}.jpg`, altText: null },
  variants: { pageInfo: { hasNextPage: false }, nodes: variants } });
const collection = (handle, nodes) => ({ data: { collection: { id: `gid://shopify/Collection/${nextId++}`, handle, title: handle, updatedAt: "2026-12-08T00:00:00Z",
  products: { pageInfo: { hasNextPage: false }, nodes } } } });

const ab3dVase = product("fixture-vase", "Fixture Vase", "Vasen", "Ruhige Form für Zweige.Fertigung: 5–7 Werktage. Material und Farbe werden nach Bestellung gewählt.",
  ["S", "M", "L"].flatMap(size => ["Rosé", "Terracotta"].map(color => variant([["Grösse", size], ["Farbe", color]], size === "S" ? "33.92" : "49.88"))));
const phoneCase = product("fixture-phone-case", "Fixture Phone Case", "Phone Case", "Durable case with a wrap design.",
  ["Glossy", "Matte"].map(surface => variant([["Size", "iPhone 16"], ["Surface", surface]], "19.69")));
const cap = product("fixture-cap", "Fixture Cap,", "Hats", "Vintage look cap.",
  ["Black", "Stone"].map(color => variant([["Color", color], ["Size", "One size"]], "39.99")));
const hoodie = product("fixture-hoodie", "Fixture Hoodie", "Hoodie", "Fleece-lined hoodie.", [
  variant([["Color", "Navy"], ["Size", "S"]], "55.77"), variant([["Color", "Navy"], ["Size", "M"]], "55.77", false),
  variant([["Color", "Red"], ["Size", "M"]], "57.37"),
]);
const blank = product("fixture-blanko-tanktop", "Fixture Blanko Tanktop", "Tank Top", "Blank for the studio.",
  ["S", "M"].map(size => variant([["Size", size], ["Color", "White"]], "31.72")));

function storefront(responses, shopDomain = "compat-fixture.myshopify.com") {
  process.env.SHOPIFY_STORE_DOMAIN = shopDomain;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input);
    assert.equal(url.origin, `https://${shopDomain}`, "No live network is allowed");
    const { variables } = JSON.parse(init.body);
    const response = responses[variables.handle];
    assert.ok(response, `Unexpected collection ${variables.handle}`);
    return Response.json(response);
  };
}

test("AB3D products in the store format keep description, lead time, sizes, colours and exact prices", async () => {
  storefront({ [SHOPIFY_COLLECTIONS.ab3d]: collection(SHOPIFY_COLLECTIONS.ab3d, [ab3dVase]) });
  const [vase] = (await fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d)).products;
  assert.equal(vase.description, "Ruhige Form für Zweige.");
  assert.equal(vase.leadTime, "5–7 Werktage");
  assert.deepEqual(vase.sizes, ["S", "M", "L"]);
  assert.deepEqual(vase.colors.map(color => color.name), ["Rosé", "Terracotta"]);
  assert.equal(vase.colors[0].value, "#d8b0b8", "Rosé uses the palette colour of rose");
  assert.equal(vase.price, 33.92);
  assert.deepEqual(new Set(vase.variants.map(entry => entry.priceAmount)), new Set(["33.92", "49.88"]));
  assert.equal(vase.variants.length, 6);
});

test("CAPPATEX options beyond size and colour stay selectable and blanks never count as finished articles", async () => {
  storefront({
    [SHOPIFY_COLLECTIONS.cappatex]: collection(SHOPIFY_COLLECTIONS.cappatex, [phoneCase, cap, hoodie, blank]),
    [SHOPIFY_COLLECTIONS.cappatexBlanks]: collection(SHOPIFY_COLLECTIONS.cappatexBlanks, [blank]),
  });
  const { products } = await fetchCappatexFinishedCollection();
  assert.deepEqual(products.map(entry => entry.handle), ["fixture-phone-case", "fixture-cap", "fixture-hoodie"]);

  const [caseProduct, capProduct, hoodieProduct] = products;
  // The size/colour model alone would show two identical "iPhone 16 / Standard" variants.
  assert.deepEqual(caseProduct.variants.map(entry => `${entry.size} / ${entry.color}`), ["iPhone 16 / Standard", "iPhone 16 / Standard"]);
  assert.deepEqual(finished.productOptions(caseProduct), [
    { name: "Size", label: "Grösse", values: ["iPhone 16"] }, { name: "Surface", label: "Oberfläche", values: ["Glossy", "Matte"] },
  ]);
  const matte = finished.variantForSelection(caseProduct, { Size: "iPhone 16", Surface: "Matte" });
  assert.equal(matte, caseProduct.variants[1]);
  assert.equal(finished.variantForSelection(caseProduct, { Size: "iPhone 16" }), null, "An incomplete selection never picks a variant");

  assert.deepEqual(finished.productOptions(capProduct).map(option => [option.label, option.values]), [["Farbe", ["Black", "Stone"]], ["Grösse", ["One size"]]]);
  assert.equal(finished.hasPriceRange(capProduct), false);

  assert.equal(finished.hasPriceRange(hoodieProduct), true);
  assert.deepEqual(finished.defaultOptionSelection(hoodieProduct), { Color: "Navy", Size: "S" });
  // Red only exists in M: switching colour moves to the existing Red/M variant instead of showing a missing one.
  assert.deepEqual(finished.selectOption(hoodieProduct, { Color: "Navy", Size: "S" }, "Color", "Red"), { Color: "Red", Size: "M" });
  assert.equal(finished.optionValueExists(hoodieProduct, { Color: "Red", Size: "M" }, "Size", "S"), false);
  assert.equal(finished.optionLabel("Paper"), "Papier");
  assert.equal(finished.optionLabel("Material"), "Material");
});

test("the public catalog filters blank product IDs and rejects an unconfirmed blank collection", async () => {
  const { GET } = await import("../app/api/shopify/catalog/route.ts");
  const getCatalog = collectionName => GET(new Request(`https://offline.example.test/api/shopify/catalog?collection=${collectionName}`));
  const responses = {
    [SHOPIFY_COLLECTIONS.ab3d]: collection(SHOPIFY_COLLECTIONS.ab3d, [ab3dVase]),
    [SHOPIFY_COLLECTIONS.cappatex]: collection(SHOPIFY_COLLECTIONS.cappatex, [phoneCase, blank]),
    [SHOPIFY_COLLECTIONS.cappatexBlanks]: collection(SHOPIFY_COLLECTIONS.cappatexBlanks, [{ ...blank, handle: "fixture-blank-renamed" }]),
  };
  storefront(responses);
  const ready = await getCatalog("all");
  assert.equal(ready.status, 200);
  const { collections } = await ready.json();
  assert.deepEqual(collections.ab3d.products.map(entry => entry.handle), [ab3dVase.handle]);
  assert.deepEqual(collections.cappatex.products.map(entry => entry.handle), [phoneCase.handle]);

  for (const invalid of [
    { data: { collection: null } },
    collection(SHOPIFY_COLLECTIONS.cappatex, []),
    collection(SHOPIFY_COLLECTIONS.cappatexBlanks, [{ ...blank, variants: { ...blank.variants, pageInfo: undefined } }]),
  ]) {
    responses[SHOPIFY_COLLECTIONS.cappatexBlanks] = invalid;
    const unavailable = await getCatalog("cappatex");
    assert.equal(unavailable.status, 502);
    assert.equal(unavailable.headers.get("Cache-Control"), "no-store");
    assert.deepEqual((await unavailable.json()).collections, {});
  }
  assert.equal((await getCatalog("ab3d")).status, 200);
});

test("the connected shop keeps confirmed finished articles visible while the blank collection is unpublished", async () => {
  const finishedOnShop = { ...phoneCase, id: "gid://shopify/Product/15245710688630" };
  const responses = {
    [SHOPIFY_COLLECTIONS.cappatex]: collection(SHOPIFY_COLLECTIONS.cappatex, [finishedOnShop, blank]),
    [SHOPIFY_COLLECTIONS.cappatexBlanks]: { data: { collection: null } },
  };
  storefront(responses, "1hagfh-b0.myshopify.com");
  assert.deepEqual((await fetchCappatexFinishedCollection()).products.map(entry => entry.handle), [phoneCase.handle]);

  responses[SHOPIFY_COLLECTIONS.cappatexBlanks] = collection(SHOPIFY_COLLECTIONS.cappatexBlanks, [finishedOnShop]);
  assert.deepEqual((await fetchCappatexFinishedCollection()).products, []);
});

test("finished CAPPATEX articles open in the CAPPATEX frontend, never in the Shopify online store", async () => {
  storefront({ [SHOPIFY_COLLECTIONS.cappatex]: collection(SHOPIFY_COLLECTIONS.cappatex, [phoneCase, hoodie]) });
  const { products } = await fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex);
  const ui = await mount(FinishedCollection, { products });
  const hrefs = [...ui.container.querySelectorAll("a")].map(link => link.getAttribute("href"));
  assert.deepEqual([...new Set(hrefs)], ["/cappatex/kollektion/fixture-phone-case", "/cappatex/kollektion/fixture-hoodie"]);
  assert.doesNotMatch(ui.container.innerHTML, /myshopify\.com|bei Shopify ansehen/);
  assert.match(ui.text(), /CHF\s*19\.69/);
  assert.match(ui.text(), /ab CHF\s*55\.77/, "Different variant prices are shown as a starting price");
  await ui.close();
});

test("CAPPATEX passes a failed collection read through as unavailable and preserves a successful empty collection", async t => {
  const { default: CappatexPage } = await import("../app/cappatex/page.tsx");
  t.after(() => { delete process.env.CAPPATEX_FULL_RANGE_ENABLED; });
  // Start range (default): the finished articles are hidden, so the shop is not even asked for them.
  delete process.env.CAPPATEX_FULL_RANGE_ENABLED;
  globalThis.fetch = async () => { throw new Error("the start page must not read the hidden collection"); };
  const start = (await CappatexPage()).props.children[1].props;
  assert.deepEqual([start.startRange, start.finishedProducts], [true, null]);
  process.env.CAPPATEX_FULL_RANGE_ENABLED = "true";
  for (const unavailable of [true, false]) {
    storefront({
      [SHOPIFY_COLLECTIONS.cappatex]: unavailable ? { data: { collection: null } } : collection(SHOPIFY_COLLECTIONS.cappatex, []),
      [SHOPIFY_COLLECTIONS.cappatexBlanks]: collection(SHOPIFY_COLLECTIONS.cappatexBlanks, []),
    });
    const page = await CappatexPage();
    const products = page.props.children[1].props.finishedProducts;
    assert.deepEqual(products, unavailable ? null : []);
    const ui = await mount(FinishedCollection, { products });
    try {
      assert.match(ui.text(), unavailable ? /gerade nicht erreichbar/ : /Zurzeit werden hier keine fertigen Artikel angezeigt/);
    } finally { await ui.close(); }
  }
});

test("a storefront that does not answer holds a page once for five seconds, not once per server render", async t => {
  const { fetchCollectionForPage } = await import("../app/shopify-catalog.ts");
  const limits = [], timeout = AbortSignal.timeout;
  let now = Date.now(), requests = 0;
  t.mock.method(Date, "now", () => now);
  t.mock.method(AbortSignal, "timeout", limit => { limits.push(limit); return timeout.call(AbortSignal, 60_000); });
  const hang = () => { globalThis.fetch = async () => { requests++; throw new DOMException("The operation timed out.", "TimeoutError"); }; };
  process.env.SHOPIFY_STORE_DOMAIN = "hanging-fixture.myshopify.com";
  for (const [brand, perRead] of [["ab3d", 1], ["cappatex", 2]]) {
    requests = 0; limits.length = 0; hang();
    // The server runs one page view two or three times; only the first run may wait.
    for (let run = 0; run < 3; run++) await assert.rejects(fetchCollectionForPage(brand));
    assert.equal(requests, perRead, `${brand}: later runs of the same view do not wait again`);
    assert.deepEqual(limits, Array(perRead).fill(5_000));
    now += 5_001;
    await assert.rejects(fetchCollectionForPage(brand));
    assert.equal(requests, perRead * 2, `${brand}: read again after a few seconds`);
    now += 5_001;
  }
});

test("page reads repeat other failures at once, share a good answer briefly and leave checkout reads alone", async t => {
  const { fetchCollectionForPage } = await import("../app/shopify-catalog.ts");
  let now = Date.now(), requests = 0;
  t.mock.method(Date, "now", () => now);
  const answer = response => { process.env.SHOPIFY_STORE_DOMAIN = "memo-fixture.myshopify.com"; globalThis.fetch = async () => { requests++; return response(); }; };
  answer(() => Response.json({}, { status: 503 }));
  await assert.rejects(fetchCollectionForPage("ab3d"), /shopify_http_503/);
  answer(() => Response.json(collection(SHOPIFY_COLLECTIONS.ab3d, [ab3dVase])));
  assert.equal((await fetchCollectionForPage("ab3d")).products.length, 1, "A quick failure is not remembered");
  await fetchCollectionForPage("ab3d");
  assert.equal(requests, 2, "The second run of a page view uses the same answer");
  await fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d);
  assert.equal(requests, 3, "Checkout and API reads always ask Shopify");
  now += 5_001;
  answer(() => Response.json(collection(SHOPIFY_COLLECTIONS.ab3d, [])));
  assert.deepEqual((await fetchCollectionForPage("ab3d")).products, [], "A changed collection shows after a few seconds");
  assert.match(await readFile(new URL("../app/api/shopify/checkout/route.ts", import.meta.url), "utf8"), /fetchShopifyCollection\(SHOPIFY_COLLECTIONS\.ab3d\)/);
});

test("the product page lets customers pick every Shopify option and offers no Shopify link or checkout", async () => {
  storefront({ [SHOPIFY_COLLECTIONS.cappatex]: collection(SHOPIFY_COLLECTIONS.cappatex, [phoneCase, hoodie]) });
  const { products: [caseProduct, hoodieProduct] } = await fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex);
  const ui = await mount(FinishedProductDetail, { product: caseProduct });
  assert.match(ui.text(), /Oberfläche/);
  assert.match(ui.text(), /Grösse iPhone 16/, "A single value is shown as a fact, not as a choice");
  assert.equal(ui.button("iPhone 16"), undefined);
  assert.equal(ui.button("Glänzend").getAttribute("aria-pressed"), "true");
  await ui.click(ui.button("Matt"));
  assert.equal(ui.button("Matt").getAttribute("aria-pressed"), "true");
  assert.match(ui.text(), /Noch nicht bestellbar/);
  const hrefs = [...ui.container.querySelectorAll("a")].map(link => link.getAttribute("href"));
  assert.deepEqual(hrefs, ["/cappatex/kontakt", "/cappatex#studio"]);
  assert.doesNotMatch(ui.container.innerHTML, /myshopify\.com|checkout/i);
  await ui.close();

  const hoodieUi = await mount(FinishedProductDetail, { product: hoodieProduct });
  assert.match(hoodieUi.text(), /CHF\s*55\.77/);
  assert.match(hoodieUi.button(/^Red/).textContent, /andere Kombination/, "Values that only exist with another size are marked");
  await hoodieUi.click(hoodieUi.button(/^Red/));
  assert.match(hoodieUi.text(), /CHF\s*57\.37/, "The price follows the selected variant");
  assert.equal(hoodieUi.button(/^M/).getAttribute("aria-pressed"), "true");
  await hoodieUi.click(hoodieUi.button(/^Navy/));
  await hoodieUi.click(hoodieUi.button(/^M/));
  assert.match(hoodieUi.text(), /Zurzeit nicht verfügbar/, "Unavailable variants are labelled as such");
  await hoodieUi.close();
});

test("AB3D opens a product directly from ?produkt=<handle> on our own shop page", async () => {
  const { default: ShopExperience } = await import("../app/shop-experience.tsx");
  window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};
  globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.localStorage = new MemoryStorage();
  storefront({ [SHOPIFY_COLLECTIONS.ab3d]: collection(SHOPIFY_COLLECTIONS.ab3d, [ab3dVase]) });
  const { products } = await fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d);
  globalThis.fetch = oldFetch;
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(pageSource, /\?\.produkt;/);
  assert.match(pageSource, /\/\^\[a-z0-9\]\[a-z0-9-\]\{0,254\}\$\/\.test\(requested\)/, "Only a plain Shopify handle is accepted");
  for (const [handle, open] of [["fixture-vase", true], ["unknown-handle", false], [null, false]]) {
    const ui = await mount(ShopExperience, { user: null, products, initialProductHandle: handle });
    try {
      const dialog = ui.container.querySelector("[role=dialog][aria-labelledby=quick-product-title]");
      assert.equal(Boolean(dialog), open, `dialog for ${handle}`);
      if (open) assert.match(dialog.textContent, /Fixture Vase/);
    } finally { await ui.close(); }
  }
  delete window.localStorage;
});

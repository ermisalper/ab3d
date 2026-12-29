// AB3D start page: an unreachable collection is not reported as an empty one, a product link that
// cannot be opened says so, and shop article and custom object are explained as separate paths.
// Only the interface; synthetic products, no Shopify call, no inquiry, payment or order.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { closeHarness, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

after(closeHarness);
let ShopExperience;
before(async () => {
  window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};
  globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.localStorage = new MemoryStorage();
  ({ default: ShopExperience } = await import("../app/shop-experience.tsx"));
});
after(() => { delete window.localStorage; });

const variant = { id: "gid://shopify/ProductVariant/1", sku: "SYN-1", color: "Synthetisch", size: "M", price: 10, available: true };
const synthetic = { id: "syn", shopifyId: "syn", handle: "synthetische-vase", name: "Syntheseartikel", category: "Test", vendor: "AB3D", price: 10,
  currency: "CHF", image: null, imageAlt: "", description: "", leadTime: "", colors: [{ name: "Synthetisch", value: "#999" }], sizes: ["M"], variants: [variant] };
const status = ui => [...ui.container.querySelectorAll('[role="status"]')].map(node => node.textContent.replace(/\s+/g, " ").trim());

test("an unreachable collection is explained as an outage, an empty one as not yet published", async () => {
  const outage = await mount(ShopExperience, { user: null, products: null });
  try {
    assert.ok(status(outage).some(text => /Kollektion gerade nicht erreichbar/.test(text)));
    assert.ok(!status(outage).some(text => /synchronisiert|keine veröffentlichten Produkte/.test(text)), "No claim about what Shopify publishes");
    assert.ok([...outage.container.querySelectorAll(".catalog-empty a")].some(link => link.getAttribute("href") === "/studio"));
    assert.equal(outage.container.querySelectorAll(".product-card").length, 0);
  } finally { await outage.close(); }

  const empty = await mount(ShopExperience, { user: null, products: [] });
  try {
    assert.ok(status(empty).some(text => /Kollektion wird synchronisiert/.test(text)));
    assert.ok(!status(empty).some(text => /nicht erreichbar/.test(text)));
  } finally { await empty.close(); }
});

test("a product link opens the product, or says why it cannot", async () => {
  const found = await mount(ShopExperience, { user: null, products: [synthetic], initialProductHandle: synthetic.handle });
  try {
    await until(() => assert.match(found.text(), /Syntheseartikel/));
    assert.equal(found.container.querySelector(".ab-link-notice"), null);
  } finally { await found.close(); }

  const missing = await mount(ShopExperience, { user: null, products: [synthetic], initialProductHandle: "gibt-es-nicht" });
  try {
    assert.match(missing.container.querySelector(".ab-link-notice").textContent, /nicht in der Kollektion verfügbar/);
    // The button leaves with the notice: focus moves to the page heading instead of being lost (component harness: focus is recorded).
    const heading = missing.container.querySelector(".ab-hero h1"), focused = [];
    heading.focus = options => focused.push(options);
    assert.equal(heading.getAttribute("tabindex"), "-1", "The heading takes focus only from the page, not with Tab");
    await missing.click(missing.button("Hinweis schliessen"));
    assert.equal(missing.container.querySelector(".ab-link-notice"), null);
    assert.deepEqual(focused, [{ preventScroll: true }]);
  } finally { await missing.close(); }

  const outage = await mount(ShopExperience, { user: null, products: null, initialProductHandle: synthetic.handle });
  try {
    assert.match(outage.container.querySelector(".ab-link-notice").textContent, /lässt sich gerade nicht öffnen, weil die Kollektion nicht erreichbar ist/);
  } finally { await outage.close(); }

  const plain = await mount(ShopExperience, { user: null, products: [synthetic] });
  try { assert.equal(plain.container.querySelector(".ab-link-notice"), null, "No notice without a product link"); } finally { await plain.close(); }
});

test("shop article and custom object are two separate paths without new promises", async () => {
  const ui = await mount(ShopExperience, { user: null, products: [synthetic] });
  try {
    const [shop, custom] = [...ui.container.querySelectorAll(".ab-path-compare article")].map(card => card.textContent.replace(/\s+/g, " "));
    assert.match(shop, /^Shopartikel/);
    assert.match(shop, /Shopify-Checkout/);
    assert.match(custom, /^Eigenes Objekt/);
    assert.match(custom, /Unverbindliche Anfrage per WhatsApp oder E-Mail/);
    assert.match(custom, /löst keine Zahlung und keine Fertigung aus/);
    assert.match(custom, /Angebot, Zahlung und Fertigung sind eigene Schritte/);
    for (const text of [shop, custom]) assert.doesNotMatch(text, /garantiert|Lieferzeit|innert|\bTage?\b|kostenlos/i, "No delivery, time or price promise");
  } finally { await ui.close(); }
  // The page loader hands over `null` when Shopify could not be read, never an empty list.
  assert.match(await readFile(new URL("../app/page.tsx", import.meta.url), "utf8"), /products=\{catalog \? catalog\.products : null\}/);
});

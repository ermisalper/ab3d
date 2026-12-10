// B-09 · Versandrichtwert aus einer Quelle (Codex-Antwort 08.12.): Anzeige, Werbezeilen und Rechtstexte lesen dieselbe
// Regel wie die Checkout-Route (`app/shop-shipping-estimate.ts`). Die Werte bleiben unbestätigt, bis B-09 abgenommen ist.
// Nur Oberfläche, synthetische Produkte, kein Shopify-Aufruf.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { closeHarness, MemoryStorage, mount, until } from "./helpers/component-dom.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const { AB3D_SHIPPING_ESTIMATE, estimateAb3dShippingCents } = await import("../app/shop-shipping-estimate.ts");
after(closeHarness);

test("B-09 every AB3D shipping amount in the interface comes from the shared estimate", async () => {
  const files = ["app/shop-experience.tsx", "app/shop-cart-drawer.tsx", "app/site-header.tsx", "app/shop-sections.tsx",
    "app/recht/agb/page.tsx", "app/recht/versand-rueckgabe/page.tsx"];
  const sources = Object.fromEntries(await Promise.all(files.map(async (file) => [file, await read(file)])));
  assert.match(sources["app/shop-experience.tsx"], /estimateAb3dShippingCents\(Math\.round\(subtotal \* 100\)\)/);
  for (const [file, source] of Object.entries(sources)) {
    assert.doesNotMatch(source, /CHF 80|CHF 9\b|>= 80|\b80 - |\? 0 : 9\b|\/ 80\b/, `${file} has no own shipping numbers`);
  }
  for (const file of files.slice(2)) assert.match(sources[file], /AB3D_SHIPPING_ESTIMATE\./, `${file} reads the shared estimate`);
  assert.equal(AB3D_SHIPPING_ESTIMATE.status, "unconfirmed", "stays marked as unconfirmed until B-09");
});

test("B-09 cart shows the shared guide value and labels it as not yet confirmed", async () => {
  const { default: ShopExperience } = await import("../app/shop-experience.tsx");
  window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};
  globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.localStorage = new MemoryStorage();
  const variant = { id: "gid://shopify/ProductVariant/1", sku: "SYN-1", color: "Synthetisch", size: "M", price: 10, available: true };
  const products = [{ id: "syn", shopifyId: "syn", handle: "syn", name: "Syntheseartikel", category: "Test", vendor: "AB3D", price: 10, currency: "CHF",
    image: null, imageAlt: "", description: "", leadTime: "", colors: [{ name: "Synthetisch", value: "#999" }], sizes: ["M"], variants: [variant] }];
  const ui = await mount(ShopExperience, { user: null, products });
  try {
    await ui.click(ui.button(/^In den Warenkorb/));
    await until(() => assert.ok(ui.button("Sicher zum Checkout")));
    const expectedShipping = estimateAb3dShippingCents(1000) / 100;
    const freeFrom = AB3D_SHIPPING_ESTIMATE.freeFromSubtotalCents / 100;
    assert.match(ui.text(), /Versand \(Richtwert, noch nicht bestätigt\)/);
    assert.match(ui.text(), new RegExp(`CHF\\s?${expectedShipping.toFixed(2).replace(".", "\\.")}`));
    assert.match(ui.text(), new RegExp(`Noch CHF\\s?${(freeFrom - 10).toFixed(2).replace(".", "\\.")} bis kostenloser Versand`));
  } finally { await ui.close(); delete window.localStorage; }
});

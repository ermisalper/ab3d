// What customers read at CAPPATEX: no maker or model of the blank garment, no name of the shop system behind the checkout.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import "./helpers/component-dom.mjs";

const { customerColor, customerProductName, customerProductType } = await import("../app/cappatex/display-names.ts");
const { CAPPATEX_DESIGN_PROFILES } = await import("../app/cappatex-design-profiles.ts");
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("display names drop the maker and model, keep everything else and leave the registered data alone", () => {
  assert.equal(customerProductName("Gildan 64000 · Unisex T-Shirt"), "Unisex T-Shirt");
  assert.equal(customerProductName("Bella+Canvas 3480 · Unisex Tanktop"), "Unisex Tanktop");
  assert.equal(customerProductName("Poster · Hochformat EU"), "Poster · Hochformat EU");
  assert.equal(customerProductName("Gildan"), "Gildan", "a name without a second part is never emptied");
  assert.equal(customerProductName(""), "");
  for (const profile of CAPPATEX_DESIGN_PROFILES) {
    const shown = customerProductName(profile.name);
    assert.ok(shown.trim()); assert.doesNotMatch(shown, /Gildan|B&C|Bella|\b\d{4,5}\b/, profile.id);
  }
  assert.deepEqual(["White", "Black", "Navy", "constructor"].map(customerColor), ["Weiss", "Schwarz", "Navy", "constructor"]);
  assert.deepEqual(["Phone Case", "Hats", "Hoodie", "toString"].map(customerProductType), ["Handyhülle", "Cap", "Hoodie", "toString"]);
});

test("customer pages name neither the shop system nor the maker in visible text", async () => {
  for (const path of ["app/cappatex/cappatex-designer.tsx", "app/cappatex/cappatex-preparation-panel.tsx", "app/cappatex-preparation-preview.tsx", "app/cappatex/cappatex-studio.tsx",
    "app/cappatex/finished-collection.tsx", "app/cappatex/order-options.ts", "app/cappatex/gestaltungen/preparations.tsx", "app/cappatex/kollektion/[handle]/finished-product-detail.tsx",
    "app/cappatex/vorbereitung/[id]/page.tsx", "app/cappatex/vorbereitung/[id]/review.tsx"]) {
    const source = (await read(path)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/^import .*$/gm, "");
    // Code may use Shopify identifiers (shopifyVariantId, ShopifyCatalogProduct); a text may not contain the bare names.
    assert.doesNotMatch(source, /\bShopify\b|\bPrintify\b|\bGildan\b/, path);
  }
});

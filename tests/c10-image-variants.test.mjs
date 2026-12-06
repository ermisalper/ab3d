// C-10 · Bildvarianten: nur Darstellung. Shopify-CDN-Bilder erhalten verkleinerte Fassungen derselben Datei,
// alle anderen Quellen bleiben unverändert (kein srcset, Originalbild wie bisher).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { closeHarness, mount } from "./helpers/component-dom.mjs";

const { shopifyImageSrcSet, SHOPIFY_IMAGE_WIDTHS, PRODUCT_IMAGE_SIZES } = await import("../app/shop-image.ts");
const { ProductPhoto } = await import("../app/shop-product-ui.tsx");
after(closeHarness);
// linkedom keeps React's attribute spelling ("srcSet"); browsers lower-case it. Read both spellings.
const attr = (node, name) => node.getAttribute(name) ?? node.getAttribute(name.toLowerCase());

const SHOPIFY = "https://cdn.shopify.com/s/files/1/0000/0001/files/synthetic-vase.jpg?v=1700000000";
const product = image => ({ id: "synthetic", shopifyId: "synthetic", handle: "synthetic", name: "Synthetisch", category: "Vasen", vendor: "AB3D",
  price: 10, currency: "CHF", image, imageAlt: "Synthetisches Produktbild", description: "", leadTime: "",
  colors: [{ name: "Weiss", value: "#fff" }], sizes: ["S"], variants: [] });

test("C-10 Shopify CDN images get width variants of the same file, keeping the original query", () => {
  const set = shopifyImageSrcSet(SHOPIFY);
  const entries = set.split(", ").map(entry => entry.split(" "));
  assert.deepEqual(entries.map(([, width]) => width), SHOPIFY_IMAGE_WIDTHS.map(width => `${width}w`));
  for (const [href, width] of entries) {
    const url = new URL(href);
    assert.equal(url.origin + url.pathname, "https://cdn.shopify.com/s/files/1/0000/0001/files/synthetic-vase.jpg");
    assert.equal(url.searchParams.get("v"), "1700000000");
    assert.equal(`${url.searchParams.get("width")}w`, width);
  }
  // An existing width is replaced, not duplicated.
  assert.equal(new URL(shopifyImageSrcSet(`${SHOPIFY}&width=2048`).split(" ")[0]).searchParams.getAll("width").length, 1);
});

test("C-10 every other source stays untouched", () => {
  for (const src of [null, undefined, "", "/creations/vase.webp", "http://cdn.shopify.com/a.jpg", "https://cdn.shopify.com.example.test/a.jpg",
    "https://example.test/cdn.shopify.com/a.jpg", "https://user:pass@cdn.shopify.com/a.jpg", "not a url", "javascript:alert(1)"])
    assert.equal(shopifyImageSrcSet(src), undefined, String(src));
});

test("C-10 product photos pass srcset and the context size only for Shopify images", async () => {
  for (const [context, sizes] of [[undefined, PRODUCT_IMAGE_SIZES.grid], ["detail", PRODUCT_IMAGE_SIZES.detail], ["thumb", PRODUCT_IMAGE_SIZES.thumb]]) {
    const ui = await mount(ProductPhoto, { product: product(SHOPIFY), ...(context ? { context } : {}) });
    try {
      const img = ui.container.querySelector("img.product-photo");
      assert.equal(img.getAttribute("src"), SHOPIFY, "the original stays the fallback");
      assert.equal(attr(img, "srcSet"), shopifyImageSrcSet(SHOPIFY));
      assert.equal(img.getAttribute("sizes"), sizes);
      assert.equal(img.getAttribute("width"), "800");
      assert.equal(img.getAttribute("loading"), "lazy");
    } finally { await ui.close(); }
  }
  const local = await mount(ProductPhoto, { product: product("/creations/vase.webp") });
  try {
    const img = local.container.querySelector("img.product-photo");
    assert.equal(img.getAttribute("src"), "/creations/vase.webp");
    assert.equal(attr(img, "srcSet"), null);
    assert.equal(attr(img, "sizes"), null);
  } finally { await local.close(); }
});

test("C-10 the cart and quick view request their own sizes; calibrated CAPPATEX mockups are not resized", () => {
  assert.match(readFileSync(new URL("../app/shop-cart-drawer.tsx", import.meta.url), "utf8"), /<ProductPhoto product=\{product\} color=\{choice\.color\} context="thumb" \/>/);
  assert.match(readFileSync(new URL("../app/shop-product-ui.tsx", import.meta.url), "utf8"), /<ProductPhoto product=\{product\} color=\{selection\.color\} context="detail" \/>/);
  assert.match(readFileSync(new URL("../app/cappatex/finished-collection.tsx", import.meta.url), "utf8"), /srcSet=\{shopifyImageSrcSet\(product\.image\)\}/);
  assert.doesNotMatch(readFileSync(new URL("../app/shop-image.ts", import.meta.url), "utf8"), /mockups/);
});

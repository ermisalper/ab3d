import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(candidate)) return nextResolve(candidate.href, context);
  }
  return nextResolve(specifier, context);
} });

const { AB3D_CART_STORAGE_KEY, MAX_CART_QUANTITY, restoreCart, serializeCart } = await import("../app/shop-cart-storage.ts");

const variant = (id, color, size, available = true) => ({ id, title: `${color} / ${size}`, sku: id, available, price: 10, priceAmount: "10.00", currency: "CHF", size, color });
const product = (id, variants) => ({ id, shopifyId: id, handle: id, name: id, category: "Vasen", vendor: "AB3D", price: 10, currency: "CHF", image: null, imageAlt: "", description: "", leadTime: "", colors: [{ name: "Weiss", value: "#fff" }, { name: "Schwarz", value: "#000" }], sizes: ["S", "M"], variants });
const vase = product("vase", [variant("v1", "Weiss", "S"), variant("v2", "Weiss", "M"), variant("v3", "Schwarz", "M", false)]);
const bowl = product("bowl", [variant("b1", "Weiss", "M")]);

test("cart storage uses a brand-specific key and round-trips ids, quantities and choices", () => {
  assert.equal(AB3D_CART_STORAGE_KEY, "ab3d:cart:v1");
  const raw = serializeCart({ cart: { vase: 2 }, selections: { vase: { color: "Weiss", size: "S" } } });
  assert.deepEqual(restoreCart(raw, [vase, bowl]), { cart: { vase: 2 }, selections: { vase: { color: "Weiss", size: "S" } } });
  assert.doesNotMatch(raw, /price|email|token/i);
});

test("restored cart drops unknown products, invalid quantities and unavailable variants", () => {
  const raw = JSON.stringify({ version: 1, cart: { vase: 500, bowl: 0, gone: 3, hack: "1" }, selections: { vase: { color: "Schwarz", size: "M" } } });
  const restored = restoreCart(raw, [vase, bowl]);
  assert.deepEqual(restored.cart, { vase: MAX_CART_QUANTITY });
  assert.deepEqual(restored.selections.vase, { color: "Weiss", size: "M" });
});

test("corrupt or foreign storage yields an empty cart", () => {
  for (const raw of [null, "", "{", "[]", "null", JSON.stringify({ version: 2, cart: { vase: 1 } }), JSON.stringify({ version: 1 })]) {
    assert.deepEqual(restoreCart(raw, [vase]), { cart: {}, selections: {} });
  }
});

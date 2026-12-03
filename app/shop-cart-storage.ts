import type { Product } from "./products";
import { defaultProductSelection, type ProductSelection } from "./shop-types";

/**
 * Warenkorb der AB3D-Kollektion im Browser behalten (pro Marke eigener Schlüssel).
 * Gespeichert werden nur Produkt-IDs, Mengen und Farb-/Grössenwahl – keine
 * Preise, keine Konto- oder Zahlungsdaten. Preise kommen immer frisch aus Shopify.
 */
export const AB3D_CART_STORAGE_KEY = "ab3d:cart:v1";
export const MAX_CART_QUANTITY = 20;

export type StoredCart = {
  cart: Record<string, number>;
  selections: Record<string, ProductSelection>;
};

export function serializeCart(state: StoredCart): string {
  return JSON.stringify({ version: 1, cart: state.cart, selections: state.selections });
}

/** Liest einen gespeicherten Warenkorb und verwirft alles, was nicht mehr zum aktuellen Katalog passt. */
export function restoreCart(raw: string | null, products: Product[]): StoredCart {
  const empty: StoredCart = { cart: {}, selections: {} };
  if (!raw) return empty;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return empty; }
  if (!parsed || typeof parsed !== "object" || (parsed as { version?: unknown }).version !== 1) return empty;
  const storedCart = (parsed as { cart?: unknown }).cart;
  const storedSelections = (parsed as { selections?: unknown }).selections;
  if (!storedCart || typeof storedCart !== "object") return empty;

  const result: StoredCart = { cart: {}, selections: {} };
  for (const product of products) {
    const quantity = (storedCart as Record<string, unknown>)[product.id];
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) continue;
    result.cart[product.id] = Math.min(quantity, MAX_CART_QUANTITY);
    const selection = storedSelections && typeof storedSelections === "object"
      ? (storedSelections as Record<string, unknown>)[product.id] as Partial<ProductSelection> | undefined
      : undefined;
    const fallback = defaultProductSelection(product);
    const available = (color: unknown, size: unknown) => product.variants.some((variant) => variant.available && variant.color === color && variant.size === size);
    result.selections[product.id] = selection && available(selection.color, selection.size)
      ? { color: String(selection.color), size: String(selection.size) }
      : fallback;
  }
  return result;
}

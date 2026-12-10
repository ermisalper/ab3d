import type { CappatexCheckoutCart } from "./cappatex-checkout-cart";

export type StorefrontLine = { variantId: string; quantity: number; unitPriceCents: number };
export type StorefrontCart = CappatexCheckoutCart & { attributes?: Array<{ key: string; value: string }> };
export const CONFIRMED_CART_FIELDS = `id checkoutUrl totalQuantity attributes { key value }
  lines(first: 21) { pageInfo { hasNextPage } nodes {
    quantity merchandise { ... on ProductVariant { id } }
    cost { amountPerQuantity { amount currencyCode } subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } }
  } }`;

function cents(amount: unknown) {
  if (typeof amount !== "string" || !/^\d+(?:\.\d{1,2}0*)?$/.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  const value = Number(whole) * 100 + Number(fraction.slice(0, 2).padEnd(2, "0"));
  return Number.isSafeInteger(value) ? value : null;
}

/** Confirm the returned item set and immutable checkout references, not just a URL. */
export function confirmedStorefrontCart(cart: StorefrontCart, expected: StorefrontLine[], sessionId: string, legalVersion: string) {
  const lines = cart.lines?.nodes;
  if (cart.lines?.pageInfo?.hasNextPage !== false || !Array.isArray(lines) || lines.length !== expected.length
    || cart.totalQuantity !== expected.reduce((sum, line) => sum + line.quantity, 0) || !Array.isArray(cart.attributes)) return false;
  for (const [key, value] of [["AB3D_STOREFRONT", "true"], ["AB3D_CHECKOUT_SESSION", sessionId], ["LEGAL_TERMS_VERSION", legalVersion]]) {
    const matches = cart.attributes.filter(attribute => attribute?.key === key);
    if (matches.length !== 1 || matches[0].value !== value) return false;
  }
  const remaining = new Map(expected.map(line => [line.variantId, line]));
  for (const line of lines) {
    const item = remaining.get(line?.merchandise?.id || "");
    if (!item || line.quantity !== item.quantity || !Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0) return false;
    const cost = line.cost, total = item.unitPriceCents * item.quantity;
    if (!Number.isSafeInteger(total) || cents(cost?.amountPerQuantity?.amount) !== item.unitPriceCents
      || cents(cost?.subtotalAmount?.amount) !== total || cents(cost?.totalAmount?.amount) !== total
      || [cost?.amountPerQuantity, cost?.subtotalAmount, cost?.totalAmount].some(money => money?.currencyCode !== "CHF")) return false;
    remaining.delete(item.variantId);
  }
  return remaining.size === 0;
}

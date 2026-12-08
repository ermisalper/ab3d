import { env } from "cloudflare:workers";
import type { ShopifyOrderPayload } from "./commerce";

type Session = { id: string; account_email: string | null; channel: string; status: string;
  shopify_order_id: string | null; items_json: string; currency: string; legal_version: string };
const invalid = () => { throw new Error("paid_session_unconfirmed"); };
const integer = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0;
const id = (value: unknown) => typeof value === "number" && integer(value) ? String(value)
  : typeof value === "string" && /^[1-9]\d*$/.test(value) ? value : null;
function money(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, decimals = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

/** Validate only marked AB3D storefront receipts. Native unmarked orders and
 * CAPPATEX keep their separate receipt paths. Guest sessions remain guests. */
export async function paidAb3dSession(order: ShopifyOrderPayload, email: string): Promise<Session | null> {
  const attributes = order.note_attributes;
  if (attributes !== undefined && !Array.isArray(attributes)) return invalid();
  const references = attributes?.filter(a => a?.name === "AB3D_CHECKOUT_SESSION") || [];
  const markers = attributes?.filter(a => a?.name === "AB3D_STOREFRONT") || [];
  if (!references.length && !markers.length) return null;
  if (references.length !== 1 || typeof references[0].value !== "string" || !/^CHK-[A-Z0-9]{16}$/.test(references[0].value)
    || markers.length > 1 || (markers.length && markers[0].value !== "true")) return invalid();
  const terms = attributes?.filter(a => a?.name === "LEGAL_TERMS_VERSION") || [];
  const session = await env.DB.prepare("SELECT id,account_email,channel,status,shopify_order_id,items_json,currency,legal_version FROM checkout_sessions WHERE id=?")
    .bind(references[0].value).first<Session>();
  const orderId = id(order.id);
  if (!session || !orderId || session.channel !== "ab3d" || !email || (session.account_email !== null && session.account_email.toLowerCase() !== email)
    || (order.contact_email && order.contact_email.trim().toLowerCase() !== email)
    || !((session.status === "checkout_created" && session.shopify_order_id === null) || (session.status === "paid" && session.shopify_order_id === orderId))
    || order.currency !== session.currency || terms.length !== 1 || terms[0].value !== session.legal_version) return invalid();
  let items;
  try { items = JSON.parse(session.items_json); } catch { return invalid(); }
  if (!Array.isArray(items) || !items.length || items.length > 20 || order.line_items?.length !== items.length) return invalid();
  const expected = new Map<string, { quantity: number; price: number; sku: string }>();
  let subtotal = 0;
  for (const item of items) {
    if (!item || typeof item.variantId !== "string" || !/^gid:\/\/shopify\/ProductVariant\/[1-9]\d*$/.test(item.variantId)
      || !integer(item.quantity) || item.quantity > 20 || !Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0
      || typeof item.sku !== "string" || expected.has(item.variantId)) return invalid();
    expected.set(item.variantId, { quantity: item.quantity, price: item.unitPriceCents, sku: item.sku });
    subtotal += item.quantity * item.unitPriceCents;
  }
  const total = money(order.total_price), shipping = money(order.total_shipping_price_set?.shop_money?.amount);
  if (!Number.isSafeInteger(subtotal) || money(order.subtotal_price) !== subtotal || total === null || shipping === null
    || !Number.isSafeInteger(subtotal + shipping) || total < subtotal + shipping
    || order.total_shipping_price_set?.shop_money?.currency_code !== session.currency) return invalid();
  for (const line of order.line_items!) {
    const variant = id(line?.variant_id), key = `gid://shopify/ProductVariant/${variant}`, match = expected.get(key);
    if (!variant || !match || line.quantity !== match.quantity || money(line.price) !== match.price
      || (line.sku ?? "") !== match.sku) return invalid();
    expected.delete(key);
  }
  if (expected.size) return invalid();
  return session;
}

/** Rechecked inside the same SQL batch as the receipt. This closes the race
 * between reading a session and binding it to a different paid order. */
export function paidSessionGuard(session: Session, orderId: string) {
  return { sql: `EXISTS(SELECT 1 FROM checkout_sessions s WHERE s.id=? AND s.channel='ab3d'
    AND s.account_email IS ? AND s.items_json=? AND s.currency=? AND s.legal_version=?
    AND ((s.status='checkout_created' AND s.shopify_order_id IS NULL) OR (s.status='paid' AND s.shopify_order_id=?)))
    AND NOT EXISTS(SELECT 1 FROM checkout_sessions other WHERE other.shopify_order_id=? AND other.id<>?)`,
  values: [session.id, session.account_email, session.items_json, session.currency, session.legal_version, orderId, orderId, session.id] };
}

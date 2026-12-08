import { env } from "cloudflare:workers";

type Row = { brand: "ab3d" | "cappatex"; sessionId: string; createdAt: number; state: string;
  hasAccount: number; shopifyId: string | null; summary: string | null };
const ID = /^(?:CHK-[A-F0-9]{16}|CPS-[a-f0-9]{32})$/;
// Select only operational fields. No email, artwork key, address, prompt or checkout URL leaves D1.
const SELECT = `SELECT 'ab3d' AS brand,id AS sessionId,created_at AS createdAt,status AS state,
  account_email IS NOT NULL AS hasAccount,shopify_cart_id AS shopifyId,items_json AS summary
  FROM checkout_sessions WHERE channel='ab3d' AND status IN ('checkout_pending','checkout_created') AND shopify_order_id IS NULL
  UNION ALL SELECT 'cappatex',s.id,s.created_at,s.state,1,s.cart_id,
  CASE WHEN json_valid(s.payload_json) THEN json_array(json_object(
    'variantId',json_extract(s.payload_json,'$.variant.shopifyVariantId'),
    'sku',json_extract(s.payload_json,'$.variant.sku'),'quantity',json_extract(s.payload_json,'$.quantity')))
    ELSE NULL END
  FROM cappatex_snapshots s WHERE s.state IN ('prepared','checkout_created')
  AND NOT EXISTS (SELECT 1 FROM cappatex_fulfillment_lines f WHERE f.snapshot_id=s.id)`;

function cartSummary(value: string | null) {
  try {
    if (!value || value.length > 65536) return null;
    const items: unknown = JSON.parse(value);
    if (!Array.isArray(items) || !items.length || items.length > 20) return null;
    return items.map(item => {
      if (!item || typeof item !== "object" || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 20
        || typeof item.variantId !== "string" || !/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(item.variantId)
        || typeof item.sku !== "string" || item.sku.length > 160 || /[\u0000-\u001f]/.test(item.sku)) throw new Error("invalid_summary");
      return { variantId: item.variantId as string, sku: item.sku as string, quantity: item.quantity as number };
    });
  } catch { return null; }
}
function safeCartId(value: string | null) {
  // Shopify cart identifiers can include a private ?key= value. Never return that capability.
  const id = value?.split("?", 1)[0];
  return id && /^gid:\/\/shopify\/Cart\/[A-Za-z0-9_-]{1,200}$/.test(id) ? id : null;
}
type Cursor = { at: number; id: string };
function cursor(value: string): Cursor | null {
  try {
    if (value.length > 200 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
    const parsed = JSON.parse(atob(value.replaceAll("-", "+").replaceAll("_", "/")));
    return Number.isSafeInteger(parsed.at) && parsed.at >= 0 && typeof parsed.id === "string" && ID.test(parsed.id)
      ? { at: parsed.at, id: parsed.id } : null;
  } catch { return null; }
}
export async function listCheckoutReservations(params: URLSearchParams, now = Date.now()) {
  for (const key of params.keys()) if (!["brand", "sessionId", "limit", "cursor"].includes(key) || params.getAll(key).length !== 1) return null;
  const brand = params.get("brand") || "all", id = params.get("sessionId"), limitValue = params.get("limit") || "20";
  const after = params.has("cursor") ? cursor(params.get("cursor")!) : null;
  if (!["all", "ab3d", "cappatex"].includes(brand) || (id !== null && !ID.test(id))
    || !/^[1-9]\d?$/.test(limitValue) || Number(limitValue) > 50 || (params.has("cursor") && !after)) return null;
  const where: string[] = [], values: (string | number)[] = [], limit = Number(limitValue);
  if (brand !== "all") { where.push("brand=?"); values.push(brand); }
  if (id) { where.push("sessionId=?"); values.push(id); }
  if (after) { where.push("(createdAt<? OR (createdAt=? AND sessionId<?))"); values.push(after.at, after.at, after.id); }
  const result = await env.DB.prepare(`SELECT * FROM (${SELECT})${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY createdAt DESC,sessionId DESC LIMIT ?`)
    .bind(...values, limit + 1).all<Row>();
  if (!result.success || !Array.isArray(result.results)) throw new Error("unavailable");
  const page = result.results.slice(0, limit), last = page.at(-1);
  return { reservations: page.map(row => ({ brand: row.brand, sessionId: row.sessionId, createdAt: row.createdAt, state: row.state,
    account: row.hasAccount ? "***@***" : null, shopifyId: safeCartId(row.shopifyId), items: cartSummary(row.summary),
    ageSeconds: Math.max(0, Math.floor((now - row.createdAt) / 1000)), reconciliation: "manual_review_required" as const })),
  nextCursor: result.results.length > limit && last
    ? btoa(JSON.stringify({ at: last.createdAt, id: last.sessionId })).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "") : null,
  readOnly: true, checkedAt: now, providerVerified: false };
}

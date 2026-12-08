// Existing AB3D display/estimate rule, not a verified Shopify delivery rate (B-09 is open).
export const AB3D_SHIPPING_ESTIMATE = Object.freeze({ currency: "CHF", shippingCents: 900,
  freeFromSubtotalCents: 8000, status: "unconfirmed" as const, evidence: "B-09_pending" as const });

export function estimateAb3dShippingCents(subtotalCents: number) {
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) throw new Error("invalid_subtotal");
  return subtotalCents >= AB3D_SHIPPING_ESTIMATE.freeFromSubtotalCents ? 0 : AB3D_SHIPPING_ESTIMATE.shippingCents;
}

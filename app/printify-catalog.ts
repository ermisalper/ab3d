import type { CheckoutSnapshot } from "./cappatex-snapshot";
import type { ShopifyCatalogProduct } from "./shopify-catalog";

export type PrintifyVariant = {
  id?: number;
  sku?: string;
  price?: number;
  is_enabled?: boolean;
  is_available?: boolean;
};

export type PrintifyProduct = {
  id?: string;
  blueprint_id?: number;
  print_provider_id?: number;
  variants?: PrintifyVariant[];
  visible?: boolean;
  external?: { id?: string | number | null } | null;
  print_areas?: Array<{ variant_ids: number[]; placeholders: Array<{ position: string; images: unknown[] }> }>;
};

// A native product link can cause a second import alongside the webhook.
export function hasNativeProductLink(product: PrintifyProduct) {
  const external = product.external;
  return external != null && (typeof external !== "object" || Array.isArray(external)
    || (external.id != null && external.id !== ""));
}

/** The draft adapters replace the artwork. Never discard a second populated area. */
export function templateIssue(template: PrintifyProduct, variantId: number) {
  if (template.visible !== false || hasNativeProductLink(template) || !Array.isArray(template.print_areas))
    return "template_changed";
  const areas = template.print_areas.filter(area => Array.isArray(area?.variant_ids) && area.variant_ids.includes(variantId));
  const placeholders = areas[0]?.placeholders;
  if (areas.length !== 1 || !Array.isArray(placeholders) || placeholders.some(p =>
    typeof p?.position !== "string" || !p.position.trim() || !Array.isArray(p.images))
    || placeholders.filter(p => p.position === "front").length !== 1) return "template_changed";
  if (placeholders.some(p => p.position !== "front" && p.images.length > 0))
    return "template_layers_unverified";
  return null;
}

export function checkDraftTemplate(template: PrintifyProduct, { profile, variant }: CheckoutSnapshot) {
  if (template.id !== profile.printifyProductId || template.blueprint_id !== profile.blueprintId
    || template.print_provider_id !== profile.providerId) throw new Error("template_changed");
  const variants = template.variants?.filter(item => item.id === variant.printifyVariantId || item.sku === variant.sku);
  const selected = variants?.[0];
  if (variants?.length !== 1 || selected?.id !== variant.printifyVariantId || selected.sku !== variant.sku
    || selected.is_enabled !== true || selected.is_available !== true || typeof selected.price !== "number"
    || !Number.isSafeInteger(selected.price) || selected.price <= 0) throw new Error("template_changed");

  const issue = templateIssue(template, variant.printifyVariantId);
  if (issue) throw new Error(issue);
  return selected.price;
}

export type PrintifyMatch = { product: PrintifyProduct; variant: PrintifyVariant };

export async function fetchPrintifyProducts(token: string, shopId: string) {
  const products: PrintifyProduct[] = [];
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetch(
      `https://api.printify.com/v1/shops/${encodeURIComponent(shopId)}/products.json?limit=50&page=${page}`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "AB3D-CAPPATEX/1.0" },
        signal: AbortSignal.timeout(20_000),
      },
    );
    const payload = await response.json().catch(() => null) as {
      data?: PrintifyProduct[];
      last_page?: number;
    } | null;
    if (!response.ok || !Array.isArray(payload?.data)) throw new Error(`printify_http_${response.status}`);
    products.push(...payload.data);
    if (page >= (payload.last_page || 1)) return products;
  }
  throw new Error("printify_catalog_too_large");
}

export function uniquePrintifySkuIndex(products: PrintifyProduct[]) {
  const matches = new Map<string, PrintifyMatch>();
  const ambiguous = new Set<string>();
  for (const product of products) {
    if (!product.id || !product.blueprint_id || !product.print_provider_id) continue;
    for (const variant of product.variants || []) {
      const sku = variant.sku?.trim();
      if (!sku || !variant.id || variant.is_enabled === false || variant.is_available === false) continue;
      if (matches.has(sku)) {
        ambiguous.add(sku);
        matches.delete(sku);
      } else if (!ambiguous.has(sku)) {
        matches.set(sku, { product, variant });
      }
    }
  }
  return matches;
}

export function matchShopifyProduct(product: ShopifyCatalogProduct, skuIndex: Map<string, PrintifyMatch>, duplicateShopifySkus: Set<string>) {
  const matches = product.variants.map((variant) => ({
    shopify: variant,
    printify: variant.sku && !duplicateShopifySkus.has(variant.sku) ? skuIndex.get(variant.sku) : undefined,
  }));
  const productIds = new Set(matches.flatMap(({ printify }) => printify?.product.id ? [printify.product.id] : []));
  if (productIds.size !== 1) return { product: undefined, matches: matches.map(({ shopify }) => ({ shopify, printify: undefined })) };
  return { product: matches.find(({ printify }) => printify)?.printify?.product, matches };
}

export function duplicateShopifySkus(products: ShopifyCatalogProduct[]) {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const product of products) for (const variant of product.variants) {
    if (!variant.sku) continue;
    if (seen.has(variant.sku)) duplicates.add(variant.sku);
    seen.add(variant.sku);
  }
  return duplicates;
}

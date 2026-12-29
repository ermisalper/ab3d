import { CAPPATEX_PRINT_PROFILES } from "./cappatex-profiles";
import { profileIsVerified, providerPrintAreaMatches, type PrintProfile } from "./cappatex-print-profile";
import { duplicateShopifySkus, fetchPrintifyProducts, templateIssue, uniquePrintifySkuIndex } from "./printify-catalog";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS, shopifyVariantOption } from "./shopify-catalog";
import { moneyCents } from "./cappatex-snapshot";

export async function verifiedCatalog() {
  const shopId = process.env.PRINTIFY_SHOP_ID?.trim() || "";
  const token = process.env.PRINTIFY_CATALOG_API_TOKEN?.trim() || process.env.PRINTIFY_API_TOKEN?.trim();
  const profiles = CAPPATEX_PRINT_PROFILES.filter(profile => profileIsVerified(profile, shopId));
  if (!profiles.length) return [];
  if (!token) throw new Error("catalog_unavailable");
  const [catalog, products] = await Promise.all([
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatexBlanks), fetchPrintifyProducts(token, shopId),
  ]);
  const duplicates = duplicateShopifySkus(catalog.products);
  const index = uniquePrintifySkuIndex(products);
  const result = [];
  let readUnavailable = false;
  for (const profile of profiles) {
    const optionKey = profile.optionKey || "color";
    if (!["color", "paper", "surface"].includes(optionKey)) continue;
    const product = catalog.products.find(item => item.shopifyId === profile.shopifyProductId);
    if (!product) continue;
    // Check today's provider geometry and shipping instead of trusting an old saved SKU.
    const root = `https://api.printify.com/v1/catalog/blueprints/${profile.blueprintId}/print_providers/${profile.providerId}`;
    const headers = { Authorization: `Bearer ${token}`, "User-Agent": "AB3D-CAPPATEX/1.0", Accept: "application/json" };
    const [variantResponse, shippingResponse] = await Promise.all([
      fetch(`${root}/variants.json`, { headers, signal: AbortSignal.timeout(20_000) }),
      fetch(`${root}/shipping.json`, { headers, signal: AbortSignal.timeout(20_000) }),
    ]);
    if (!variantResponse.ok || !shippingResponse.ok) {
      readUnavailable = true;
      continue;
    }
    const variantData = await variantResponse.json() as { variants?: Array<{ id: number; options?: { color?: string; size?: string; paper?: string; surface?: string }; placeholders?: Array<{ position: string; width: number; height: number; decoration_method?: string }> }> };
    const shippingData = await shippingResponse.json() as { profiles?: Array<{ variant_ids: number[]; countries: string[]; first_item: { cost: number; currency: string }; additional_items: { cost: number; currency: string } }> };
    if (!Array.isArray(variantData?.variants) || !Array.isArray(shippingData?.profiles)) {
      readUnavailable = true;
      continue;
    }
    const variants = profile.variants.flatMap(verified => {
      const shopify = product.variants.find(item => item.id === verified.shopifyVariantId && item.sku === verified.sku);
      const printify = index.get(verified.sku);
      const providerVariants = variantData.variants?.filter(item => item.id === verified.printifyVariantId);
      const providerVariant = providerVariants?.length === 1 ? providerVariants[0] : undefined;
      const shippingMatches = verified.shipping.every(rate => {
        const matches = shippingData.profiles?.filter(live =>
          live.variant_ids.includes(verified.printifyVariantId) && live.countries.includes(rate.country));
        const live = matches?.[0];
        return matches?.length === 1 && live?.first_item.currency === rate.currency && live.first_item.cost === rate.firstCents
          && live.additional_items.currency === rate.currency && live.additional_items.cost === rate.additionalCents;
      });
      if (!shopify?.available || moneyCents(shopify.priceAmount) === null || !printify || duplicates.has(verified.sku) || !shippingMatches
        || templateIssue(printify.product, verified.printifyVariantId)
        || shopifyVariantOption(shopify, optionKey) !== verified.color || shopifyVariantOption(shopify, "size") !== verified.size
        || providerVariant?.options?.[optionKey] !== verified.color || providerVariant?.options?.size !== verified.size
        || printify.product.id !== profile.printifyProductId || printify.product.blueprint_id !== profile.blueprintId
        || printify.product.print_provider_id !== profile.providerId || printify.variant.id !== verified.printifyVariantId
        || printify.variant.is_enabled !== true || printify.variant.is_available !== true
        || !providerPrintAreaMatches(verified.area, providerVariant?.placeholders)) return [];
      return [{ ...verified, title: shopify.title, available: true, price: { amount: shopify.priceAmount, currencyCode: shopify.currency } }];
    });
    if (variants.length) result.push({ id: profile.id, name: profile.name, kind: profile.kind,
      profileVersion: profile.version, profile, variants });
  }
  if (!result.length && readUnavailable) throw new Error("catalog_unavailable");
  return result;
}

export type VerifiedCatalogProduct = {
  id: string; name: string; kind: PrintProfile["kind"]; profileVersion: string;
  variants: Array<PrintProfile["variants"][number] & { title: string; available: boolean; price: { amount: string; currencyCode: string } }>;
};

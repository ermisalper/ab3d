import { isShopifyCheckoutHostname } from "./shopify-checkout-url";

/** This allowlist affects navigation only. API calls and webhooks keep the original shop identity. */
export function shopifyCheckoutHosts(shopDomain: string): string[] {
  const configured = process.env.SHOPIFY_CHECKOUT_DOMAIN?.trim().toLowerCase();
  if (isShopifyCheckoutHostname(configured) && !/(?:^|\.)myshopify\.com$/.test(configured)) return [shopDomain, configured];
  return [shopDomain];
}

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { registerHooks } from "node:module";
import { validatedShopifyCheckoutUrl } from "../app/shopify-checkout-url.ts";

const hook = registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "./shopify-checkout-url" ? `${specifier}.ts` : specifier, context);
} });
after(() => hook.deregister());
const { shopifyCheckoutHosts } = await import("../app/shopify-checkout-config.ts");
const shop = "offline-shop.myshopify.com";
const custom = "checkout.example.test";

test("checkout domains are opt-in and do not replace the original Shopify host", () => {
  const prior = process.env.SHOPIFY_CHECKOUT_DOMAIN;
  try {
    delete process.env.SHOPIFY_CHECKOUT_DOMAIN;
    assert.deepEqual(shopifyCheckoutHosts(shop), [shop]);
    for (const invalid of ["", "*.example.test", "https://checkout.example.test", "checkout.example.test:443", "other.myshopify.com", "127.0.0.1"]) {
      process.env.SHOPIFY_CHECKOUT_DOMAIN = invalid;
      assert.deepEqual(shopifyCheckoutHosts(shop), [shop]);
    }
    process.env.SHOPIFY_CHECKOUT_DOMAIN = " Checkout.EXAMPLE.test ";
    assert.deepEqual(shopifyCheckoutHosts(shop), [shop, custom]);
  } finally {
    if (prior === undefined) delete process.env.SHOPIFY_CHECKOUT_DOMAIN;
    else process.env.SHOPIFY_CHECKOUT_DOMAIN = prior;
  }
});

test("checkout navigation requires an exact HTTPS host and a Shopify checkout path", () => {
  for (const host of [shop, custom]) {
    const url = `https://${host}/cart/c/synthetic?key=offline`;
    assert.equal(validatedShopifyCheckoutUrl(url, [shop, custom]), url);
  }
  const customUrl = `https://${custom}/checkouts/synthetic`;
  assert.equal(validatedShopifyCheckoutUrl(customUrl, [shop, custom]), customUrl);
  assert.equal(validatedShopifyCheckoutUrl(customUrl, [shop]), null);
  for (const value of [
    `https://outside.example.test/checkouts/1`, `https://${custom}.other.test/checkouts/1`,
    `https://not-${custom}/checkouts/1`, `https://other.myshopify.com/checkouts/1`, `http://${custom}/checkouts/1`,
    `https://user@${custom}/checkouts/1`, `https://${custom}:443/checkouts/1`, `https://${custom}:444/checkouts/1`,
    `https://${custom}/account`, `https://${custom}/checkouts/1#fragment`, `https://${custom}./checkouts/1`,
  ]) assert.equal(validatedShopifyCheckoutUrl(value, [shop, custom]), null);
});

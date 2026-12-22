import { env } from "cloudflare:workers";
import { ensureAccount } from "../../../../db/account";
import { getChatGPTUser } from "../../../chatgpt-auth";
import { LEGAL_VERSION } from "../../../legal-version";
import { sha256 } from "../../../cappatex-artwork";
import { checkoutPending } from "../../../checkout-pending";
import { estimateAb3dShippingCents } from "../../../shop-shipping-estimate";
import { shopifyCheckoutHosts } from "../../../shopify-checkout-config";
import { validatedShopifyCheckoutUrl } from "../../../shopify-checkout-url";
import { CONFIRMED_CART_FIELDS, confirmedStorefrontCart, type StorefrontCart } from "../../../shopify-checkout-confirmation";
import { isJsonObject, readRequestJson, RequestJsonError } from "../../../request-json";
import {
  fetchShopifyCollection,
  SHOPIFY_COLLECTIONS,
  shopifyStorefrontConfig,
  shopifyStorefrontRequest,
} from "../../../shopify-catalog";

const CART_CREATE = `#graphql
  mutation Ab3dCartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart { ${CONFIRMED_CART_FIELDS} }
      userErrors { field message code }
      warnings { message code }
    }
  }
`;

type CartCreatePayload = {
  data?: {
    cartCreate?: {
      cart?: StorefrontCart;
      userErrors?: Array<{ message?: string }>;
      warnings?: unknown[];
    };
  };
  errors?: unknown[];
};

function sameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}

function error(status: number, code: string, message: string) {
  return Response.json({ error: message, code }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error(403, "invalid_origin", "Unzulässige Anfrage.");
  // Own sales switch, off by default: a paused Shopify plan alone must not be what keeps this checkout closed.
  if (process.env.AB3D_CHECKOUT_ENABLED !== "true") return error(503, "checkout_disabled", "Bestellungen sind noch nicht freigeschaltet. Es wurde nichts bestellt oder bezahlt.");
  let body: Record<string, unknown>;
  try {
    const parsed = await readRequestJson(request, 20_000);
    if (!isJsonObject(parsed)) return error(400, "invalid_request", "Der Warenkorb ist ungültig.");
    body = parsed;
  } catch (caught) {
    return caught instanceof RequestJsonError && caught.status === 413
      ? error(413, "request_too_large", "Der Warenkorb ist zu gross.")
      : error(400, "invalid_request", "Der Warenkorb ist ungültig.");
  }
  if (body?.termsAccepted !== true) return error(400, "terms_required", "Bitte bestätige die AGB und Datenschutzerklärung.");
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
    return error(400, "invalid_cart", "Der Warenkorb ist leer oder zu gross.");
  }

  const requested: Array<{ productHandle: string; variantId: string; quantity: number }> = [];
  const seenVariants = new Set<string>();
  for (const item of body.items) {
    if (!isJsonObject(item) || typeof item.productHandle !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(item.productHandle)
      || typeof item.variantId !== "string" || !/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(item.variantId)
      || typeof item.quantity !== "number" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return error(400, "invalid_item", "Ein Warenkorb-Artikel ist ungültig.");
    }
    if (seenVariants.has(item.variantId)) return error(400, "invalid_item", "Eine Variante darf nur einmal im Warenkorb stehen.");
    seenVariants.add(item.variantId);
    requested.push({ productHandle: item.productHandle, variantId: item.variantId, quantity: item.quantity });
  }

  if (typeof body.requestId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.requestId))
    return error(400, "invalid_request", "Die Checkout-Kennung fehlt oder ist ungültig. Bitte kontaktiere uns, bevor du den Checkout erneut startest.");

  try {
    const [user, catalog] = await Promise.all([
      getChatGPTUser(),
      fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d),
    ]);
    if (user) await ensureAccount(user.email, user.fullName);

    const variants = new Map(catalog.products.flatMap((product) => product.variants.map((variant) => [
      variant.id,
      { product, variant },
    ] as const)));
    let subtotalCents = 0;
    const normalized = [];
    for (const item of requested) {
      const catalogItem = variants.get(item.variantId);
      if (!catalogItem || catalogItem.product.handle !== item.productHandle) {
        return error(400, "invalid_item", "Ein Artikel gehört nicht zur AB3D-Kollektion.");
      }
      if (!catalogItem.variant.available) {
        return error(409, "variant_unavailable", `${catalogItem.product.name} in ${catalogItem.variant.size} / ${catalogItem.variant.color} ist nicht verfügbar.`);
      }
      const unitPriceCents = Math.round(catalogItem.variant.price * 100);
      subtotalCents += unitPriceCents * item.quantity;
      normalized.push({ ...item, ...catalogItem, unitPriceCents });
    }

    const sessionId = `CHK-${(await sha256(JSON.stringify([user?.email || null, body.requestId.toLowerCase()]))).slice(0, 16).toUpperCase()}`;
    const now = Date.now();
    const shippingCents = estimateAb3dShippingCents(subtotalCents);
    const itemsJson = JSON.stringify(normalized.map(item => ({ productHandle: item.product.handle,
      productId: item.product.shopifyId, name: item.product.name, variantId: item.variant.id, sku: item.variant.sku,
      quantity: item.quantity, size: item.variant.size, color: item.variant.color, unitPriceCents: item.unitPriceCents })));
    // Persist the attempt before contacting Shopify. A duplicate key never retries the mutation.
    const claim = await env.DB.prepare(`INSERT INTO checkout_sessions
      (id,account_email,shopify_cart_id,channel,status,items_json,estimated_total_cents,currency,legal_version,created_at,updated_at)
      VALUES (?,?,?,'ab3d','checkout_pending',?,?,'CHF',?,?,?) ON CONFLICT(id) DO NOTHING`)
      .bind(sessionId, user?.email || null, `pending:${sessionId}`, itemsJson, subtotalCents + shippingCents, LEGAL_VERSION, now, now).run();
    if (claim.success !== true || ![0, 1].includes(claim.meta?.changes)) throw new Error("checkout_storage_unconfirmed");
    if (claim.meta.changes === 0) return checkoutPending();
    const payload = await shopifyStorefrontRequest<CartCreatePayload>(CART_CREATE, {
      input: {
        lines: normalized.map((item) => ({
          merchandiseId: item.variant.id,
          quantity: item.quantity,
          attributes: [
            { key: "AB3D_PRODUCT", value: item.product.name },
            { key: "AB3D_SIZE", value: item.variant.size },
            { key: "AB3D_COLOR", value: item.variant.color },
          ],
        })),
        ...(user ? { buyerIdentity: { email: user.email, countryCode: "CH" } } : {}),
        attributes: [
          { key: "AB3D_STOREFRONT", value: "true" },
          { key: "AB3D_CHECKOUT_SESSION", value: sessionId },
          { key: "LEGAL_TERMS_VERSION", value: LEGAL_VERSION },
        ],
      },
    }, 20_000);
    const cart = payload.data?.cartCreate?.cart;
    const warnings = payload.data?.cartCreate?.warnings;
    if (payload.errors || payload.data?.cartCreate?.userErrors?.length || !cart?.id || !cart.checkoutUrl
      || (warnings !== undefined && (!Array.isArray(warnings) || warnings.length))) {
      console.error("AB3D Shopify cart creation not confirmed");
      return error(502, "checkout_failed", "Der sichere Checkout konnte nicht vorbereitet werden.");
    }
    if (!confirmedStorefrontCart(cart, normalized.map(item => ({ variantId: item.variant.id,
      quantity: item.quantity, unitPriceCents: item.unitPriceCents })), sessionId, LEGAL_VERSION))
      return error(502, "checkout_failed", "Der Warenkorb konnte nicht vollständig bestätigt werden. Bitte kontaktiere uns vor einem neuen Versuch.");

    const { domain } = shopifyStorefrontConfig();
    const checkoutUrl = validatedShopifyCheckoutUrl(cart.checkoutUrl, shopifyCheckoutHosts(domain));
    if (!checkoutUrl) {
      return error(502, "invalid_checkout_url", "Der sichere Checkout konnte nicht geöffnet werden.");
    }

    const saved = await env.DB.prepare(
      "UPDATE checkout_sessions SET shopify_cart_id=?,status='checkout_created',updated_at=? WHERE id=? AND status='checkout_pending' AND shopify_cart_id=?",
    ).bind(cart.id, Date.now(), sessionId, `pending:${sessionId}`).run();
    if (saved.success !== true || saved.meta?.changes !== 1) throw new Error("checkout_storage_unconfirmed");
    return Response.json({ checkoutUrl, sessionId }, { headers: { "Cache-Control": "no-store" } });
  } catch (caught) {
    console.error("AB3D Shopify checkout exception", { type: caught instanceof Error ? caught.name : "unknown" });
    return error(502, "checkout_failed", "Der Checkout ist gerade nicht erreichbar.");
  }
}

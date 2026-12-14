import { verifiedCatalog } from "../../../cappatex-verified-catalog";
import { customerDesignCatalog, designCatalog, preparationAudience, samePrintVariant,
  type CappatexBlockedDesignProduct, type CappatexDesignProduct } from "../../../cappatex-design-catalog";
import { CAPPATEX_DESIGN_PROFILES } from "../../../cappatex-design-profiles";
import { getChatGPTUser } from "../../../chatgpt-auth";
import { moneyCents } from "../../../cappatex-snapshot";
import { hasSingleVariantShippingRelease } from "../../../cappatex-shipping";

export async function GET() {
  try {
    const user = await getChatGPTUser();
    const audience = user ? preparationAudience(user.email) : null;
    const salesRead = verifiedCatalog();
    const designRead = !user ? Promise.resolve([]) : audience === "customer"
      ? salesRead.then(sales => customerDesignCatalog(user.email, sales)) : designCatalog(user.email);
    const [sales, designs] = await Promise.allSettled([salesRead, designRead]);
    const products: CappatexDesignProduct[] = audience !== "customer" && sales.status === "fulfilled" ? sales.value.map(({ id, name, kind, profileVersion, variants }) => {
      const design = designs.status === "fulfilled" ? designs.value.find(p => p.id === id && p.profileVersion === profileVersion) : undefined;
      return { id, name, kind, profileVersion, purchaseReady: true, blockedReason: null,
        mockupReferenceSize: design?.mockupReferenceSize, optionLabel: design?.optionLabel,
        // Only enrich an existing sales variant. A design-only SKU must never inherit a sales approval.
        variants: variants.map(variant => {
          const candidate = design?.variants.find(v => samePrintVariant(v, variant));
          return { ...variant, ...(candidate ? { back: candidate.back, photos: candidate.photos } : {}) };
        }) };
    }) : [];
    if (designs.status === "fulfilled") products.push(...designs.value.filter(item => !products.some(product => product.id === item.id)));
    if (!products.length && (sales.status === "rejected" || designs.status === "rejected")) throw new Error("catalog_unavailable");
    const now = Date.now(), shopId = process.env.PRINTIFY_SHOP_ID?.trim() || "";
    const privateOwner = audience === "owner";
    // These registered product names explain missing choices; no variants, photos or prices are exposed as approved.
    const blockedProducts: CappatexBlockedDesignProduct[] = privateOwner && shopId ? CAPPATEX_DESIGN_PROFILES
      .filter(profile => profile.shopId === shopId && !products.some(product => product.id === profile.id))
      .map(profile => ({ id: profile.id, name: profile.name, kind: profile.kind,
        reasonCode: Number.isFinite(Date.parse(profile.validUntil)) && Date.parse(profile.validUntil) <= now
          ? "profile_expired" : "verification_pending" })) : [];
    // Explain the private preview's existing expiry gate; never renew a profile or grant access here.
    const previewsExpired = !products.length && privateOwner
      && Boolean(shopId) && CAPPATEX_DESIGN_PROFILES.length > 0 && CAPPATEX_DESIGN_PROFILES.every(profile =>
        profile.shopId === shopId && Number.isFinite(Date.parse(profile.validUntil)) && Date.parse(profile.validUntil) <= now);
    const checkoutConfigured = process.env.CAPPATEX_CHECKOUT_ENABLED === "true";
    const catalogProducts = products.map(product => ({
      ...product,
      orderable: checkoutConfigured && product.purchaseReady && product.variants.some(variant =>
        variant.available && variant.price?.currencyCode === "CHF" && (moneyCents(variant.price.amount) ?? 0) > 0
        && hasSingleVariantShippingRelease({ profileId: product.id, profileVersion: product.profileVersion, shopifyVariantId: variant.shopifyVariantId })),
    }));
    const checkoutEnabled = catalogProducts.some(product => product.orderable);
    const catalogState = checkoutEnabled ? "orderable" : products.length ? "design_only" : "empty";
    return Response.json({ products: catalogProducts, catalogState, checkoutEnabled,
      ...(privateOwner ? { blockedProducts } : {}),
      ...(previewsExpired ? { code: "design_profiles_expired" } : {}),
      message: previewsExpired ? "Die Produktprüfung für die Blanko-Vorschau ist abgelaufen. Varianten und Druckflächen müssen erneut geprüft werden, bevor du wieder ein Produkt auswählen kannst. Bestellungen bleiben gesperrt."
        : catalogState === "orderable" ? "Für bestellbare Produkte werden Lieferland und Versand bei der Bestellung geprüft."
        : catalogState === "design_only" ? "Du kannst verfügbare Blanko-Produkte gestalten. Bestellungen sind derzeit gesperrt."
        : "Die Blanko-Produkte werden noch geprüft. Selbst gestaltete Artikel sind derzeit nicht bestellbar. Die fertige Kollektion findest du im normalen Katalog." },
    { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ products: [], checkoutEnabled: false, code: "catalog_unavailable", message: "Die Verfügbarkeit der Blanko-Produkte konnte gerade nicht bestätigt werden." },
      { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

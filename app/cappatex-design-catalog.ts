import { CAPPATEX_DESIGN_PROFILES } from "./cappatex-design-profiles";
import { generationAccess } from "./cappatex-generation-access";
import { profileGeometryIsVerified, providerPrintAreaMatches, SWISS_PILOT_PROFILE, type PrintProfile, type ProfileVariant } from "./cappatex-print-profile";
import { verifiedCatalog } from "./cappatex-verified-catalog";

export type DesignProfile = Omit<PrintProfile, "fulfillment"> & {
  backVariants?: Array<ProfileVariant>;
  mockupReferenceSize?: string;
  optionKey?: "paper" | "surface";
  // Some measured front-camera photos are tagged "other" by Printify's product API.
  mockupPosition?: "other";
};
export type CappatexDesignProduct = {
  id: string; name: string; kind: PrintProfile["kind"]; profileVersion: string;
  purchaseReady: boolean; blockedReason: string | null;
  mockupReferenceSize?: string;
  optionLabel?: string;
  variants: Array<ProfileVariant & { title: string; available: boolean; price: { amount: string; currencyCode: string } | null;
    orderOptions?: Array<{ country: "CH" | "LI"; quantity: number; sideSets: Array<Array<"front" | "back">> }>;
    back?: Pick<ProfileVariant, "area" | "mockup">;
    photos?: Array<{ url: string; label: string }>;
  }>;
};

/** Private diagnostic metadata only. Never a selectable variant or purchase approval. */
export type CappatexBlockedDesignProduct = {
  id: string; name: string; kind: PrintProfile["kind"];
  reasonCode: "profile_expired" | "verification_pending";
};

type ProviderVariant = { id: number; options?: { color?: string; size?: string; paper?: string; surface?: string };
  placeholders?: Array<{ position: string; decoration_method?: string; width: number; height: number }> };
type ProviderVariants = { variants?: ProviderVariant[] };
type ProviderProduct = { id: string; blueprint_id: number; print_provider_id: number; visible: boolean;
  variants?: Array<{ id: number; sku: string; is_enabled: boolean; is_available: boolean }>;
  images?: Array<{ src: string; position: string; variant_ids: number[] }> };

export function preparationAudience(email: string) {
  if (generationAccess(email, "owner", process.env.CAPPATEX_GENERATION_ALLOWED_EMAILS).allowed) return "owner";
  return process.env.CAPPATEX_CUSTOMER_PREPARATION_ENABLED === "true" ? "customer" : null;
}

export function samePrintVariant(a: ProfileVariant, b: ProfileVariant) {
  return a.shopifyVariantId === b.shopifyVariantId && a.printifyVariantId === b.printifyVariantId
    && a.sku === b.sku && a.color === b.color && a.size === b.size
    && JSON.stringify(a.area) === JSON.stringify(b.area) && JSON.stringify(a.mockup) === JSON.stringify(b.mockup);
}

/** Only operators can inspect draft profiles. Customers need a matching, verified sale. */
export async function designCatalog(email: string, sales?: Awaited<ReturnType<typeof verifiedCatalog>>): Promise<CappatexDesignProduct[]> {
  const audience = preparationAudience(email);
  if (audience === "owner") return readDesignProfiles(CAPPATEX_DESIGN_PROFILES);
  return audience === "customer" ? customerDesignCatalog(email, sales) : [];
}

/** Only inspect products and sides that also passed current sales-catalog verification. */
export async function customerDesignCatalog(email: string, sales?: Awaited<ReturnType<typeof verifiedCatalog>>) {
  if (preparationAudience(email) !== "customer") return [];
  const approved = sales ?? await verifiedCatalog();
  const scoped = CAPPATEX_DESIGN_PROFILES.flatMap(design => {
    const matches = approved.filter(({ profile }) => profile.id === design.id && profile.version === design.version
      && profile.shopId === design.shopId && profile.printifyProductId === design.printifyProductId
      && profile.shopifyProductId === design.shopifyProductId && profile.blueprintId === design.blueprintId
      && profile.providerId === design.providerId);
    if (matches.length !== 1) return [];
    const sale = matches[0];
    const variants = design.variants.filter(candidate => sale.variants.some(variant => samePrintVariant(candidate, variant)));
    if (!variants.length) return [];
    const backVariants = design.backVariants?.filter(candidate => {
      const approvedBacks = sale.profile.backVariants?.filter(back => back.shopifyVariantId === candidate.shopifyVariantId);
      return approvedBacks?.length === 1 && samePrintVariant(candidate, approvedBacks[0]);
    });
    return [{ ...design, variants, backVariants }];
  });
  return readDesignProfiles(scoped);
}

async function readDesignProfiles(registered: readonly DesignProfile[]): Promise<CappatexDesignProduct[]> {
  const shopId = process.env.PRINTIFY_SHOP_ID?.trim() || "";
  const token = process.env.PRINTIFY_CATALOG_API_TOKEN?.trim() || process.env.PRINTIFY_API_TOKEN?.trim();
  const profiles = registered.filter(profile => profileGeometryIsVerified(profile, shopId));
  if (!profiles.length) return [];
  if (!token) throw new Error("catalog_unavailable");
  // Required by https://developers.printify.com/#authentication, also on Worker fetch.
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "AB3D-CAPPATEX/1.0" };
  async function readJson<T>(url: string): Promise<T | null> {
    // Retry only transient read failures, never accept stale or mismatched product data.
    for (let attempt = 0; attempt < 2; attempt++) {
      let status = "network";
      try {
        const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) });
        status = String(response.status);
        if (response.ok) {
          try { return await response.json() as T; }
          catch { console.warn("cappatex_catalog_read", { endpoint: new URL(url).pathname, issue: "invalid_json" }); return null; }
        }
        await response.body?.cancel();
        if (response.status !== 429 && response.status < 500) {
          console.warn("cappatex_catalog_read", { endpoint: new URL(url).pathname, issue: status }); return null;
        }
      } catch { /* Network failures are safe to retry for these GET-only endpoints. */ }
      if (attempt === 1) console.warn("cappatex_catalog_read", { endpoint: new URL(url).pathname, issue: status });
      else await new Promise(resolve => setTimeout(resolve, 300));
    }
    return null;
  }
  // Share one provider read only within this request; availability is always read afresh.
  const providers = new Map<string, Promise<ProviderVariants | null>>();
  function providerVariants(profile: DesignProfile) {
    const url = `https://api.printify.com/v1/catalog/blueprints/${profile.blueprintId}/print_providers/${profile.providerId}/variants.json`;
    let pending = providers.get(url);
    if (!pending) { pending = readJson<ProviderVariants>(url); providers.set(url, pending); }
    return pending;
  }
  let readUnavailable = false;
  async function inspectProduct(profile: DesignProfile): Promise<CappatexDesignProduct | null> {
    try {
      // Both reads settle before this worker takes another profile, including on failure.
      const [product, provider] = await Promise.all([
        readJson<ProviderProduct>(`https://api.printify.com/v1/shops/${encodeURIComponent(shopId)}/products/${encodeURIComponent(profile.printifyProductId)}.json`),
        providerVariants(profile),
      ]);
      if (!product || !provider || !Array.isArray(product.variants) || !Array.isArray(product.images) || !Array.isArray(provider.variants)) {
        readUnavailable = true;
        console.warn("cappatex_catalog_product", { profile: profile.id, issue: "read_unavailable" });
        return null;
      }
      if (product.id !== profile.printifyProductId || product.blueprint_id !== profile.blueprintId
        || product.print_provider_id !== profile.providerId || product.visible !== false) {
        console.warn("cappatex_catalog_product", { profile: profile.id, issue: "identity_or_visibility" });
        return null;
      }
      const rejected: Record<string, number> = {};
      const variants = profile.variants.flatMap(variant => {
        const matches = product.variants?.filter(item => item.id === variant.printifyVariantId || item.sku === variant.sku) || [];
        const options = provider.variants?.filter(item => item.id === variant.printifyVariantId) || [];
        const issue = matches.length !== 1 || matches[0].id !== variant.printifyVariantId || matches[0].sku !== variant.sku
          || matches[0].is_enabled !== true || matches[0].is_available !== true
          ? "variant_or_stock"
          : options.length !== 1 || options[0].options?.[profile.optionKey || "color"] !== variant.color || options[0].options?.size !== variant.size ? "options"
          : !providerPrintAreaMatches(variant.area, options[0].placeholders) ? "print_area"
          : !product.images?.some(image => image.src === variant.mockup.url && image.position === (profile.mockupPosition || variant.area.position)
            && image.variant_ids.includes(variant.printifyVariantId)) ? "photo" : null;
        if (issue) { rejected[issue] = (rejected[issue] || 0) + 1; return []; }
        const backVariants = profile.backVariants?.filter(item => item.printifyVariantId === variant.printifyVariantId
          && item.shopifyVariantId === variant.shopifyVariantId && item.sku === variant.sku);
        const candidate = backVariants?.length === 1 ? backVariants[0] : undefined;
        const back = profile.id !== SWISS_PILOT_PROFILE && candidate && candidate.area.position === "back"
          && profileGeometryIsVerified({ ...profile, variants: [candidate] }, shopId)
          && providerPrintAreaMatches(candidate.area, options[0].placeholders)
          && product.images?.some(image => image.src === candidate.mockup.url && image.position === "back"
            && image.variant_ids.includes(variant.printifyVariantId))
          ? { area: candidate.area, mockup: candidate.mockup } : undefined;
        const labels: Record<string, string> = { front: "Vorderansicht", back: "Rückansicht", "flat-lay": "Flach liegend",
          man: "Am Model", woman: "Am Model", "person-left": "Getragen · seitlich", "person-right": "Getragen · seitlich",
          hanging: "Aufgehängt", "collar-closeup": "Kragen im Detail", "size-chart": "Grössentabelle",
          "person-1-front": "Getragen · vorne", "person-1-back": "Getragen · hinten" };
        const photos = (product.images || []).filter(photo => photo.variant_ids.includes(variant.printifyVariantId))
          .flatMap(photo => {
            try {
              const url = new URL(photo.src), label = labels[url.searchParams.get("camera_label") || ""];
              return url.origin === "https://images.printify.com" && !url.username && !url.password && label ? [{ url: photo.src, label }] : [];
            } catch { return []; }
          }).slice(0, 12);
        return [{ ...variant, title: `${variant.color} / ${variant.size}`, available: true, price: null, ...(back ? { back } : {}), photos }];
      });
      if (!variants.length) console.warn("cappatex_catalog_product", { profile: profile.id, issue: "no_verified_variants", rejected });
      return variants.length ? { id: profile.id, name: profile.name, kind: profile.kind, profileVersion: profile.version,
        purchaseReady: false, blockedReason: "Für deine Gestaltung freigegeben. Verkaufspreis, Versand und Bestellablauf werden noch geprüft.",
        mockupReferenceSize: profile.mockupReferenceSize,
        optionLabel: profile.optionKey === "paper" ? "Papier" : profile.optionKey === "surface" ? "Oberfläche" : "Farbe", variants } : null;
    } catch {
      readUnavailable = true;
      console.warn("cappatex_catalog_product", { profile: profile.id, issue: "invalid_product_data" });
      return null;
    }
  }
  const result: Array<CappatexDesignProduct | null> = new Array(profiles.length).fill(null);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(3, profiles.length) }, async () => {
    while (next < profiles.length) {
      const index = next++;
      result[index] = await inspectProduct(profiles[index]);
    }
  }));
  const products = result.filter((product): product is CappatexDesignProduct => product !== null);
  if (!products.length && readUnavailable) throw new Error("catalog_unavailable");
  return products;
}

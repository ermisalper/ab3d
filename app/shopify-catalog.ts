export const SHOPIFY_COLLECTIONS = {
  ab3d: "ab3d-3d-produkte",
  cappatex: "cappatex",
  cappatexBlanks: "cappatex-selbst-gestalten",
} as const;

// Shopify Admin and Storefront matched on 10.12.2026. These product IDs are for display only.
export const CAPPATEX_FINISHED_CATALOG_EVIDENCE = {
  shopDomain: "1hagfh-b0.myshopify.com",
  productIds: [
    "gid://shopify/Product/15245710688630",
    "gid://shopify/Product/15245702201718",
    "gid://shopify/Product/15245699678582",
    "gid://shopify/Product/15244221448566",
    "gid://shopify/Product/15244208570742",
    "gid://shopify/Product/15232471171446",
  ],
} as const;

export type ShopifyMoney = {
  amount: string;
  currencyCode: string;
};

export type ShopifyCatalogVariant = {
  id: string;
  title: string;
  sku: string;
  available: boolean;
  price: number;
  /** Unmodified MoneyV2 amount for exact monetary validation; price remains the display number. */
  priceAmount: string;
  currency: string;
  size: string;
  color: string;
  selectedOptions: Array<{ name: string; value: string }>;
  image: string | null;
  imageAlt: string | null;
};

export type ShopifyCatalogProduct = {
  id: string;
  shopifyId: string;
  handle: string;
  name: string;
  category: string;
  vendor: string;
  price: number;
  currency: string;
  image: string | null;
  imageAlt: string;
  description: string;
  leadTime: string;
  badge?: string;
  colors: Array<{ name: string; value: string }>;
  sizes: string[];
  variants: ShopifyCatalogVariant[];
};

export type ShopifyCollectionCatalog = {
  id: string;
  handle: string;
  title: string;
  updatedAt: string;
  products: ShopifyCatalogProduct[];
};

type StorefrontVariant = {
  id?: string;
  title?: string;
  sku?: string | null;
  availableForSale?: boolean;
  price?: ShopifyMoney;
  selectedOptions?: Array<{ name?: string; value?: string }>;
  image?: { url?: string; altText?: string | null } | null;
};

type StorefrontProduct = {
  id?: string;
  handle?: string;
  title?: string;
  vendor?: string;
  productType?: string;
  description?: string;
  featuredImage?: { url?: string; altText?: string | null } | null;
  variants?: { nodes?: StorefrontVariant[]; pageInfo?: { hasNextPage?: boolean } };
};

type StorefrontCollectionPayload = {
  data?: {
    collection?: {
      id?: string;
      handle?: string;
      title?: string;
      updatedAt?: string;
      products?: { nodes?: StorefrontProduct[]; pageInfo?: { hasNextPage?: boolean } };
    } | null;
  };
  errors?: Array<{ message?: string }>;
};

const COLLECTION_QUERY = `#graphql
  query Ab3dCollectionCatalog($handle: String!) {
    collection(handle: $handle) {
      id
      handle
      title
      updatedAt
      products(first: 100) {
        pageInfo { hasNextPage }
        nodes {
          id
          handle
          title
          vendor
          productType
          description
          featuredImage { url altText }
          variants(first: 100) {
            pageInfo { hasNextPage }
            nodes {
              id
              title
              sku
              availableForSale
              price { amount currencyCode }
              selectedOptions { name value }
              image { url altText }
            }
          }
        }
      }
    }
  }
`;

const colorPalette: Record<string, string> = {
  black: "#232523",
  schwarz: "#232523",
  noir: "#232523",
  graphit: "#3c403d",
  white: "#f5f3ed",
  weiss: "#f5f3ed",
  creme: "#eee7dc",
  elfenbein: "#ebe5d8",
  natur: "#c9bda8",
  natural: "#c9bda8",
  sand: "#d7c8b4",
  salbei: "#9dab92",
  wald: "#798d69",
  rose: "#d8b0b8",
  flame: "#d23b2f",
  red: "#c64b3d",
  stone: "#a9a092",
};

function normalizedKey(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function colorValue(name: string) {
  return colorPalette[normalizedKey(name)] || "#d8d0c3";
}

const optionNames = {
  size: /^(gr[oö]sse|größe|size)$/i,
  color: /^(farbe|color|colour)$/i,
  paper: /^(paper|papier)$/i,
  surface: /^(surface|oberfläche|oberflaeche)$/i,
};

/** Exact, unambiguous supplier-option identity. Display fallbacks must never approve a sale. */
export function shopifyVariantOption(variant: Pick<ShopifyCatalogVariant, "selectedOptions">, key: keyof typeof optionNames) {
  const matches = variant.selectedOptions?.filter(option => optionNames[key].test(option.name)) || [];
  return matches.length === 1 && matches[0].value.length > 0 ? matches[0].value : null;
}

function cleanDescription(description = "") {
  const [summary] = description.split(/Fertigung\s*:/i);
  return summary.replace(/\s+/g, " ").trim() || "Auf Bestellung gefertigtes Designprodukt.";
}

function leadTime(description = "") {
  return description.match(/Fertigung\s*:\s*([^.]*)/i)?.[1]?.trim() || "Angabe im Checkout";
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

export function shopifyStorefrontConfig() {
  const configuredDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase();
  const domain = configuredDomain || "1hagfh-b0.myshopify.com";
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) throw new Error("invalid_shopify_domain");
  const configuredVersion = process.env.SHOPIFY_API_VERSION?.trim();
  const version = configuredVersion && /^20\d{2}-(01|04|07|10)$/.test(configuredVersion) ? configuredVersion : "2026-07";
  return { domain, version, endpoint: `https://${domain}/api/${version}/graphql.json` };
}

export function shopifyStorefrontHeaders() {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();
  if (token) headers["X-Shopify-Storefront-Access-Token"] = token;
  return headers;
}

export async function shopifyStorefrontRequest<T>(query: string, variables: Record<string, unknown>, timeoutMs = 15_000) {
  const { endpoint } = shopifyStorefrontConfig();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: shopifyStorefrontHeaders(),
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const payload = await response.json().catch(() => null) as T | null;
  if (response.status !== 200 || !payload) throw new Error(`shopify_http_${response.status}`);
  return payload;
}

function normalizeProduct(product: StorefrontProduct): ShopifyCatalogProduct | null {
  if (!product.id || !product.handle || !product.title) return null;
  const variants = (product.variants?.nodes || []).flatMap((variant): ShopifyCatalogVariant[] => {
    if (!variant.id || !variant.price || typeof variant.price.amount !== "string") return [];
    const price = Number(variant.price.amount);
    const currency = variant.price.currencyCode;
    if (!/^\d+(?:\.\d+)?$/.test(variant.price.amount) || !Number.isFinite(price)
      || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return [];
    if (variant.selectedOptions !== undefined && !Array.isArray(variant.selectedOptions)) return [];
    const selectedOptions = (variant.selectedOptions || []).flatMap(option => option && typeof option.name === "string" && typeof option.value === "string"
      ? [{ name: option.name, value: option.value }] : []);
    if (selectedOptions.length !== (variant.selectedOptions || []).length) return [];
    const size = shopifyVariantOption({ selectedOptions }, "size") || "Standard";
    const color = shopifyVariantOption({ selectedOptions }, "color") || "Standard";
    return [{
      id: variant.id,
      title: variant.title || `${size} / ${color}`,
      sku: variant.sku?.trim() || "",
      available: Boolean(variant.availableForSale),
      price,
      priceAmount: variant.price.amount,
      currency,
      size,
      color,
      selectedOptions,
      image: variant.image?.url || product.featuredImage?.url || null,
      imageAlt: variant.image?.altText || product.featuredImage?.altText || null,
    }];
  });
  if (!variants.length) return null;
  const availableVariants = variants.filter((variant) => variant.available);
  const pricedVariants = availableVariants.length ? availableVariants : variants;
  const minPrice = Math.min(...pricedVariants.map((variant) => variant.price));
  const currency = pricedVariants[0].currency;
  const colorNames = unique(variants.map((variant) => variant.color));
  return {
    id: product.handle,
    shopifyId: product.id,
    handle: product.handle,
    name: product.title,
    category: product.productType?.trim() || "3D Design",
    vendor: product.vendor?.trim() || "AB3D",
    price: minPrice,
    currency,
    image: product.featuredImage?.url || variants.find((variant) => variant.image)?.image || null,
    imageAlt: product.featuredImage?.altText || `${product.title} Produktansicht`,
    description: cleanDescription(product.description),
    leadTime: leadTime(product.description),
    colors: colorNames.map((name) => ({ name, value: colorValue(name) })),
    sizes: unique(variants.map((variant) => variant.size)),
    variants,
  };
}

export async function fetchShopifyCollection(handle: string, { requireCompleteResponse = false, timeoutMs }: { requireCompleteResponse?: boolean; timeoutMs?: number } = {}): Promise<ShopifyCollectionCatalog> {
  const payload = await shopifyStorefrontRequest<StorefrontCollectionPayload>(COLLECTION_QUERY, { handle }, timeoutMs);
  if (payload.errors?.length) throw new Error("shopify_graphql_error");
  const collection = payload.data?.collection;
  if (!collection?.id || !collection.handle || !collection.title) throw new Error("shopify_collection_missing");
  if (collection.products?.pageInfo?.hasNextPage || collection.products?.nodes?.some(product => product.variants?.pageInfo?.hasNextPage)) {
    throw new Error("shopify_catalog_incomplete");
  }
  const sourceProducts = collection.products?.nodes;
  const products = (sourceProducts || []).map(normalizeProduct).filter((product): product is ShopifyCatalogProduct => Boolean(product));
  if (requireCompleteResponse && (collection.handle !== handle || collection.products?.pageInfo?.hasNextPage !== false || !Array.isArray(sourceProducts)
    || sourceProducts.length !== products.length || sourceProducts.some((product, index) =>
      product.variants?.pageInfo?.hasNextPage !== false || product.variants.nodes?.length !== products[index].variants.length))) {
    throw new Error("shopify_catalog_incomplete");
  }
  return {
    id: collection.id,
    handle: collection.handle,
    title: collection.title,
    updatedAt: collection.updatedAt || new Date(0).toISOString(),
    products,
  };
}

/** Display only. A draft or a newly listed item must not take the place of a confirmed finished product. */
export async function fetchCappatexFinishedCollection({ timeoutMs }: { timeoutMs?: number } = {}): Promise<ShopifyCollectionCatalog> {
  const options = { requireCompleteResponse: true, timeoutMs };
  const evidence = CAPPATEX_FINISHED_CATALOG_EVIDENCE;
  const confirmed = shopifyStorefrontConfig().domain === evidence.shopDomain ? new Set<string>(evidence.productIds) : null;
  const [finished, blanks] = await Promise.all([
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex, options),
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatexBlanks, options).catch(error => {
      if (confirmed) return null;
      throw error;
    }),
  ]);
  const blankIds = new Set(blanks?.products.map(product => product.shopifyId));
  const blankHandles = new Set(blanks?.products.map(product => product.handle));
  return { ...finished, products: finished.products.filter(product =>
    (!confirmed || confirmed.has(product.shopifyId)) && !blankIds.has(product.shopifyId) && !blankHandles.has(product.handle)) };
}

const DISPLAY_TIMEOUT_MS = 5_000, DISPLAY_MEMO_MS = 5_000;
const displayReads = new Map<string, { until: number; catalog: ShopifyCollectionCatalog | null }>();

/**
 * Collection for a server-rendered page, never for checkout or prices that are charged (those read afresh).
 * One page view runs the page two or three times on the server, so without this a storefront that does not answer
 * held an empty page for 30 to 45 seconds. A short limit applies, and an answer or a timeout counts for the next
 * few seconds. Any other failure is thrown at once and read again next time.
 */
export async function fetchCollectionForPage(brand: "ab3d" | "cappatex"): Promise<ShopifyCollectionCatalog> {
  const key = `${shopifyStorefrontConfig().domain}:${brand}`, known = displayReads.get(key);
  if (known && known.until > Date.now()) {
    if (!known.catalog) throw new Error("shopify_timeout");
    return known.catalog;
  }
  const remember = (catalog: ShopifyCollectionCatalog | null) => displayReads.set(key, { until: Date.now() + DISPLAY_MEMO_MS, catalog });
  try {
    const options = { timeoutMs: DISPLAY_TIMEOUT_MS };
    const catalog = await (brand === "ab3d" ? fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d, options) : fetchCappatexFinishedCollection(options));
    remember(catalog);
    return catalog;
  } catch (error) {
    displayReads.delete(key);
    if ((error as { name?: unknown } | null)?.name === "TimeoutError") remember(null);
    throw error;
  }
}

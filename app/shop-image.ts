// Bildvarianten für Shopify-Produktbilder (nur Darstellung).
// Das Shopify-CDN liefert über den Parameter `width` verkleinerte Fassungen derselben Datei.
// Andere Quellen bleiben unverändert: keine srcset-Angabe, das Originalbild wird wie bisher geladen.
export const SHOPIFY_IMAGE_WIDTHS = [320, 480, 640, 800, 1200] as const;

export const PRODUCT_IMAGE_SIZES = {
  grid: "(max-width: 440px) 100vw, (max-width: 1000px) 50vw, 25vw",
  detail: "(max-width: 760px) 100vw, 50vw",
  thumb: "96px",
} as const;

export type ProductImageContext = keyof typeof PRODUCT_IMAGE_SIZES;

function shopifyImageUrl(src: string | null | undefined): URL | null {
  if (typeof src !== "string" || !src) return null;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.hostname === "cdn.shopify.com" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function shopifyImageSrcSet(src: string | null | undefined): string | undefined {
  const base = shopifyImageUrl(src);
  if (!base) return undefined;
  return SHOPIFY_IMAGE_WIDTHS.map((width) => {
    const variant = new URL(base.href);
    variant.searchParams.set("width", String(width));
    return `${variant.href} ${width}w`;
  }).join(", ");
}

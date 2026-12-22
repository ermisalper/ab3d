import { BRANDS, brandIdForHost, type BrandId } from "./brand";

/**
 * Vorbereitung für zwei eigene Domains auf derselben Codebasis.
 *
 * Solange in `BRANDS[*].hosts` keine Domain eingetragen ist, ändert diese Logik
 * nichts: Alle Anfragen laufen unverändert über die bisherige gemeinsame Adresse.
 *
 * Sobald CAPPATEX eine eigene Domain hat:
 *  - `cappatex-domain/xyz`        → intern `/cappatex/xyz` (Rewrite, URL bleibt kurz)
 *  - `cappatex-domain/cappatex/x` → Redirect auf `cappatex-domain/x` (eine kanonische URL)
 *  - `ab3d-domain/cappatex/x`     → Redirect auf `cappatex-domain/x`
 * Gemeinsame technische Pfade (API, Konto, Recht, Login, Dateien) werden nie umgeschrieben.
 */

/** Bisherige gemeinsame Adresse (OpenAI Sites). Bleibt gültig, solange keine eigenen Domains bestehen. */
export const SHARED_ORIGIN = "https://ab3d-swiss-design.berk-ermis.chatgpt.site";

const CAPPATEX_PREFIX = "/cappatex";

/** Pfade, die beide Marken gemeinsam nutzen und nie markenspezifisch umgeschrieben werden. */
const SHARED_PREFIXES = [
  "/api/", "/konto", "/signin-with-chatgpt", "/signout-with-chatgpt", "/callback", "/signout", "/_next/", "/assets/", "/fonts/",
  "/models/", "/products/", "/creations/", "/robots.txt", "/sitemap.xml", "/__vinext",
] as const;

/** Statische Dateien (Bilder, Schriften, Modelle …) nie umschreiben. */
const FILE_EXTENSION = /\.[a-z0-9]{2,5}$/i;

export function isSharedPath(pathname: string): boolean {
  if (FILE_EXTENSION.test(pathname)) return true;
  return SHARED_PREFIXES.some((prefix) => prefix.endsWith("/") || prefix.includes(".")
    ? pathname.startsWith(prefix)
    : pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Öffentliche Basis-URL einer Marke: eigene Domain, sonst die gemeinsame Adresse. */
export function brandOrigin(brand: BrandId): string {
  const host = BRANDS[brand].hosts[0];
  return host ? `https://${host}` : SHARED_ORIGIN;
}

/**
 * Öffentliche URL für einen internen Pfad der Marke.
 * Interne CAPPATEX-Seiten beginnen mit `/cappatex`; auf eigener Domain entfällt das Präfix.
 * Dateien (Logo, Vorschaubild, Mockups unter public/cappatex/) behalten ihren Pfad, wie in resolveBrandRouting.
 */
export function brandUrl(brand: BrandId, internalPath: string): string {
  const path = internalPath.startsWith("/") ? internalPath : `/${internalPath}`;
  if (brand === "cappatex" && BRANDS.cappatex.hosts.length && !FILE_EXTENSION.test(path)
    && (path === CAPPATEX_PREFIX || path.startsWith(`${CAPPATEX_PREFIX}/`))) {
    const stripped = path.slice(CAPPATEX_PREFIX.length) || "/";
    return `${brandOrigin("cappatex")}${stripped === "/" ? "" : stripped}`;
  }
  return `${brandOrigin(brand)}${path === "/" ? "" : path}`;
}

export type BrandRoutingDecision =
  | { type: "next" }
  | { type: "rewrite"; pathname: string }
  | { type: "redirect"; location: string; status: 308 };

/** Entscheidet je Anfrage, ob umgeschrieben, umgeleitet oder normal weitergereicht wird. */
export function resolveBrandRouting(host: string | null | undefined, pathname: string, search = ""): BrandRoutingDecision {
  const hostBrand = brandIdForHost(host);
  if (!hostBrand) return { type: "next" };
  // Files are served exactly as requested on every brand domain. Brand files live in public/cappatex/
  // (social image, mockups); redirecting them would turn /cappatex/og.png into the AB3D /og.png.
  if (FILE_EXTENSION.test(pathname)) return { type: "next" };
  const isCappatexPath = pathname === CAPPATEX_PREFIX || pathname.startsWith(`${CAPPATEX_PREFIX}/`);

  if (hostBrand === "cappatex") {
    if (isCappatexPath) {
      const stripped = pathname.slice(CAPPATEX_PREFIX.length) || "/";
      return { type: "redirect", location: `${brandOrigin("cappatex")}${stripped}${search}`, status: 308 };
    }
    if (isSharedPath(pathname)) return { type: "next" };
    return { type: "rewrite", pathname: pathname === "/" ? CAPPATEX_PREFIX : `${CAPPATEX_PREFIX}${pathname}` };
  }

  // AB3D-Domain: CAPPATEX-Seiten gehören auf die CAPPATEX-Domain, sofern diese existiert.
  if (isCappatexPath && BRANDS.cappatex.hosts.length) {
    return { type: "redirect", location: `${brandUrl("cappatex", pathname)}${search}`, status: 308 };
  }
  return { type: "next" };
}

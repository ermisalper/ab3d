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
 *  - `cappatex-domain/konto`      → intern `/cappatex/konto` (eigene Kontoansicht, gleiche Daten)
 * Gemeinsame technische Pfade (API, Plattform-Anmeldung, Dateien) werden nie umgeschrieben.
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
  | { type: "redirect"; location: string; status: 307 | 308 };

/**
 * Start nur mit CAPPATEX (Entscheid des Betreibers vom 27.12.2026). AB3D bleibt vollständig im Code und unter seinen
 * direkten Adressen erreichbar, wird aber nicht mehr angeboten: Die gemeinsame Startadresse führt zu CAPPATEX, und
 * Suchmaschinen bekommen nur CAPPATEX. `AB3D_PUBLIC_ENABLED=true` stellt den bisherigen Zustand wieder her.
 */
export function ab3dPaused(value: string | undefined = process.env.AB3D_PUBLIC_ENABLED): boolean {
  return value !== "true";
}

/** Entscheidet je Anfrage, ob umgeschrieben, umgeleitet oder normal weitergereicht wird. */
export function resolveBrandRouting(host: string | null | undefined, pathname: string, search = "", paused = false): BrandRoutingDecision {
  const hostBrand = brandIdForHost(host);
  // Relative target and a temporary status: nothing is cached for good, and it works on every preview address.
  if (!hostBrand && paused && pathname === "/") return { type: "redirect", location: `${CAPPATEX_PREFIX}${search}`, status: 307 };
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
    if (pathname === "/konto") return { type: "rewrite", pathname: `${CAPPATEX_PREFIX}/konto` };
    if (isSharedPath(pathname)) return { type: "next" };
    return { type: "rewrite", pathname: pathname === "/" ? CAPPATEX_PREFIX : `${CAPPATEX_PREFIX}${pathname}` };
  }

  // AB3D-Domain: CAPPATEX-Seiten gehören auf die CAPPATEX-Domain, sofern diese existiert.
  if (isCappatexPath && BRANDS.cappatex.hosts.length) {
    return { type: "redirect", location: `${brandUrl("cappatex", pathname)}${search}`, status: 308 };
  }
  return { type: "next" };
}

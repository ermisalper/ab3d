import type { BrandId } from "./brand";
import { brandUrl } from "./brand-routing";

/** Shared account/credit contract stays with AB3D; it does not change with the login brand. */
export const ACCOUNT_LEGAL_BRAND: BrandId = "ab3d";
export function legalLinks(brand: BrandId) {
  const base = brand === "cappatex" ? "/cappatex/recht" : "/recht";
  return {
    terms: brandUrl(brand, `${base}/agb`),
    privacy: brandUrl(brand, `${base}/datenschutz`),
    imprint: brandUrl(brand, `${base}/impressum`),
    tokenTerms: brandUrl(brand, `${base}/tokenpakete`),
  };
}
export function legalCartAttributes(brand: BrandId) {
  const links = legalLinks(brand);
  return [{ key: "LEGAL_TERMS_URL", value: links.terms }, { key: "LEGAL_PRIVACY_URL", value: links.privacy }];
}

import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { brandIdForHost, type BrandId } from "./brand";
import { ab3dPaused, brandUrl } from "./brand-routing";

/** Öffentliche AB3D-Seiten, die während der Pause nicht in Suchmaschinen gehören. */
const PAUSED_AB3D_PAGES = ["/studio", "/modelle", "/galerie", "/werke", "/sammlung", "/kontakt", "/recht"];

/**
 * Robots je Marke (F09). Ohne eingetragene Markendomain (heute) unverändert: gemeinsame Adresse, Sitemap von AB3D.
 * Auf einer eigenen Markendomain verweist die Datei nur auf die Sitemap dieser Marke.
 */
export function brandRobots(hostBrand: BrandId | null, paused = false): MetadataRoute.Robots {
  const onlyCappatex = !hostBrand && paused;
  return {
    rules: {
      userAgent: "*",
      allow: hostBrand ? ["/", "/recht/"] : onlyCappatex ? ["/", "/cappatex"] : ["/", "/cappatex", "/recht/"],
      disallow: onlyCappatex ? ["/api/", "/konto", ...PAUSED_AB3D_PAGES] : ["/api/", "/konto"],
    },
    sitemap: brandUrl(hostBrand ?? "ab3d", "/sitemap.xml"),
  };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  return brandRobots(brandIdForHost((await headers()).get("host")), ab3dPaused());
}

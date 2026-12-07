import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { brandIdForHost, type BrandId } from "./brand";
import { brandUrl } from "./brand-routing";

/**
 * Robots je Marke (F09). Ohne eingetragene Markendomain (heute) unverändert: gemeinsame Adresse, Sitemap von AB3D.
 * Auf einer eigenen Markendomain verweist die Datei nur auf die Sitemap dieser Marke.
 */
export function brandRobots(hostBrand: BrandId | null): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: hostBrand ? ["/", "/recht/"] : ["/", "/cappatex", "/recht/"],
      disallow: ["/api/", "/konto"],
    },
    sitemap: brandUrl(hostBrand ?? "ab3d", "/sitemap.xml"),
  };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  return brandRobots(brandIdForHost((await headers()).get("host")));
}

import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { brandIdForHost, type BrandId } from "./brand";
import { ab3dPaused, brandUrl } from "./brand-routing";

// URLs kommen aus der zentralen Markenkonfiguration: heute die gemeinsame Adresse,
// später automatisch die jeweilige eigene Domain (siehe app/brand.ts).
const legalRoutes = ["/recht", "/recht/impressum", "/recht/datenschutz", "/recht/agb", "/recht/versand-rueckgabe", "/recht/ki-produktsicherheit", "/recht/tokenpakete"];

/**
 * Einträge je Marke (F09). Auf einer eigenen, in app/brand.ts bestätigten Markendomain nur die eigene Marke;
 * auf der gemeinsamen Adresse (heute immer, da keine Domain eingetragen ist) beide Marken wie bisher.
 */
export function brandSitemap(hostBrand: BrandId | null, now = new Date(), paused = false): MetadataRoute.Sitemap {
  const ab3d: MetadataRoute.Sitemap = [
    { url: brandUrl("ab3d", "/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: brandUrl("ab3d", "/studio"), changeFrequency: "weekly", priority: 0.8 },
    { url: brandUrl("ab3d", "/kontakt"), changeFrequency: "monthly", priority: 0.5 },
    ...legalRoutes.map((route) => ({ url: brandUrl("ab3d", route), lastModified: now, changeFrequency: "monthly" as const, priority: route === "/recht" ? 0.5 : 0.4 })),
  ];
  const cappatex: MetadataRoute.Sitemap = [
    { url: brandUrl("cappatex", "/cappatex"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: brandUrl("cappatex", "/cappatex/kontakt"), changeFrequency: "monthly", priority: 0.5 },
    ...legalRoutes.map((route) => ({ url: brandUrl("cappatex", `/cappatex${route}`), lastModified: now, changeFrequency: "monthly" as const, priority: route === "/recht" ? 0.5 : 0.4 })),
  ];
  return hostBrand === "ab3d" ? ab3d : hostBrand === "cappatex" || paused ? cappatex : [...ab3d, ...cappatex];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return brandSitemap(brandIdForHost((await headers()).get("host")), new Date(), ab3dPaused());
}

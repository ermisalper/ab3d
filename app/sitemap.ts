import type { MetadataRoute } from "next";
import { brandUrl } from "./brand-routing";

// URLs kommen aus der zentralen Markenkonfiguration: heute die gemeinsame Adresse,
// später automatisch die jeweilige eigene Domain (siehe app/brand.ts).
export default function sitemap(): MetadataRoute.Sitemap {
  const legalRoutes = ["/recht", "/recht/impressum", "/recht/datenschutz", "/recht/agb", "/recht/versand-rueckgabe", "/recht/ki-produktsicherheit", "/recht/tokenpakete"];
  return [
    { url: brandUrl("ab3d", "/"), lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: brandUrl("ab3d", "/studio"), changeFrequency: "weekly", priority: 0.8 },
    { url: brandUrl("cappatex", "/cappatex"), lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: brandUrl("ab3d", "/kontakt"), changeFrequency: "monthly", priority: 0.5 },
    { url: brandUrl("cappatex", "/cappatex/kontakt"), changeFrequency: "monthly", priority: 0.5 },
    ...legalRoutes.map((route) => ({ url: brandUrl("ab3d", route), lastModified: new Date(), changeFrequency: "monthly" as const, priority: route === "/recht" ? 0.5 : 0.4 })),
    ...legalRoutes.map((route) => ({ url: brandUrl("cappatex", `/cappatex${route}`), lastModified: new Date(), changeFrequency: "monthly" as const, priority: route === "/recht" ? 0.5 : 0.4 })),
  ];
}

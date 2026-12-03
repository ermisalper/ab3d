import type { MetadataRoute } from "next";
import { brandUrl } from "./brand-routing";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/cappatex", "/recht/"],
      disallow: ["/api/", "/konto"],
    },
    sitemap: brandUrl("ab3d", "/sitemap.xml"),
  };
}

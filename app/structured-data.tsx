import { BRANDS, type BrandId } from "./brand";
import { brandUrl } from "./brand-routing";

/**
 * schema.org data for search engines, built only from confirmed brand facts in app/brand.ts.
 * Deliberately no address, legal entity, prices or ratings: those are not confirmed yet (see docs/NEXT-MANUAL-STEPS.md).
 */
export function brandStructuredData(brand: BrandId) {
  const b = BRANDS[brand], home = brandUrl(brand, b.homePath);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${home}#organization`, name: b.name, url: home, logo: brandUrl(brand, b.favicon), description: b.description },
      { "@type": "WebSite", "@id": `${home}#website`, name: b.name, url: home, inLanguage: "de-CH", publisher: { "@id": `${home}#organization` } },
    ],
  };
}

export default function StructuredData({ brand }: { brand: BrandId }) {
  // JSON.stringify output is safe inside <script> once "<" is escaped.
  const json = JSON.stringify(brandStructuredData(brand)).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

import type { Metadata, Viewport } from "next";
import { BRANDS } from "../brand";
import { brandOrigin } from "../brand-routing";
import { brandIconDataUri } from "../brand-icons";

const brand = BRANDS.cappatex;

// Eigener Markenauftritt: Titel, Favicon und Vorschaubilder ohne AB3D-Bezug.
export const metadata: Metadata = {
  metadataBase: new URL(brandOrigin("cappatex")),
  title: `${brand.name} – Gestalte dein eigenes Motiv`,
  description: brand.description,
  applicationName: brand.name,
  icons: { icon: brandIconDataUri("cappatex"), shortcut: brandIconDataUri("cappatex") },
  openGraph: {
    siteName: brand.name,
    title: `${brand.name} – ${brand.claim}`,
    description: brand.description,
    images: [{ url: brand.ogImage, width: 1200, height: 630, alt: `${brand.name} – eigenes Motiv auf Kleidung und Postern` }],
    locale: "de_CH",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: `${brand.name} – ${brand.claim}`, description: brand.description, images: [brand.ogImage] },
};

export const viewport: Viewport = { themeColor: brand.themeColor };

export default function CappatexLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="brand-scope brand-cappatex" data-brand="cappatex">{children}</div>;
}

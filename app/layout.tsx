import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./ui-refresh.css";
import "./contact.css";
import "./cappatex/studio.css";
import "./token-shop.css";
import "./ab3d-operations.css";
import "./production-inquiry.css";
import "./brand-system.css";
import "./ab3d-home.css";
import "./cappatex/cappatex-home.css";
import "./login/login.css";
import { BRANDS } from "./brand";
import { brandOrigin } from "./brand-routing";
import { brandIconDataUri } from "./brand-icons";
import { SignInProvider } from "./sign-in-context";
import { signInMode } from "./sign-in-mode";

export const metadata: Metadata = {
  metadataBase: new URL(brandOrigin("ab3d")),
  title: "AB3D Swiss | Individuelle 3D-Objekte – gestaltet mit KI, gefertigt in der Schweiz",
  description: BRANDS.ab3d.description,
  applicationName: BRANDS.ab3d.name,
  icons: { icon: brandIconDataUri("ab3d"), shortcut: brandIconDataUri("ab3d") },
  openGraph: {
    siteName: BRANDS.ab3d.name,
    title: `${BRANDS.ab3d.name} | ${BRANDS.ab3d.claim}`,
    description: BRANDS.ab3d.description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "AB3D Swiss – individuelle 3D-Objekte" }],
    locale: "de_CH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRANDS.ab3d.name} | ${BRANDS.ab3d.claim}`,
    description: BRANDS.ab3d.description,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = { themeColor: BRANDS.ab3d.themeColor };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de-CH"><head><link rel="preload" href="/fonts/inter-latin-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head><body className="brand-scope brand-ab3d"><a className="skip-link" href="#main-content">Direkt zum Inhalt</a><SignInProvider mode={signInMode()}>{children}</SignInProvider></body></html>;
}

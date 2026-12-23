"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { brandIdForPath, type BrandId } from "./brand";
import { LEGACY_SIGN_IN_PATH } from "./sign-in-link";
import SiteHeader from "./site-header";

const WAYS: Record<BrandId, ReadonlyArray<readonly [string, string, string]>> = {
  ab3d: [
    ["Zur Startseite", "/", "Alles über AB3D auf einen Blick."],
    ["Kollektion ansehen", "/#kollektion", "Fertige Objekte zum Bestellen."],
    ["3D-Studio öffnen", "/studio", "Eigenes Objekt gestalten."],
    ["Kontakt", "/kontakt", "Frag direkt nach, wenn du etwas suchst."],
  ],
  cappatex: [
    ["Zur Startseite", "/cappatex", "Alles über CAPPATEX auf einen Blick."],
    ["Motiv gestalten", "/cappatex#studio", "Eigenes Motiv auf Kleidung bringen."],
    ["Designgalerie", "/cappatex/designs", "Ideen und fertige Motive ansehen."],
    ["Kontakt", "/cappatex/kontakt", "Frag direkt nach, wenn du etwas suchst."],
  ],
};

export default function NotFoundView({ hostBrand }: { hostBrand: BrandId | null }) {
  const pathname = usePathname() || "";
  // The platform sign-in is missing in a local preview. Its address names no brand, only the way back does.
  const returnTo = useSearchParams()?.get("return_to") || "";
  const brand: BrandId = hostBrand ?? brandIdForPath(pathname === LEGACY_SIGN_IN_PATH ? returnTo.split(/[?#]/)[0] : pathname);
  const page = <div className={`not-found-page not-found-${brand}`}>
    <SiteHeader area={brand === "cappatex" ? "cappatex" : "objects"} />
    <main id="main-content" className="not-found-main">
      <p className="eyebrow">Fehler 404</p>
      <h1>Diese Seite gibt es nicht.</h1>
      <p className="not-found-lead">Vielleicht hat sich die Adresse geändert oder es steckt ein Tippfehler darin. Hier geht es weiter:</p>
      <ul className="not-found-ways">
        {WAYS[brand].map(([label, href, hint]) => <li key={href}><Link href={href}><strong>{label}</strong><span>{hint}</span></Link></li>)}
      </ul>
    </main>
  </div>;
  // The root not-found renders outside the CAPPATEX layout, so it adds the brand frame itself.
  return brand === "cappatex" ? <div className="brand-scope brand-cappatex" data-brand="cappatex">{page}</div> : page;
}

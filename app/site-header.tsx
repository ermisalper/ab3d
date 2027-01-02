"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { usePathname } from "next/navigation";
import { contactPageHref } from "./contact-details";
import BrandLogo from "./brand-logo";
import { BRANDS } from "./brand";
import { useSignIn } from "./sign-in-context";
import { AB3D_SHIPPING_ESTIMATE } from "./shop-shipping-estimate";

type SiteHeaderProps = {
  area: "objects" | "cappatex";
  userName?: string | null;
  cartCount?: number;
  onCartOpen?: () => void;
};

const objectLinks = [
  ["Shop", "/#kollektion"],
  ["3D-Studio", "/studio"],
  ["Materialien", "/#materialien"],
  ["Modellgalerie", "/modelle"],
  ["Meine Modelle", "/sammlung"],
  ["Tokens & Abos", "/#preise"],
] as const;

const cappatexLinks = [
  ["Motiv gestalten", "/cappatex#studio"],
  ["Designgalerie", "/cappatex/designs"],
  ["Meine Motive", "/cappatex/sammlung"],
  ["Meine Gestaltungen", "/cappatex/gestaltungen"],
  ["So funktioniert es", "/cappatex#ablauf"],
  ["FAQ", "/cappatex#faq"],
] as const;

export default function SiteHeader({ area, userName, cartCount = 0, onCartOpen }: SiteHeaderProps) {
  const { signInHref } = useSignIn();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const keepStudioOpen = pathname === "/" || pathname === "/cappatex";
  const current = (href: string) => !href.includes("#") && href === pathname ? "page" as const : undefined;
  const isObjects = area === "objects";
  const links = isObjects ? objectLinks : cappatexLinks;
  // An e-mail code account has no name, only its address. The address is too long and too private for the header.
  const shortName = userName && !userName.includes("@") ? userName.split(" ")[0] : "";
  // After signing in, a CAPPATEX visitor comes back to the studio; the account itself is one click further.
  // null: this host offers no sign-in yet, so neither the header nor the menu shows one.
  const accountHref = userName ? isObjects ? "/konto" : "/cappatex/konto" : isObjects ? signInHref("/konto", "ab3d") : signInHref("/cappatex#studio", "cappatex");
  // The open mobile menu lies over the page. Escape closes it and returns to its button if the focus was inside it.
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const inside = menu.current?.contains(document.activeElement) ?? false;
      setMenuOpen(false);
      if (inside) menuButton.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);
  // Tab past the last entry would focus page content hidden under the open menu: the menu closes as soon as the focus
  // moves to an element outside it. Its own button toggles it itself; a window losing the focus keeps it open.
  const leaveMenu = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next && !event.currentTarget.contains(next) && next !== menuButton.current) setMenuOpen(false);
  };

  return (
    <>
      <div className={`announcement ${isObjects ? "" : "cappatex-announcement"}`} role="region" aria-label="Hinweise">
        {isObjects ? (
          <><span>Swiss made</span><b>Kostenloser Versand ab CHF {AB3D_SHIPPING_ESTIMATE.freeFromSubtotalCents / 100}</b><span>Auf Bestellung gefertigt</span></>
        ) : (
          <><span>Einzeln für dich gedruckt</span><b>Dein Motiv. Dein Produkt.</b><span>Gestalten mit KI</span></>
        )}
      </div>
      <header className={`site-header ${isObjects ? "" : "cappatex-site-header"}`}>
        <div className="nav-shell">
          <Link className="brand" href={isObjects ? "/#top" : "/cappatex"} aria-label={`${isObjects ? BRANDS.ab3d.name : BRANDS.cappatex.name} Startseite`}>
            <BrandLogo brand={isObjects ? "ab3d" : "cappatex"} />
          </Link>

          <div className="nav-actions">
            <a className="header-contact-link" href={contactPageHref(area)} aria-current={current(contactPageHref(area))}
              target={keepStudioOpen ? "_blank" : undefined} rel={keepStudioOpen ? "noopener noreferrer" : undefined}
              aria-label={keepStudioOpen ? "Kontakt (neuer Tab, dein Studio bleibt geöffnet)" : undefined}
              title={keepStudioOpen ? "Öffnet einen neuen Tab. Dein Studio bleibt hier geöffnet." : undefined}
              onClick={() => setMenuOpen(false)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 11.5a8 8 0 0 1-8 8H5l-3 2v-7a8 8 0 1 1 18-3Z" /><path d="M7 10h8m-8 4h5" /></svg>
              <span>Kontakt{keepStudioOpen && <span aria-hidden="true"> ↗</span>}</span>
            </a>
            {accountHref && <Link className="account-button" href={accountHref}>
              <i aria-hidden="true" /> <span>{userName ? shortName || "Konto" : "Anmelden"}</span>
            </Link>}
            {isObjects && onCartOpen && (
              <button className="cart-button" onClick={onCartOpen} aria-label={`Warenkorb, ${cartCount} Artikel`}>
                <span className="cart-label">Warenkorb</span>{" "}<b>{cartCount}</b>
              </button>
            )}
            <button
              ref={menuButton}
              className="header-menu-button"
              type="button"
              aria-label={menuOpen ? "Menü schliessen" : "Menü öffnen"}
              aria-expanded={menuOpen}
              aria-controls="mobile-site-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <i /><i />
            </button>
          </div>
        </div>

        <div className="section-nav">
          <nav aria-label={isObjects ? "3D-Shop Navigation" : "CAPPATEX Navigation"}>
            {links.map(([label, href]) => <Link key={href} href={href} aria-current={current(href)}>{label}</Link>)}
          </nav>
          <span>{isObjects ? "Entworfen & gefertigt in Zürich" : "KI-Motiv · Print on Demand"}</span>
        </div>

        <div id="mobile-site-navigation" ref={menu} className={`mobile-site-navigation ${menuOpen ? "open" : ""}`} onBlur={leaveMenu}>
          <nav className="mobile-section-links" aria-label="Seitennavigation mobil">
            {links.map(([label, href]) => <Link key={href} href={href} aria-current={current(href)} onClick={() => setMenuOpen(false)}>{label}<span aria-hidden="true">↗</span></Link>)}
          </nav>
          {accountHref && <Link className="mobile-account-link" href={accountHref} onClick={() => setMenuOpen(false)}>
            {userName ? shortName ? `Konto von ${shortName}` : "Mein Konto" : isObjects ? "Anmelden & 3D-Modelle speichern" : "Anmelden & Motive speichern"}
          </Link>}
        </div>
      </header>
    </>
  );
}

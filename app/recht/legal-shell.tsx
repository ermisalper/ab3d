import Link from "next/link";
import SiteHeader from "../site-header";
import BrandLogo from "../brand-logo";
import type { BrandId } from "../brand";

export type LegalPageProps = { brand?: BrandId };

const legalPages = [
  ["Übersicht", ""],
  ["Impressum", "/impressum"],
  ["Datenschutz", "/datenschutz"],
  ["AGB", "/agb"],
  ["Versand & Rückgabe", "/versand-rueckgabe"],
  ["KI & Produktsicherheit", "/ki-produktsicherheit"],
  ["Tokenpakete", "/tokenpakete"],
] as const;

/** Base path of the legal center per brand. The texts are shared; only the brand frame differs. */
export const legalBase = (brand: BrandId = "ab3d") => brand === "cappatex" ? "/cappatex/recht" : "/recht";

export default function LegalShell({
  title,
  intro,
  brand = "ab3d",
  children,
}: {
  title: string;
  intro: string;
  brand?: BrandId;
  children: React.ReactNode;
}) {
  const base = legalBase(brand);
  const cappatex = brand === "cappatex";
  const legalLinks = legalPages.map(([label, path]) => [label, `${base}${path}`] as const);
  return (
    <main id="main-content" className={`legal-page${cappatex ? " cappatex-page" : ""}`}>
      <SiteHeader area={cappatex ? "cappatex" : "objects"} />
      <header className="legal-hero">
        <div>
          <p className="eyebrow">{cappatex ? "CAPPATEX" : "AB3D"} Rechtscenter</p>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <aside className="legal-draft-notice" role="note">
          <b>Entwurf für die private Vorbereitungsphase</b>
          <p>Vor der öffentlichen Freigabe müssen Betreibername, Rechtsform, vollständige Adresse und gegebenenfalls UID/MWST-Nummer bestätigt werden.</p>
        </aside>
      </header>

      <div className="legal-layout">
        <nav className="legal-nav" aria-label="Rechtliche Informationen">
          {legalLinks.map(([label, href]) => <Link key={href} href={href}>{label}<span aria-hidden="true">→</span></Link>)}
        </nav>
        <article className="legal-content">{children}</article>
      </div>

      <footer className="legal-footer">
        <div className="footer-brand"><Link className="legal-footer-logo" href={cappatex ? "/cappatex" : "/"} aria-label={cappatex ? "CAPPATEX Startseite" : "AB3D Swiss Startseite"}><BrandLogo brand={brand} /></Link>
          <p>{cappatex ? "Dein Motiv auf Kleidung und Postern – einzeln für dich gedruckt." : "Schweizer 3D-Design und personalisierte Produkte."}</p></div>
        <div><b>Rechtliches</b>{legalLinks.slice(1, 4).map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</div>
        <div><b>Service</b><Link href={cappatex ? "/cappatex/kontakt" : "/kontakt"}>Kontakt</Link>{legalLinks.slice(4).map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}<a href="mailto:cappatex@gmail.com">cappatex@gmail.com</a></div>
        <small>© 2026 {cappatex ? "CAPPATEX" : "AB3D"} · Stand 15. August 2026 · Rechtsentwurf, noch nicht öffentlich freigegeben</small>
      </footer>
    </main>
  );
}

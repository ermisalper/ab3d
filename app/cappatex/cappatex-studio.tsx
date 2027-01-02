"use client";
/* Lokale, geprüfte Mockup-Dateien; kein next/image-Loader im Worker. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type FormEvent } from "react";
import BrandLogo from "../brand-logo";
import Link from "next/link";
import SiteHeader from "../site-header";
import CappatexDesigner from "./cappatex-designer";
import type { ShopifyCatalogProduct } from "../shopify-catalog";
import FinishedCollection from "./finished-collection";

const mockup = (hash: string) => `/cappatex/mockups/${hash}.jpg`;
const heroShirt = mockup("7538270b71ee463b51e5c0c88f32fd3b8c3a6b44ca400f7d83a0b562911aa5db");

// Nur Produktarten, für die geprüfte Blanko-Mockups vorliegen; Bestellbarkeit entscheidet das Studio.
const productTypes = [
  { name: "T-Shirt", note: "Klassisch, unisex", image: mockup("d7885bf4c8cde159f9ceb0d8281445858198c8a9f1e73db8164717497762e342") },
  { name: "Tanktop", note: "Leicht für den Sommer", image: mockup("a2005af40be7bfb66085adc8a217c339a7189a90966b7c978f41c633b554676d") },
  { name: "Langarmshirt", note: "Für jede Saison", image: mockup("7465175797289c8e4deb0272adff2c32e8c0e89af8e2c8a3b85540562bbb1b2c") },
  { name: "Poster", note: "Hochformat für deine Wand", image: mockup("2c67e124eb86687caf863ddd3792902b9407d3c6547e8d5b1e9919708d653134") },
] as const;

const heroPrints = [
  { id: "alpine", label: "Alpine Bloom", mark: "✦", lineOne: "ALPINE", lineTwo: "BLOOM" },
  { id: "orbit", label: "Orbit 03", mark: "●", lineOne: "ORBIT", lineTwo: "03" },
  { id: "wild", label: "Wild Lines", mark: "≈", lineOne: "WILD", lineTwo: "LINES" },
  { id: "cappatex", label: "CAPPATEX Studio", mark: "C", lineOne: "CAPPA", lineTwo: "TEX" },
] as const;


/** `startRange`: nur das T-Shirt, ohne Produktarten und fertige Kollektion (start-range.ts). `finishedProducts: null` = fertige Kollektion nicht erreichbar (Ladefehler), `[]` = gerade kein fertiger Artikel sichtbar. */
export default function CappatexStudio({ userName, finishedProducts, startRange }: { userName?: string | null; finishedProducts: ShopifyCatalogProduct[] | null; startRange: boolean }) {
  const [heroPrintIndex, setHeroPrintIndex] = useState(0);
  const [heroPressActive, setHeroPressActive] = useState(false);
  const heroPrintTimer = useRef<number | null>(null);
  useEffect(() => () => { if (heroPrintTimer.current !== null) window.clearTimeout(heroPrintTimer.current); }, []);
  const pressNextHeroDesign = () => {
    if (heroPressActive) return;
    setHeroPressActive(true);
    heroPrintTimer.current = window.setTimeout(() => {
      setHeroPrintIndex(current => (current + 1) % heroPrints.length);
      heroPrintTimer.current = null;
    }, 310);
  };
  const [heroPrompt, setHeroPrompt] = useState("");
  const openStudio = (detail: { prompt?: string; source?: "prompt" | "upload" }) => {
    window.dispatchEvent(new CustomEvent("cappatex:start", { detail }));
    document.getElementById("studio")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  const startDesign = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    openStudio({ prompt: heroPrompt, source: "prompt" });
  };
  return (
    <main className="cappatex-page" id="main-content">
      <SiteHeader area="cappatex" userName={userName} />

      <section className="cx-hero" aria-labelledby="cx-hero-title">
        <div className="cx-hero-copy">
          <p className="cx-kicker">Einzeln für dich gedruckt</p>
          <h1 id="cx-hero-title">Dein Motiv.<br /><em>Dein Style.</em></h1>
          <p className="cx-lead">Beschreibe deine Idee oder lade ein Bild hoch. Wir drucken es für dich.</p>
          <form className="cx-prompt" onSubmit={startDesign}>
            <label htmlFor="cx-hero-prompt" className="sr-only">Beschreibe dein Motiv</label>
            <input id="cx-hero-prompt" name="prompt" value={heroPrompt} maxLength={500} onChange={(event) => setHeroPrompt(event.target.value)} placeholder="Beschreibe dein Motiv …" autoComplete="off" />
            <button type="submit" className="cx-prompt-submit">Gestalten<span aria-hidden="true">→</span></button>
          </form>
          <div className="cx-hero-links">
            <button type="button" className="cx-link-button" onClick={() => openStudio({ source: "upload" })}>Eigenes Bild verwenden</button>
            <Link href="/cappatex/designs">Designgalerie<span aria-hidden="true">{"\u00a0"}↗</span></Link>
            <Link href="/cappatex/sammlung">Meine Motive<span aria-hidden="true">{"\u00a0"}↗</span></Link>
          </div>
        </div>
        <div className="cx-hero-media">
          <button
            type="button"
            className={`cx-visual ${heroPressActive ? "is-pressing" : ""}`}
            onClick={pressNextHeroDesign}
            onAnimationEnd={(event) => {
              if (event.animationName === "cxPressCycle") setHeroPressActive(false);
            }}
            aria-label={`${heroPrints[heroPrintIndex].lineOne} ${heroPrints[heroPrintIndex].lineTwo} ${String(heroPrintIndex + 1).padStart(2, "0")} / ${String(heroPrints.length).padStart(2, "0")} ${heroPressActive ? "Wird gedruckt …" : "Klicken & neu bedrucken"} – T-Shirt bedrucken. Aktuelles Motiv: ${heroPrints[heroPrintIndex].label}. Klicken für das nächste Design.`}
          >
            <span className="cx-shirt" aria-hidden="true">
              <img src={heroShirt} alt="" width="1200" height="1200" fetchPriority="high" />
              <span className={`cx-print print-${heroPrints[heroPrintIndex].id}`}>
                <i>{heroPrints[heroPrintIndex].mark}</i>{" "}
                <b>{heroPrints[heroPrintIndex].lineOne}</b>{" "}
                <strong>{heroPrints[heroPrintIndex].lineTwo}</strong>
              </span>
            </span>{" "}
            <span className="cx-visual-chip">
              <i>{String(heroPrintIndex + 1).padStart(2, "0")} / {String(heroPrints.length).padStart(2, "0")}</i>{" "}
              <b>{heroPressActive ? "Wird gedruckt …" : "Klicken & neu bedrucken"}</b>
            </span>
          </button>
        </div>
      </section>

      {!startRange && <section className="cx-categories" aria-labelledby="cx-categories-title">
        <div className="cx-section-head">
          <h2 id="cx-categories-title">Was möchtest du bedrucken?</h2>
        </div>
        <ul className="cx-category-row">
          {productTypes.map((type) => (
            <li key={type.name}>
              <a href="#studio" onClick={() => openStudio({})}>
                <span className="cx-category-media"><img src={type.image} alt="" width="1200" height="1200" loading="lazy" /></span>
                <b>{type.name}</b>
                <small>{type.note}</small>
              </a>
            </li>
          ))}
        </ul>
      </section>}

      <CappatexDesigner startRange={startRange} />
      {!startRange && <FinishedCollection products={finishedProducts} />}

      <section className="cx-how" id="ablauf" aria-labelledby="cx-how-title">
        <div className="cx-section-head"><h2 id="cx-how-title">Gestaltet von dir.<br /><em>Gedruckt für dich.</em></h2></div>
        <ol className="cx-steps">
          <li><b>01</b><strong>Du gestaltest</strong><p>Mit KI oder mit deinem eigenen Bild.</p></li>
          <li><b>02</b><strong>Du prüfst</strong><p>Du siehst dein Motiv direkt auf dem Produkt.</p></li>
          <li><b>03</b><strong>Wir drucken</strong><p>Nach deiner Bestellung, nur für dich.</p></li>
        </ol>
      </section>

      <section className="faq-section section cappatex-faq" id="faq">
        <div><p className="cx-kicker">Häufige Fragen</p><h2>Gut zu wissen.</h2></div>
        <div className="faq-list">
          <details><summary>Wann wird mein Produkt gedruckt?</summary><p>Nach deiner Bezahlung. Vor dem Druck prüfen wir jede Bestellung.</p></details>
          <details><summary>Brauche ich Tokens?</summary><p>Nur für KI-Motive. Eigene Bilder kannst du ohne Tokens verwenden.</p></details>
          <details><summary>Bleibt mein Motiv gespeichert?</summary><p>Ja. Du findest es nach der Anmeldung unter «Meine Motive».</p></details>
        </div>
      </section>

      <footer className="cappatex-footer">
        <div className="footer-brand"><Link className="brand" href="/cappatex" aria-label="CAPPATEX Startseite"><BrandLogo brand="cappatex" /></Link><p>Dein Motiv, einzeln für dich auf Kleidung gedruckt.</p></div>
        <div><b>CAPPATEX</b><a href="#studio">Motiv gestalten</a><Link href="/cappatex/designs">Designgalerie</Link><Link href="/cappatex/sammlung">Meine Motive</Link>{!startRange && <Link href="/cappatex#kollektion">Fertige Artikel</Link>}</div>
        <div><b>Service & Recht</b><a href="/cappatex/kontakt" target="_blank" rel="noopener noreferrer" aria-label="Kontakt (neuer Tab)">Kontakt ↗</a><Link href="/cappatex/recht">Rechtscenter</Link><Link href="/cappatex/recht/impressum">Impressum</Link><Link href="/cappatex/recht/datenschutz">Datenschutz</Link><Link href="/cappatex/recht/agb">AGB</Link><Link href="/cappatex/recht/versand-rueckgabe">Versand & Rückgabe</Link></div>
        <small>© 2026 CAPPATEX · Designed in Switzerland</small>
      </footer>
    </main>
  );
}

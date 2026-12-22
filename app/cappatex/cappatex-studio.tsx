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


/** `finishedProducts: null` = fertige Kollektion nicht erreichbar (Ladefehler), `[]` = gerade kein fertiger Artikel sichtbar. */
export default function CappatexStudio({ userName, finishedProducts }: { userName?: string | null; finishedProducts: ShopifyCatalogProduct[] | null }) {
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
          <p className="cx-kicker">Print on Demand · Einzeln für dich gedruckt</p>
          <h1 id="cx-hero-title">Dein Motiv.<br /><em>Dein Style.</em></h1>
          <p className="cx-lead">Beschreibe deine Idee oder lade ein eigenes Bild hoch. Du siehst das Motiv direkt auf dem Produkt und bestellst dein Einzelstück.</p>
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

      <section className="cx-categories" aria-labelledby="cx-categories-title">
        <div className="cx-section-head">
          <h2 id="cx-categories-title">Was möchtest du bedrucken?</h2>
          <p>Welche Varianten gerade bestellbar sind, siehst du im Studio.</p>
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
      </section>

      <CappatexDesigner />
      <FinishedCollection products={finishedProducts} />

      <section className="cx-how" id="ablauf" aria-labelledby="cx-how-title">
        <div className="cx-section-head"><p className="cx-kicker">So entsteht dein Einzelstück</p><h2 id="cx-how-title">Gestaltet von dir.<br /><em>Gedruckt für dich.</em></h2></div>
        <ol className="cx-steps">
          <li><b>01</b><strong>Du gestaltest</strong><p>Die KI übersetzt deine Beschreibung in ein Motiv – oder du nutzt ein eigenes Bild.</p></li>
          <li><b>02</b><strong>Du prüfst</strong><p>Produkt, Farbe, Grösse und Platzierung bleiben bis zur Bestellung anpassbar.</p></li>
          <li><b>03</b><strong>Wir drucken</strong><p>Erst nach deiner Bestellung wird dein Einzelstück gedruckt und versendet.</p></li>
        </ol>
      </section>

      <section className="faq-section section cappatex-faq" id="faq">
        <div><p className="cx-kicker">Häufige Fragen</p><h2>Klar vor der Bestellung.</h2><p>Du entscheidest erst nach der Vorschau, ob dein Motiv produziert werden soll.</p></div>
        <div className="faq-list">
          <details><summary>Wann wird mein Produkt produziert?</summary><p>Erst nach deiner bestätigten Zahlung. Produkt, Variante, Motivgrösse und Position werden mit der Bestellung gespeichert und unveränderlich für die Produktion gespeichert. Die Produktion wird erst nach der Betreiberfreigabe gestartet.</p></details>
          <details><summary>Kann ich mein Motiv herunterladen?</summary><p>Dein Motiv bleibt als unveränderte PNG-Datei mit der Bestellung gespeichert. Die angezeigte Auflösung entscheidet darüber, wie gross es gedruckt werden kann.</p></details>
          <details><summary>Warum sehe ich manchmal keinen Produktkatalog?</summary><p>Das Studio zeigt ausschliesslich tatsächlich verbundene und bestellbare Produkte. Ist die Verbindung vorübergehend nicht verfügbar, werden keine erfundenen Produkte oder Preise eingeblendet.</p></details>
        </div>
      </section>

      <footer className="cappatex-footer">
        <div className="footer-brand"><Link className="brand" href="/cappatex" aria-label="CAPPATEX Startseite"><BrandLogo brand="cappatex" /></Link><p>Dein Motiv, einzeln für dich auf Kleidung und Poster gedruckt.</p></div>
        <div><b>CAPPATEX</b><a href="#studio">Motiv gestalten</a><Link href="/cappatex/designs">Designgalerie</Link><Link href="/cappatex/sammlung">Meine Motive</Link><Link href="/cappatex#kollektion">Fertige Artikel</Link></div>
        <div><b>Service & Recht</b><a href="/cappatex/kontakt" target="_blank" rel="noopener noreferrer" aria-label="Kontakt (neuer Tab)">Kontakt ↗</a><Link href="/cappatex/recht">Rechtscenter</Link><Link href="/cappatex/recht/impressum">Impressum</Link><Link href="/cappatex/recht/datenschutz">Datenschutz</Link><Link href="/cappatex/recht/agb">AGB</Link><Link href="/cappatex/recht/versand-rueckgabe">Versand & Rückgabe</Link></div>
        <small>© 2026 CAPPATEX · Designed in Switzerland</small>
      </footer>
    </main>
  );
}

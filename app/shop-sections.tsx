import type { Ref } from "react";
import Link from "next/link";
import BrandLogo from "./brand-logo";
import { creatorPlans, tokenRules } from "./creator-plans";
import TokenPackTeaser from "./token-pack-teaser";
import { AB3D_SELF_SERVICE_OPEN, START_TOKEN_NOTE, START_TOKEN_RULES } from "./ab3d-direct-inquiry";
import { useSignIn } from "./sign-in-context";
import { AB3D_SHIPPING_ESTIMATE } from "./shop-shipping-estimate";

/** Phones show a still image first and load the 3D viewer only on request (B-15); desktop keeps the live model. */
export const HERO_POSTER_QUERY = "(max-width: 760px)";
const TRANSPARENT_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function ShopHero({ headingRef, productCount, live3d = true, onActivate3d }: { headingRef?: Ref<HTMLHeadingElement>; productCount: number; live3d?: boolean; onActivate3d?: () => void }) {
  return (
    <section className="ab-hero" id="top">
      <div className="ab-hero-copy">
        <p className="ab-kicker"><span>AB3D Swiss</span>3D-Studio &amp; Shop</p>
        <h1 ref={headingRef} tabIndex={-1}>Deine Idee.<br /><em>Präzise</em> gefertigt.</h1>
        <p className="ab-lead">Wähle ein Objekt aus dem Shop oder gestalte dein eigenes mit KI. Jedes Modell wird technisch geprüft und erst auf Bestellung in der Schweiz gefertigt.</p>
        <div className="ab-actions"><Link className="button primary" href="/studio">Objekt gestalten</Link><a className="button ghost" href="#kollektion">Shop entdecken</a></div>
        <dl className="ab-specs">
          <div><dt>Grösse</dt><dd>mm-genau</dd></div>
          <div><dt>Material</dt><dd>PLA · PETG</dd></div>
          <div><dt>{productCount > 0 ? "Kollektion" : "Prüfung"}</dt><dd>{productCount > 0 ? `${productCount} Objekte` : "jedes Modell"}</dd></div>
        </dl>
      </div>
      <div className={`ab-hero-stage hero-product-stage${live3d ? " is-3d-live" : ""}`} role="group" tabIndex={-1} aria-label="Interaktive dreidimensionale AB3D Produktvorschau">
        <span className="ab-stage-grid" aria-hidden="true" />
        <div className="hero-model-wrap">
          {/* Only phones download the 20 KB still; desktop gets a 1×1 placeholder and the live model. */}
          <picture className="hero-poster">
            <source media={HERO_POSTER_QUERY} srcSet="/models/ab3d-ribbed-vase-poster.webp" type="image/webp" />
            <img src={TRANSPARENT_PIXEL} alt="Gerippte AB3D-Vase, gerendert aus dem 3D-Modell" width="624" height="723" decoding="async" fetchPriority="high" />
          </picture>
          {/* @ts-expect-error model-viewer is a registered web component. */}
          <model-viewer src="/models/ab3d-ribbed-vase.glb" alt="Gerippte AB3D-Vase als frei drehbares 3D-Modell" camera-controls auto-rotate auto-rotate-delay="2500" rotation-per-second="14deg" touch-action="pan-y" camera-orbit="28deg 72deg auto" min-camera-orbit="auto 25deg 68%" max-camera-orbit="auto 155deg 250%" field-of-view="27deg" shadow-intensity="1.1" shadow-softness=".9" exposure="1.02" tone-mapping="aces" environment-image="neutral" interaction-prompt="none" loading="eager" reveal="auto" />
        </div>
        <span className="ab-dim ab-dim-y" aria-hidden="true"><i>H</i></span>
        <span className="ab-dim ab-dim-x" aria-hidden="true"><i>Ø</i></span>
        <span className="ab-stage-label" aria-hidden="true">PRINT-PREVIEW · LAYER 0.2 MM</span>
        <div className="drag-hint"><i aria-hidden="true">360°</i> Drehen &amp; zoomen</div>
        {!live3d && <button type="button" className="hero-3d-activate" onClick={onActivate3d}><i aria-hidden="true">360°</i> In 3D drehen</button>}
      </div>
    </section>
  );
}

export function TrustBar() {
  return (
    <ul className="ab-trust" aria-label="Darauf kannst du dich verlassen">
      <li><b>Gefertigt in der Schweiz</b><span>auf eigenen 3D-Druckern</span></li>
      <li><b>Jedes Modell geprüft</b><span>vor der Fertigung, persönlich</span></li>
      <li><b>Sicher bezahlen</b><span>über den Shopify-Checkout</span></li>
      <li><b>Gratis Versand</b><span>ab CHF {AB3D_SHIPPING_ESTIMATE.freeFromSubtotalCents / 100} in CH &amp; LI</span></li>
    </ul>
  );
}

const studioSteps = [
  ["01", "Idee beschreiben", "Text eingeben oder Foto hochladen – Vorlagen helfen beim Start."],
  ["02", "Aufbau planen", "Der Produktplaner fragt Zweck und Aufbau ab – kostenlos und ohne Konto."],
  ["03", "Anfrage senden", "Du schickst deinen Plan unverbindlich per WhatsApp oder E-Mail an AB3D."],
  ["04", "Preis erhalten", "Wir prüfen Druckbarkeit und Aufwand und nennen dir den Preis. Erst danach entscheidest du."],
] as const;

export function StudioTeaser() {
  return (
    <section className="ab-studio-teaser section" aria-labelledby="ab-studio-teaser-title">
      <div className="ab-section-head" data-reveal>
        <p className="ab-kicker"><span>KI-3D-Studio</span>In 4 Schritten</p>
        <h2 id="ab-studio-teaser-title">Von der Idee zum Objekt.</h2>
        <p>Kein CAD-Wissen nötig. Du gestaltest, wir sorgen dafür, dass es sich auch drucken lässt.</p>
      </div>
      <ol className="ab-steps">
        {studioSteps.map(([number, title, text]) => <li key={number} data-reveal><span className="ab-step-no">{number}</span><b>{title}</b><p>{text}</p></li>)}
      </ol>
      {/* Shop article and custom object follow different paths; only statements the shop and studio already make. */}
      <div className="ab-path-compare" data-reveal>
        <article><h3>Shopartikel</h3><p>Fester Preis. Farbe und Grösse wählst du direkt am Objekt, bezahlt wird im Shopify-Checkout. Gefertigt wird erst nach deiner Bestellung.</p>
          <a className="text-link" href="#kollektion">Zur Kollektion →</a></article>
        <article><h3>Eigenes Objekt</h3><p>Unverbindliche Anfrage per WhatsApp oder E-Mail. AB3D prüft Modell, Herstellbarkeit und Preis persönlich. Die Anfrage löst keine Zahlung und keine Fertigung aus: Angebot, Zahlung und Fertigung sind eigene Schritte.</p>
          <Link className="text-link" href="/studio">Im 3D-Studio gestalten →</Link></article>
      </div>
      <div className="ab-studio-cta" data-reveal>
        <Link className="button primary" href="/studio">Studio öffnen</Link>
        <Link className="text-link" href="/modelle">Beispiele in der Modellgalerie ansehen →</Link>
      </div>
    </section>
  );
}

const materials = [
  ["PLA", "Der Allrounder", "Matte, edle Oberfläche und präzise Details. Ideal für Deko, Figuren und Objekte im Innenraum.", ["Detailtreue", 5], ["Robustheit", 3], ["Wärmebeständigkeit", 2]],
  ["PETG", "Der Robuste", "Zäher und temperaturbeständiger. Gut für Gebrauchsgegenstände, Halterungen und Teile mit Belastung.", ["Detailtreue", 4], ["Robustheit", 5], ["Wärmebeständigkeit", 4]],
] as const;

export function MaterialsSection() {
  return (
    <section className="ab-materials section" id="materialien" aria-labelledby="ab-materials-title">
      <div className="ab-section-head" data-reveal>
        <p className="ab-kicker"><span>Materialien</span>Einfach erklärt</p>
        <h2 id="ab-materials-title">Welches Material passt?</h2>
        <p>Unsicher? Wähle PLA – bei der technischen Prüfung beraten wir dich, falls PETG besser geeignet ist.</p>
      </div>
      <div className="ab-material-grid">
        {materials.map(([code, title, text, ...ratings]) => (
          <article key={code} data-reveal>
            <header><span className="ab-material-code">{code}</span><h3>{title}</h3></header>
            <p>{text}</p>
            <dl>{ratings.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><meter min={0} max={5} value={value} aria-label={`${label}: ${value} von 5`} /><span aria-hidden="true">{value}/5</span></dd></div>)}</dl>
          </article>
        ))}
      </div>
    </section>
  );
}

export function PlansSection({ signedIn }: { signedIn: boolean }) {
  const accountHref = useSignIn().signInHref("/konto");
  return (
    <section className="subscription-teaser section" id="preise">
      <div className="ab-section-head" data-reveal><p className="ab-kicker"><span>Tokens &amp; Abos</span> Für das KI-Studio</p><h2>Gestalten mit Tokens.</h2><p>{AB3D_SELF_SERVICE_OPEN ? "Shop-Objekte kaufst du ohne Abo. Für eigene KI-Entwürfe brauchst du Tokens – einzeln oder im Abo. Ein Abo gilt auch für das CAPPATEX-Motivstudio; Dateidownloads sind im passenden Abo enthalten." : `Shop-Objekte kaufst du ohne Abo und ohne Tokens. ${START_TOKEN_NOTE}`}</p></div>
      <div className="home-plan-grid" role="region" aria-label="Tokenpakete und Abos" tabIndex={0}>
        {creatorPlans.map((plan) => (
          <article className={plan.popular ? "featured" : ""} data-reveal key={plan.id}>
            {plan.popular && <i>Beide Studios</i>}<span>{plan.name}</span><h3>{plan.price}<small>{plan.cadence}</small></h3><b>{plan.tokens}</b><p><strong>{plan.audience}</strong><br />{plan.features.join(" · ")}</p>
          </article>
        ))}
      </div>
      <TokenPackTeaser signedIn={signedIn} />
      <div className="home-token-guide" data-reveal><strong>Tokens pro Aktion</strong><div>{(AB3D_SELF_SERVICE_OPEN ? tokenRules : START_TOKEN_RULES).map(([tokens, use]) => <span key={tokens}><b>{tokens}</b>{use}</span>)}</div></div>
      {(signedIn || accountHref) && <Link className="button primary" href={signedIn ? "/konto" : accountHref!}>{signedIn ? "Tokens & Abo verwalten" : "Kostenlos anmelden"}</Link>}
    </section>
  );
}

const faqItems = [
  ["Wie lange dauert die Fertigung?", "Die meisten Kollektionsteile benötigen 5–10 Werktage. Individuelle KI-Designs erhalten nach der Druckbarkeitsprüfung einen konkreten Termin."],
  ["Sind die Objekte wasserdicht?", "Dekorative Vasen sind primär für Trockenblumen gedacht. Eine zusätzliche Versiegelung kann individuell angefragt werden."],
  ["Kann ich Farbe und Grösse ändern?", "Ja. In der Kollektion stehen mehrere Farben und drei Grössen bereit. Bei einem eigenen Objekt schreibst du uns deine Wunschgrösse und Farbe in die Anfrage. Wir prüfen, was möglich ist."],
  ["Wo bezahle ich meine Bestellung?", "Du gestaltest und wählst alles direkt hier bei AB3D. Erst beim Bezahlen öffnet sich der sichere Shopify-Checkout für Adresse, Versandart und Zahlungsmethode."],
] as const;

export function FaqSection() {
  return (
    <section className="faq-section section" id="faq">
      <div data-reveal><p className="ab-kicker"><span>FAQ</span> Gut zu wissen</p><h2>Fragen vor der Bestellung.</h2><p>Der Design-Guide unten rechts hilft dir weiter. Für eigene Wünsche oder persönliche Hilfe kannst du <a className="text-link" href="/kontakt" target="_blank" rel="noopener noreferrer" aria-label="Berk direkt kontaktieren (neuer Tab)">Berk direkt kontaktieren ↗</a>.</p></div>
      <div className="faq-list">{faqItems.map(([question, answer]) => <details data-reveal key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>
  );
}

const footerGroups = [
  { title: "Shop & Studio", links: [["Kollektion", "/#kollektion"], ["3D gestalten", "/studio"], ["Modellgalerie", "/modelle"], ["Meine 3D-Modelle", "/sammlung"], ["Creator Plans", "/#preise"]] },
  { title: "Service & Recht", links: [["Kontakt", "/kontakt"], ["Rechtscenter", "/recht"], ["Impressum", "/recht/impressum"], ["Datenschutz", "/recht/datenschutz"], ["AGB", "/recht/agb"], ["Versand & Rückgabe", "/recht/versand-rueckgabe"]] },
] as const;

export function ShopFooter() {
  return (
    <footer>
      <div className="footer-brand"><Link className="brand" href="/" aria-label="AB3D Swiss Startseite"><BrandLogo brand="ab3d" /></Link><p>Individuelle 3D-Objekte – gestaltet mit KI, geprüft und gefertigt in der Schweiz.</p></div>
      {footerGroups.map((group) => <div key={group.title}><b>{group.title}</b>{group.links.map(([label, href]) => href.startsWith("mailto:") || href === "/kontakt" ? <a href={href} key={href} target={href === "/kontakt" ? "_blank" : undefined} rel={href === "/kontakt" ? "noopener noreferrer" : undefined} aria-label={href === "/kontakt" ? "Kontakt (neuer Tab)" : undefined}>{label}{href === "/kontakt" && " ↗"}</a> : <Link href={href} key={href}>{label}</Link>)}</div>)}
      <small>© 2026 AB3D Swiss · Designed & made in Switzerland</small>
    </footer>
  );
}

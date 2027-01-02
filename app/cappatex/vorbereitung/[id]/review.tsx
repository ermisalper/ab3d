"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PreparedReceipt } from "../../cappatex-preparation-panel";
import type { PreparationSummary } from "../../../cappatex-preparation";
import { parsePreparationResponse } from "../../../cappatex-preparation-response";
import { cappatexCheckoutAction, type CheckoutAction } from "../../../checkout-feedback";
import { useSignIn } from "../../../sign-in-context";

type ReviewReceipt = PreparationSummary & {
  checkout?: { enabled: boolean; reason: string; unitPriceCents?: number; currency?: string };
};
const money = (cents: number) => new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" }).format(cents / 100);
/** Server answer with its D.2 code, so the page can offer the matching next step (the message stays the server's). */
class ReviewProblem extends Error {
  code: string;
  /** D.2 (07.12.): "checkout_pending" when a checkout for this saved state was already started. */
  state: string;
  constructor(message: string, code: unknown, state?: unknown) {
    super(message); this.code = typeof code === "string" ? code : ""; this.state = typeof state === "string" ? state : "";
  }
}
const reviewError = (caught: unknown, fallback: string) => caught instanceof TypeError
  ? "Die Verbindung ist unterbrochen. Bitte prüfe denselben gespeicherten Stand erneut."
  : caught instanceof Error && caught.name === "TimeoutError" ? "Die Prüfung dauert zu lange. Bitte prüfe denselben gespeicherten Stand erneut."
    : caught instanceof Error ? caught.message : fallback;

export default function PreparedReview({ id }: { id: string }) {
  const { signInHref } = useSignIn();
  const [receipt, setReceipt] = useState<ReviewReceipt | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<"loading" | "checkout" | "">("loading");
  const [error, setError] = useState("");
  const [errorAction, setErrorAction] = useState<CheckoutAction>("recheck");
  const termsRef = useRef<HTMLInputElement>(null);
  const problemRef = useRef<HTMLParagraphElement>(null);
  const [terms, setTerms] = useState(false);
  const [preview, setPreview] = useState({ id: "", ready: false });
  const checkoutRequest = useRef<AbortController | null>(null);
  const previewReady = preview.id === id && preview.ready;
  const reportPreview = useCallback((ready: boolean) => {
    setPreview(current => current.id === id && current.ready === ready ? current : { id, ready });
    if (!ready) setTerms(false);
  }, [id]);
  useEffect(() => {
    let active = true;
    fetch(`/api/cappatex/preparations/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) }).then(async response => {
      if (response.status === 202) throw new Error("Der gespeicherte Stand ist noch nicht bestätigt. Bitte prüfe ihn später erneut.");
      const data = await response.json().catch(() => { throw new Error("Die Antwort konnte nicht sicher gelesen werden. Bitte prüfe deinen gespeicherten Stand erneut."); });
      if (!response.ok) throw new ReviewProblem(typeof data?.error === "string" ? data.error : "Stand nicht verfügbar.", data?.code, data?.state);
      if (response.status !== 200) throw new Error("Der gespeicherte Stand konnte noch nicht bestätigt werden. Bitte prüfe ihn erneut.");
      const receipt = parsePreparationResponse(data, id);
      if (active) { setReceipt(receipt); setTerms(false); setBusy(""); }
    }).catch(caught => {
      if (active) { setError(reviewError(caught, "Stand nicht verfügbar.")); setErrorAction(caught instanceof ReviewProblem ? cappatexCheckoutAction(caught.code, caught.state) : "recheck"); setBusy(""); }
    });
    return () => { active = false; checkoutRequest.current?.abort(); checkoutRequest.current = null; };
  }, [id, refresh]);
  const current = receipt?.id === id ? receipt : null;
  const cents = current?.checkout?.unitPriceCents;
  const validPrice = typeof cents === "number" && Number.isSafeInteger(cents) && cents >= 1
    && current?.checkout?.currency === "CHF" && Number.isSafeInteger(current.quantity) && current.quantity >= 1 && current.quantity <= 5
    && Number.isSafeInteger(cents * current.quantity) && ["CH", "LI"].includes(current.country);
  const checkoutReady = current?.checkout?.enabled === true && validPrice;
  const blockedReason = current?.checkout?.enabled === true && !validPrice
    ? "Der freigegebene Preis konnte nicht bestätigt werden. Bitte prüfe den Stand erneut."
    : typeof current?.checkout?.reason === "string" && current.checkout.reason.trim()
      ? current.checkout.reason : "Checkout und Produktion warten auf die Produkt-, Preis- und Versandfreigabe.";
  function reload() {
    if (busy || checkoutRequest.current) return;
    setReceipt(null); setTerms(false); setPreview({ id: "", ready: false }); setError(""); setErrorAction("recheck"); setBusy("loading"); setRefresh(value => value + 1);
  }
  async function checkout() {
    if (!checkoutReady || !previewReady || !terms || busy || checkoutRequest.current) return;
    const controller = new AbortController(); checkoutRequest.current = controller;
    setBusy("checkout"); setError("");
    try {
      const response = await fetch("/api/cappatex/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]),
        body: JSON.stringify({ preparationId: id, termsAccepted: true }) });
      if (controller.signal.aborted) return;
      if (response.status === 202) throw new Error("Der Shopify-Checkout ist noch nicht bestätigt. Bitte prüfe denselben gespeicherten Stand erneut.");
      const data = await response.json().catch(() => { throw new Error("Die Checkout-Antwort ist nicht lesbar. Bitte prüfe denselben gespeicherten Stand erneut."); });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new ReviewProblem(typeof data?.error === "string" ? data.error : "Der Shopify-Checkout konnte nicht vorbereitet werden.", data?.code, data?.state);
      if (response.status !== 200) throw new Error("Der Shopify-Checkout konnte noch nicht bestätigt werden.");
      if (typeof data.checkoutUrl !== "string") throw new Error("Der Shopify-Checkout hat keine gültige Adresse zurückgegeben.");
      const url = new URL(data.checkoutUrl);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("Die Checkout-Adresse konnte nicht sicher bestätigt werden.");
      window.location.assign(url.toString());
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(reviewError(caught, "Der Shopify-Checkout ist gerade nicht erreichbar."));
        setErrorAction(caught instanceof ReviewProblem ? cappatexCheckoutAction(caught.code, caught.state) : "recheck"); setBusy("");
        // The button was disabled while checking, so focus would fall back to the page start: move it to the message.
        window.requestAnimationFrame(() => problemRef.current?.focus());
      }
    } finally { if (checkoutRequest.current === controller) checkoutRequest.current = null; }
  }
  // Current step = what the customer does next: check the previews, accept, then pay at Shopify.
  const step = busy === "checkout" || (previewReady && terms) ? 2 : previewReady ? 1 : 0;
  const recheckButton = <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={reload}>Stand erneut prüfen</button>;
  const actionFor = (action: CheckoutAction) => {
    switch (action) {
      case "sign_in": { const href = signInHref(`/cappatex/vorbereitung/${id}`, "cappatex");
        return href ? <a className="cappatex-problem-action" href={href}>Anmelden</a>
          : <p className="cappatex-order-note">Die Anmeldung ist hier noch nicht geöffnet. Dein gespeicherter Stand bleibt unverändert.</p>; }
      case "contact": return <Link className="cappatex-problem-action" href="/cappatex/kontakt">CAPPATEX kontaktieren</Link>;
      case "saved": return <Link className="cappatex-problem-action" href="/cappatex/gestaltungen">Meine gespeicherten Gestaltungen</Link>;
      case "reload": return <button type="button" className="cappatex-problem-action" onClick={() => window.location.reload()}>Seite neu laden</button>;
      case "terms": return <button type="button" className="cappatex-problem-action" onClick={() => termsRef.current?.focus()}>Zur Zustimmung</button>;
      default: return null; // "retry" and "recheck": "Weiter zu Shopify" / "Stand erneut prüfen" sit right below the message.
    }
  };
  const problem = error ? <div className="cappatex-problem"><p ref={problemRef} tabIndex={-1} className="cappatex-action-error" role="alert">{error}</p>{actionFor(errorAction)}</div> : null;
  return <>
    <p role="status" aria-live="polite" className="cappatex-review-status">{busy === "loading" ? "Gespeicherte Druckseiten und Checkout-Freigabe werden geprüft …"
      : busy === "checkout" ? "Dein gespeicherter Stand wird für Shopify geprüft …" : ""}</p>
    {!current && problem}
    {current ? <div className="cappatex-review-layout">
      <div className="cappatex-review-main">
        <PreparedReceipt receipt={current} onPreviewReady={reportPreview} headingLevel={2} />
        <p><Link className="button secondary" href={`/cappatex?preparationId=${current.id}&resume=1#studio`}>Als Kopie weitergestalten</Link></p>
      </div>
      <section className="cappatex-preparation-receipt cappatex-order-card" aria-labelledby="prepared-checkout-heading" aria-busy={Boolean(busy)}>
        {checkoutReady && <ol className="cappatex-order-steps" aria-label="Bestellschritte">
          {["Druckseiten prüfen", "Zustimmen", "Bezahlen bei Shopify"].map((label, index) => <li key={label}
            data-state={index < step ? "done" : index === step ? "current" : "next"} aria-current={index === step ? "step" : undefined}>
            <span aria-hidden="true">{index < step ? "✓" : index + 1}</span>{label}</li>)}
        </ol>}
        <h2 id="prepared-checkout-heading">{checkoutReady ? "Bestellung vorbereiten" : "Preise und Versand werden noch geprüft"}</h2>
        {checkoutReady && typeof cents === "number" ? <>
          <dl className="cappatex-order-lines">
            <div><dt>Produkt</dt><dd>{current.name}</dd></div>
            <div><dt>Farbe / Grösse</dt><dd>{current.variant.color} / {current.variant.size}</dd></div>
            <div><dt>Druckseiten</dt><dd>{current.sides.map(side => side.position === "front" ? "Vorderseite" : "Rückseite").join(" + ")}</dd></div>
            <div><dt>Menge</dt><dd>{current.quantity} Stück</dd></div>
            <div><dt>Lieferland</dt><dd>{current.country === "LI" ? "Liechtenstein" : "Schweiz"}</dd></div>
            <div><dt>Stückpreis</dt><dd>{money(cents)}</dd></div>
            <div className="cappatex-order-total"><dt>Artikel gesamt</dt><dd>{money(cents * current.quantity)}</dd></div>
            <div><dt>Versand</dt><dd>im Shopify-Checkout</dd></div>
          </dl>
          <p className="cappatex-order-note">Versand und endgültigen Gesamtpreis prüfst du im Shopify-Checkout. Deine gespeicherten Motive und Positionen werden gemeinsam übernommen.</p>
          {!previewReady && <p className="cappatex-preparation-warning" role="status">Bitte lade und prüfe zuerst alle gespeicherten Produktansichten. Eine unvollständige oder nicht bestätigte Bildansicht kann noch nicht für die Bestellung bestätigt werden.</p>}
          <label className="legal-consent cappatex-consent"><input ref={termsRef} type="checkbox" checked={terms} disabled={Boolean(busy) || !previewReady} onChange={event => setTerms(event.target.checked)} />
            <span>Ich habe die gespeicherten Druckseiten geprüft und akzeptiere die <Link href="/cappatex/recht/agb" target="_blank" rel="noopener noreferrer">AGB<span className="sr-only"> (öffnet in neuem Tab)</span></Link>.
              Die <Link href="/cappatex/recht/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung<span className="sr-only"> (öffnet in neuem Tab)</span></Link> habe ich gelesen.</span></label>
          <p className="cappatex-order-links">Vor dem Kauf: <Link href="/cappatex/recht/versand-rueckgabe" target="_blank" rel="noopener noreferrer">Versand und Rückgabe<span className="sr-only"> (öffnet in neuem Tab)</span></Link></p>
          {problem}
          <button type="button" className="button primary cappatex-order-pay" disabled={!terms || !previewReady || Boolean(busy)} onClick={checkout}>Weiter zu Shopify</button>
        </> : <>
          <p>{blockedReason}</p>
          {problem}
          <p className="cappatex-order-links">Fragen zur Freigabe? <Link href="/cappatex/kontakt">CAPPATEX kontaktieren</Link></p>
        </>}
        {recheckButton}
      </section>
    </div> : recheckButton}
  </>;
}

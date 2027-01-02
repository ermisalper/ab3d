"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PreparedReceipt } from "../../cappatex-preparation-panel";
import type { PreparationSummary } from "../../../cappatex-preparation";
import { parsePreparationResponse } from "../../../cappatex-preparation-response";
import { cappatexCheckoutAction, type CheckoutAction } from "../../../checkout-feedback";
import { useSignIn } from "../../../sign-in-context";
import { customerColor, customerProductName } from "../../display-names";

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
  ? "Die Verbindung ist unterbrochen. Bitte prüfe deine Bestellung erneut."
  : caught instanceof Error && caught.name === "TimeoutError" ? "Die Prüfung dauert zu lange. Bitte prüfe deine Bestellung erneut."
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
      if (response.status === 202) throw new Error("Dein Design ist noch nicht bestätigt. Bitte prüfe es später erneut.");
      const data = await response.json().catch(() => { throw new Error("Die Antwort konnte nicht sicher gelesen werden. Bitte prüfe deine Bestellung erneut."); });
      if (!response.ok) throw new ReviewProblem(typeof data?.error === "string" ? data.error : "Dieses Design ist nicht verfügbar.", data?.code, data?.state);
      if (response.status !== 200) throw new Error("Dein Design konnte noch nicht bestätigt werden. Bitte prüfe es erneut.");
      const receipt = parsePreparationResponse(data, id);
      if (active) { setReceipt(receipt); setTerms(false); setBusy(""); }
    }).catch(caught => {
      if (active) { setError(reviewError(caught, "Dieses Design ist nicht verfügbar.")); setErrorAction(caught instanceof ReviewProblem ? cappatexCheckoutAction(caught.code, caught.state) : "recheck"); setBusy(""); }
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
    ? "Der freigegebene Preis konnte nicht bestätigt werden. Bitte prüfe deine Bestellung erneut."
    : typeof current?.checkout?.reason === "string" && current.checkout.reason.trim()
      ? current.checkout.reason : "";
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
      if (response.status === 202) throw new Error("Die Kasse ist noch nicht bestätigt. Bitte prüfe deine Bestellung erneut.");
      const data = await response.json().catch(() => { throw new Error("Die Antwort der Kasse ist nicht lesbar. Bitte prüfe deine Bestellung erneut."); });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new ReviewProblem(typeof data?.error === "string" ? data.error : "Die Kasse konnte nicht vorbereitet werden.", data?.code, data?.state);
      if (response.status !== 200) throw new Error("Die Kasse konnte noch nicht bestätigt werden.");
      if (typeof data.checkoutUrl !== "string") throw new Error("Die Kasse hat keine gültige Adresse zurückgegeben.");
      const url = new URL(data.checkoutUrl);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("Die Adresse der Kasse konnte nicht sicher bestätigt werden.");
      window.location.assign(url.toString());
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(reviewError(caught, "Die Kasse ist gerade nicht erreichbar."));
        setErrorAction(caught instanceof ReviewProblem ? cappatexCheckoutAction(caught.code, caught.state) : "recheck"); setBusy("");
        // The button was disabled while checking, so focus would fall back to the page start: move it to the message.
        window.requestAnimationFrame(() => problemRef.current?.focus());
      }
    } finally { if (checkoutRequest.current === controller) checkoutRequest.current = null; }
  }
  const recheckButton = <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={reload}>Erneut prüfen</button>;
  const actionFor = (action: CheckoutAction) => {
    switch (action) {
      case "sign_in": { const href = signInHref(`/cappatex/vorbereitung/${id}`, "cappatex");
        return href ? <a className="cappatex-problem-action" href={href}>Anmelden</a>
          : <p className="cappatex-order-note">Die Anmeldung ist noch nicht geöffnet. Dein Design bleibt gespeichert.</p>; }
      case "contact": return <Link className="cappatex-problem-action" href="/cappatex/kontakt">CAPPATEX kontaktieren</Link>;
      case "saved": return <Link className="cappatex-problem-action" href="/cappatex/gestaltungen">Meine Gestaltungen</Link>;
      case "reload": return <button type="button" className="cappatex-problem-action" onClick={() => window.location.reload()}>Seite neu laden</button>;
      case "terms": return <button type="button" className="cappatex-problem-action" onClick={() => termsRef.current?.focus()}>Zur Zustimmung</button>;
      default: return null; // "retry" and "recheck": "Zur Kasse" / "Erneut prüfen" sit right below the message.
    }
  };
  const problem = error ? <div className="cappatex-problem"><p ref={problemRef} tabIndex={-1} className="cappatex-action-error" role="alert">{error}</p>{actionFor(errorAction)}</div> : null;
  return <>
    <p role="status" aria-live="polite" className="cappatex-review-status">{busy === "loading" ? "Deine Bestellung wird geladen …" : busy === "checkout" ? "Die Kasse wird geöffnet …" : ""}</p>
    {!current && problem}
    {current ? <div className="cappatex-review-layout">
      <div className="cappatex-review-main">
        <PreparedReceipt receipt={current} onPreviewReady={reportPreview} headingLevel={2} />
        <p><Link className="button secondary" href={`/cappatex?preparationId=${current.id}&resume=1#studio`}>Design ändern</Link></p>
      </div>
      <section className="cappatex-preparation-receipt cappatex-order-card" aria-labelledby="prepared-checkout-heading" aria-busy={Boolean(busy)}>
        <h2 id="prepared-checkout-heading">{checkoutReady ? "Zusammenfassung" : "Noch nicht bestellbar"}</h2>
        {checkoutReady && typeof cents === "number" ? <>
          <dl className="cappatex-order-lines">
            <div><dt>{customerProductName(current.name)}</dt><dd>{money(cents)}</dd></div>
            <div><dt>Farbe und Grösse</dt><dd>{customerColor(current.variant.color)}, {current.variant.size}</dd></div>
            <div><dt>Druck</dt><dd>{current.sides.map(side => side.position === "front" ? "Vorderseite" : "Rückseite").join(" + ")}</dd></div>
            <div><dt>Menge</dt><dd>{current.quantity}</dd></div>
            <div><dt>Versand nach</dt><dd>{current.country === "LI" ? "Liechtenstein" : "Schweiz"}</dd></div>
            <div className="cappatex-order-total"><dt>Zwischensumme</dt><dd>{money(cents * current.quantity)}</dd></div>
          </dl>
          <p className="cappatex-order-note">Zuzüglich Versand. Die Kosten siehst du an der Kasse, bevor du bezahlst.</p>
          {!previewReady && <p className="cappatex-preparation-warning" role="status">Sobald dein Design vollständig geladen ist, kannst du bestellen.</p>}
          <label className="legal-consent cappatex-consent"><input ref={termsRef} type="checkbox" checked={terms} disabled={Boolean(busy) || !previewReady} onChange={event => setTerms(event.target.checked)} />
            <span>Mein Design stimmt. Ich akzeptiere die <Link href="/cappatex/recht/agb" target="_blank" rel="noopener noreferrer">AGB<span className="sr-only"> (öffnet in neuem Tab)</span></Link> und
              habe die <Link href="/cappatex/recht/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung<span className="sr-only"> (öffnet in neuem Tab)</span></Link> gelesen.</span></label>
          {problem}
          <button type="button" className="button primary cappatex-order-pay" disabled={!terms || !previewReady || Boolean(busy)} onClick={checkout}>Zur Kasse</button>
          <p className="cappatex-order-links"><Link href="/cappatex/recht/versand-rueckgabe" target="_blank" rel="noopener noreferrer">Versand und Rückgabe<span className="sr-only"> (öffnet in neuem Tab)</span></Link></p>
        </> : <>
          <p>Dein Design ist gespeichert und bleibt in deinem Konto.</p>
          {problem}
          {blockedReason && <details className="cappatex-detail"><summary>Warum?</summary><p>{blockedReason}</p></details>}
          <p className="cappatex-order-links"><Link href="/cappatex/kontakt">Kontakt</Link></p>
        </>}
        {(!checkoutReady || error) && recheckButton}
      </section>
    </div> : recheckButton}
  </>;
}

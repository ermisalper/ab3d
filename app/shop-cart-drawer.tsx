"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { CheckoutProblem } from "./checkout-feedback";
import { productPrice, type Product } from "./products";
import { MAX_CART_QUANTITY } from "./shop-cart-storage";
import { AB3D_SHIPPING_ESTIMATE } from "./shop-shipping-estimate";
import { ProductPhoto } from "./shop-product-ui";
import { formatChf, type ProductSelection } from "./shop-types";
import useDialogFocus from "./use-dialog-focus";

type CartDrawerProps = {
  open: boolean;
  step: "cart" | "checkout";
  cart: Record<string, number>;
  products: Product[];
  subtotal: number;
  shipping: number;
  total: number;
  /** Same source as the checkout route (app/shop-shipping-estimate.ts); still a guide value until B-09 is confirmed. */
  shippingEstimate?: { freeFrom: number; confirmed: boolean };
  /** Start of an earlier attempt whose outcome is unclear (handoff D.2); null if none. */
  openAttemptSince?: number | null;
  termsAccepted: boolean;
  checkoutBusy: boolean;
  checkoutProblem: CheckoutProblem | null;
  selectionFor: (product: Product) => ProductSelection;
  onClose: () => void;
  onStep: (step: "cart" | "checkout") => void;
  onQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onTerms: (accepted: boolean) => void;
  onCheckout: () => void;
  onReload: () => void;
};

/** Default = the shared source itself, so callers without the prop show the same values. */
const DEFAULT_SHIPPING_ESTIMATE = {
  freeFrom: AB3D_SHIPPING_ESTIMATE.freeFromSubtotalCents / 100,
  confirmed: AB3D_SHIPPING_ESTIMATE.status !== "unconfirmed",
};

const STEPS = ["Warenkorb", "Prüfen", "Bezahlen bei Shopify"] as const;
const NEW_TAB = <span className="sr-only"> (öffnet in neuem Tab)</span>;

/** Display only: amounts come from the Shopify catalogue; the binding total is shown by Shopify before payment. */
function Summary({ subtotal, shipping, total, confirmed }: { subtotal: number; shipping: number; total: number; confirmed: boolean }) {
  return (
    <dl className="cart-summary">
      <div><dt>Zwischensumme</dt><dd>{formatChf.format(subtotal)}</dd></div>
      <div><dt>{confirmed ? "Versand (Richtwert)" : "Versand (Richtwert, noch nicht bestätigt)"}</dt><dd>{shipping ? formatChf.format(shipping) : "Kostenlos"}</dd></div>
      <div className="cart-summary-total"><dt>Gesamt (Richtwert)</dt><dd>{formatChf.format(total)}</dd></div>
    </dl>
  );
}

export default function CartDrawer({ open, step, cart, products, subtotal, shipping, total, shippingEstimate = DEFAULT_SHIPPING_ESTIMATE, openAttemptSince = null, termsAccepted, checkoutBusy, checkoutProblem, selectionFor, onClose, onStep, onQuantity, onRemove, onTerms, onCheckout, onReload }: CartDrawerProps) {
  const dialogRef = useDialogFocus<HTMLDivElement>(open);
  const termsRef = useRef<HTMLInputElement>(null);
  const [termsHint, setTermsHint] = useState(false);
  const cartProducts = products.filter((product) => cart[product.id]);
  const count = cartProducts.reduce((sum, product) => sum + cart[product.id], 0);
  const freeFrom = shippingEstimate.freeFrom;
  const freeShippingProgress = Math.min(100, subtotal / freeFrom * 100);
  const reviewing = step === "checkout" && count > 0;
  const current = checkoutBusy ? 2 : reviewing ? 1 : 0;

  const goTo = (next: "cart" | "checkout") => { setTermsHint(false); onStep(next); };

  const pay = () => {
    if (checkoutBusy) return;
    if (!termsAccepted) {
      // The button stays reachable for keyboard and screen readers; it explains instead of silently doing nothing.
      setTermsHint(true);
      termsRef.current?.focus();
      return;
    }
    onCheckout();
  };

  const problemAction = (problem: CheckoutProblem) => {
    switch (problem.action) {
      case "cart": return <button type="button" className="checkout-problem-action" onClick={() => goTo("cart")}>Zum Warenkorb</button>;
      case "reload": return <button type="button" className="checkout-problem-action" onClick={onReload}>Seite neu laden</button>;
      case "terms": return <button type="button" className="checkout-problem-action" onClick={() => termsRef.current?.focus()}>Zur Zustimmung</button>;
      case "contact": return <Link className="checkout-problem-action" href="/kontakt">AB3D kontaktieren</Link>;
      default: return null; // "retry": the payment button sits right below the message.
    }
  };

  return (
    <div ref={dialogRef} tabIndex={-1} className={`cart-drawer ${open ? "open" : ""}`} aria-hidden={!open} inert={!open} role={open ? "dialog" : undefined} aria-modal={open || undefined} aria-labelledby="cart-title">
      <div className="cart-head"><div><small>{reviewing ? "Sicher bezahlen" : "Deine Auswahl"}</small><h2 id="cart-title">{reviewing ? "Checkout" : "Warenkorb"}</h2></div><button type="button" onClick={onClose} aria-label="Warenkorb schliessen">×</button></div>
      {count > 0 && (
        <ol className="checkout-steps" aria-label="Bestellschritte">
          {STEPS.map((label, index) => (
            <li key={label} data-state={index < current ? "done" : index === current ? "current" : "next"} aria-current={index === current ? "step" : undefined}>
              <span aria-hidden="true">{index < current ? "✓" : index + 1}</span>{label}
            </li>
          ))}
        </ol>
      )}
      {reviewing ? (
        <div className="checkout-form" aria-busy={checkoutBusy || undefined}>
          <button type="button" className="checkout-back" onClick={() => goTo("cart")} disabled={checkoutBusy}>← Zurück zum Warenkorb</button>
          <section className="checkout-order" aria-labelledby="checkout-order-title">
            <h3 id="checkout-order-title">Deine Bestellung</h3>
            <ul className="checkout-review">
              {cartProducts.map((product) => {
                const choice = selectionFor(product);
                return <li key={product.id}><span>{cart[product.id]}× {product.name}<small>{choice.size} · {choice.color}</small></span><b>{formatChf.format(productPrice(product, choice.size, choice.color) * cart[product.id])}</b></li>;
              })}
            </ul>
            <Summary subtotal={subtotal} shipping={shipping} total={total} confirmed={shippingEstimate.confirmed} />
          </section>
          <ul className="checkout-next" aria-label="So geht es weiter">
            <li>Adresse und Zahlungsart gibst du im sicheren Shopify-Checkout ein.</li>
            <li>Dort siehst du den verbindlichen Endbetrag inklusive Versand, bevor du bezahlst.</li>
            <li>Kein Konto bei AB3D nötig.</li>
          </ul>
          <div className={`checkout-consent${termsHint && !termsAccepted ? " is-missing" : ""}`}>
            <label className="legal-consent">
              <input ref={termsRef} type="checkbox" required checked={termsAccepted} disabled={checkoutBusy} aria-invalid={termsHint && !termsAccepted ? true : undefined} aria-describedby={termsHint && !termsAccepted ? "checkout-terms-hint" : undefined} onChange={(event) => { onTerms(event.target.checked); if (event.target.checked) setTermsHint(false); }} />
              <span>Ich akzeptiere die <Link href="/recht/agb" target="_blank" rel="noopener noreferrer">AGB{NEW_TAB}</Link> und habe die <Link href="/recht/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung{NEW_TAB}</Link> gelesen.</span>
            </label>
            {termsHint && !termsAccepted && <p id="checkout-terms-hint" className="checkout-terms-hint" role="alert">Bitte bestätige zuerst die AGB und die Datenschutzerklärung.</p>}
            <p className="checkout-legal-links">Vor dem Kauf: <Link href="/recht/versand-rueckgabe" target="_blank" rel="noopener noreferrer">Versand und Rückgabe{NEW_TAB}</Link></p>
          </div>
          {openAttemptSince && !checkoutProblem && (
            <div className="checkout-attempt-note" role="note">
              <p>Ein früherer Checkout-Versuch vom {new Date(openAttemptSince).toLocaleString("de-CH", { dateStyle: "medium", timeStyle: "short" })} wurde nicht bestätigt. Falls du bei Shopify schon bezahlt hast, kontaktiere uns bitte, bevor du erneut bestellst. Ein neuer Klick prüft zuerst diesen Versuch und legt keinen zweiten an.</p>
              <Link className="checkout-attempt-contact" href="/kontakt">AB3D kontaktieren</Link>
            </div>
          )}
          {checkoutProblem && (
            <div className="checkout-problem" role="alert">
              <p>{checkoutProblem.message}</p>
              {problemAction(checkoutProblem)}
            </div>
          )}
          <button type="button" className="button primary full checkout-pay" onClick={pay} aria-disabled={!termsAccepted || checkoutBusy || undefined} aria-busy={checkoutBusy || undefined}>{checkoutBusy ? "Checkout wird vorbereitet …" : "Zahlung bei Shopify öffnen →"}</button>
          <small className="checkout-note">Mit diesem Klick öffnest du die geschützte Zahlungsseite von Shopify. Bezahlt wird erst dort; deine Produktauswahl bleibt mit AB3D verknüpft.</small>
        </div>
      ) : !count ? (
        <div className="empty-cart"><span aria-hidden="true">◯</span><p>Dein Warenkorb ist noch leer.</p><button type="button" onClick={onClose}>Kollektion ansehen</button></div>
      ) : (
        <>
          <div className="shipping-progress"><div><span>{subtotal >= freeFrom ? "Kostenloser Versand freigeschaltet" : `Noch ${formatChf.format(freeFrom - subtotal)} bis kostenloser Versand`}</span><b>{freeShippingProgress.toFixed(0)}%</b></div><i><b style={{ width: `${freeShippingProgress}%` }} /></i></div>
          <ul className="cart-items">
            {cartProducts.map((product) => {
              const choice = selectionFor(product);
              const unit = productPrice(product, choice.size, choice.color);
              const quantity = cart[product.id];
              return (
                <li className="cart-item" key={product.id}>
                  <div className="cart-thumb"><ProductPhoto product={product} color={choice.color} context="thumb" /></div>
                  <div className="cart-item-body">
                    <div className="cart-item-top"><strong>{product.name}</strong><b className="cart-line-total">{formatChf.format(unit * quantity)}</b></div>
                    <small>{choice.size} · {choice.color} · {formatChf.format(unit)} pro Stück</small>
                    <div className="cart-item-actions">
                      <div className="quantity"><button type="button" onClick={() => onQuantity(product.id, -1)} aria-label={`${product.name} Menge verringern`}>−</button><span aria-live="polite">{quantity}</span><button type="button" onClick={() => onQuantity(product.id, 1)} disabled={quantity >= MAX_CART_QUANTITY} aria-label={`${product.name} Menge erhöhen`}>+</button></div>
                      <button type="button" className="cart-remove" onClick={() => onRemove(product.id)} aria-label={`Entfernen: ${product.name}`}>Entfernen</button>
                    </div>
                    {quantity >= MAX_CART_QUANTITY && <small className="cart-limit">Höchstens {MAX_CART_QUANTITY} Stück pro Artikel und Bestellung.</small>}
                  </div>
                </li>
              );
            })}
          </ul>
          <Summary subtotal={subtotal} shipping={shipping} total={total} confirmed={shippingEstimate.confirmed} />
          <button type="button" className="button primary full" onClick={() => goTo("checkout")}>Sicher zum Checkout</button>
          <p className="cart-note">Du bleibst bis zum Bezahlen bei AB3D. Adresse und Zahlung folgen sicher im Shopify-Checkout.</p>
        </>
      )}
    </div>
  );
}

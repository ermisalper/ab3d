/**
 * Customer-facing next step when starting a checkout fails (UI only).
 *
 * The codes come unchanged from the existing checkout routes (handoff D.2):
 * `app/api/shopify/checkout/route.ts` (AB3D) and `app/api/cappatex/checkout/route.ts` (CAPPATEX).
 * This module never decides whether a purchase is allowed – the server does. It only picks wording
 * and the one action that helps the customer next. No prices, no retries on its own.
 */
export type CheckoutAction = "retry" | "cart" | "reload" | "terms" | "recheck" | "sign_in" | "contact" | "saved";
export type CheckoutProblem = { code: string; message: string; action: CheckoutAction };

/** Client-side codes for failures that never reached a server answer. */
export const CLIENT_CHECKOUT_CODES = { network: "network", invalidResponse: "invalid_response", unsupported: "unsupported_browser", storage: "checkout_storage_unavailable" } as const;

/** D.2 (07.12.): a checkout for the same attempt or saved state was already started. Never answered with a retry. */
export const CHECKOUT_PENDING_STATE = "checkout_pending";

const KEEP = "Deine Auswahl bleibt erhalten.";

const AB3D: Record<string, { action: CheckoutAction; message?: string }> = {
  // The operator has not opened sales yet: trying again cannot help, a question can.
  checkout_disabled: { action: "contact", message: `Bestellungen sind noch nicht freigeschaltet. Es wurde nichts bestellt oder bezahlt. ${KEEP}` },
  terms_required: { action: "terms", message: "Bitte bestätige zuerst die AGB und die Datenschutzerklärung." },
  // The server names the exact product, size and colour – keep its sentence and add the way out.
  variant_unavailable: { action: "cart" },
  invalid_item: { action: "reload", message: `Ein Artikel ist in dieser Ausführung nicht mehr erhältlich. Lade die Seite neu, damit dein Warenkorb mit der aktuellen Kollektion abgeglichen wird. ${KEEP}` },
  invalid_cart: { action: "cart", message: "Dein Warenkorb ist leer oder enthält zu viele verschiedene Artikel." },
  request_too_large: { action: "cart", message: "Dein Warenkorb ist zu gross für einen einzelnen Checkout. Bitte reduziere die Anzahl Artikel." },
  invalid_request: { action: "reload", message: `Der Warenkorb konnte nicht gelesen werden. Bitte lade die Seite neu. ${KEEP}` },
  invalid_origin: { action: "reload", message: `Die Anfrage wurde aus Sicherheitsgründen abgelehnt. Bitte lade die Seite neu. ${KEEP}` },
  // D.2 (07.12.): the same requestId is sent again, so the server either continues an unreserved attempt or answers "pending".
  checkout_failed: { action: "retry", message: `Der Shopify-Checkout konnte nicht bestätigt werden. Es wurde nichts bezahlt. ${KEEP} Ein neuer Versuch prüft zuerst, ob bereits ein Checkout begonnen wurde.` },
  invalid_checkout_url: { action: "retry", message: "Die Zahlungsseite konnte nicht sicher bestätigt werden. Es wurde nichts bezahlt. Bitte versuche es erneut." },
  network: { action: "retry", message: `Keine Verbindung zum Checkout. Bitte prüfe deine Internetverbindung. ${KEEP}` },
  invalid_response: { action: "retry", message: "Die Antwort des Checkouts war unvollständig. Es wurde nichts bezahlt. Bitte versuche es erneut." },
  unsupported_browser: { action: "contact", message: "Dein Browser kann den sicheren Checkout nicht vorbereiten. Es wurde nichts bezahlt. Bitte aktualisiere den Browser oder kontaktiere uns." },
  // Codex-Antwort 08.12.: without reliable storage no checkout starts – a lost requestId could create a second checkout.
  checkout_storage_unavailable: { action: "contact", message: `Dein Browser erlaubt dieser Seite gerade kein dauerhaftes Speichern (zum Beispiel wegen gesperrter Website-Daten). Ohne diesen Schutz starten wir keinen Checkout, damit keine doppelte Bestellung entsteht. Es wurde nichts bezahlt. ${KEEP} Erlaube Website-Daten für diese Seite oder kontaktiere uns.` },
};

const AB3D_PENDING = "Für diesen Warenkorb wurde bereits ein Checkout begonnen; ein zweiter wurde nicht angelegt. Bitte prüfe, ob du die Zahlung bei Shopify schon abgeschlossen hast, oder kontaktiere uns, bevor du erneut bestellst.";

const AB3D_FALLBACK = "Der sichere Checkout konnte nicht vorbereitet werden.";

export function ab3dCheckoutProblem(code: unknown, serverMessage?: unknown, state?: unknown): CheckoutProblem {
  // Pending first: it arrives with code "checkout_failed", but trying again cannot help – reconciling can.
  if (state === CHECKOUT_PENDING_STATE) return { code: CHECKOUT_PENDING_STATE, action: "contact", message: AB3D_PENDING };
  const key = typeof code === "string" ? code : "";
  const known = Object.hasOwn(AB3D, key) ? AB3D[key] : undefined;
  const server = typeof serverMessage === "string" && serverMessage.trim() ? serverMessage.trim() : "";
  if (key === "variant_unavailable") {
    return { code: key, action: "cart", message: `${server || "Ein Artikel ist in dieser Ausführung nicht verfügbar."} Entferne ihn im Warenkorb oder wähle in der Kollektion eine andere Farbe oder Grösse.` };
  }
  if (known?.message) return { code: key, action: known.action, message: known.message };
  return { code: key || "unknown", action: "retry", message: server || AB3D_FALLBACK };
}

/** CAPPATEX keeps the server's precise sentence (it names the changed side, price or release); only the next step is chosen here. */
const CAPPATEX_ACTIONS: Record<string, CheckoutAction> = {
  sign_in_required: "sign_in",
  terms_required: "terms",
  // The saved state may already have an unclear Shopify cart (F10): read the same saved state again before another attempt.
  checkout_failed: "recheck",
  invalid_origin: "reload",
  // Releases the operator has to grant first – retrying cannot help, a question can.
  checkout_disabled: "contact",
  profile_unapproved: "contact",
  shipping_unapproved: "contact",
  side_price_unapproved: "contact",
  sides_unapproved: "contact",
  multiside_checkout_pending: "contact",
  // Only a saved state of this account can be ordered: lead to the customer's own saved states, not to a question.
  prepared_checkout_required: "saved",
  account_changed: "saved",
};

export function cappatexCheckoutAction(code: unknown, state?: unknown): CheckoutAction {
  // D.2 (07.12.): a checkout for this saved state was already started – check it or ask, never start another.
  if (state === CHECKOUT_PENDING_STATE) return "contact";
  const key = typeof code === "string" ? code : "";
  // Everything else means the saved state, price, stock or a file changed: check the same saved state again.
  return Object.hasOwn(CAPPATEX_ACTIONS, key) ? CAPPATEX_ACTIONS[key] : "recheck";
}

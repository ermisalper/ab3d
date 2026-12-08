/** No automatic retries: a previous provider handoff must be reconciled first. */
export function checkoutPending() {
  return Response.json({ code: "checkout_failed", state: "checkout_pending", retryable: false,
    error: "Für diesen Stand wurde bereits ein Checkout begonnen. Bitte prüfe den vorhandenen Checkout oder kontaktiere uns vor einem neuen Versuch." },
  { status: 409, headers: { "Cache-Control": "no-store" } });
}

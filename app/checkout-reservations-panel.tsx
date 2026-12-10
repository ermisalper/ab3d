"use client";

import { useEffect, useState } from "react";
import type { BrandId } from "./brand";

/**
 * Offene Kaufversuche für den Betreiber – nur lesen (Übergabe D.2, Ergänzung 08.12., `GET /api/checkout-reservations`).
 * Zeigt Versuche ohne zugeordnete Bestellung, damit ein „Kontakt“-Fall gefunden und manuell abgeglichen werden kann.
 * Kein Speichern, kein Entsperren, kein „neuer Kauf“: dafür gibt es noch keinen Serververtrag. Kein Zahlungsnachweis.
 */
type Item = { variantId: string; sku: string; quantity: number };
export type CheckoutReservation = {
  brand: BrandId; sessionId: string; createdAt: number; state: string; ageSeconds: number;
  account: string | null; shopifyId: string | null; items: Item[] | null; reconciliation: "manual_review_required";
};
type ReservationPage = { reservations: CheckoutReservation[]; nextCursor: string | null; checkedAt: number };

const STATE_LABELS: Record<string, string> = {
  checkout_pending: "Reserviert – Antwort von Shopify unklar",
  checkout_created: "Checkout erstellt – keine Bestellung zugeordnet",
  prepared: "Vorbereitet – kein bestätigter Checkout",
};
const ERRORS: Record<number, string> = {
  400: "Die Abfrage wurde abgelehnt. Bitte lade die Seite neu.",
  401: "Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.",
  403: "Diese Übersicht ist nur für Betreiberkonten freigegeben.",
  404: "Diese Übersicht ist auf diesem Stand noch nicht verfügbar.",
  503: "Offene Kaufversuche sind vorübergehend nicht verfügbar. Es wurde nichts verändert.",
};
const PAGE_SIZE = 20;

const isItem = (value: unknown): value is Item => {
  const item = value as Partial<Item> | null;
  return !!item && typeof item.variantId === "string" && typeof item.sku === "string" && Number.isSafeInteger(item.quantity);
};
const isReservation = (value: unknown, brand: BrandId): value is CheckoutReservation => {
  const entry = value as Partial<CheckoutReservation> | null;
  return !!entry && entry.brand === brand && typeof entry.sessionId === "string" && entry.sessionId.length <= 80
    && Number.isSafeInteger(entry.createdAt) && typeof entry.state === "string" && Number.isSafeInteger(entry.ageSeconds)
    && (entry.account === null || entry.account === "***@***") && (entry.shopifyId === null || typeof entry.shopifyId === "string")
    && (entry.items === null || (Array.isArray(entry.items) && entry.items.every(isItem)))
    && entry.reconciliation === "manual_review_required";
};

/** Nur eine vollständige, ausdrücklich lesende Antwort wird angezeigt; alles andere gilt als unklar. */
export function parseReservationPage(body: unknown, brand: BrandId): ReservationPage | null {
  const page = body as { reservations?: unknown; nextCursor?: unknown; readOnly?: unknown; checkedAt?: unknown; providerVerified?: unknown } | null;
  if (!page || page.readOnly !== true || page.providerVerified !== false || !Array.isArray(page.reservations)
    || !(page.nextCursor === null || typeof page.nextCursor === "string") || !Number.isSafeInteger(page.checkedAt)) return null;
  if (!page.reservations.every((entry) => isReservation(entry, brand))) return null;
  return { reservations: page.reservations as CheckoutReservation[], nextCursor: page.nextCursor as string | null, checkedAt: page.checkedAt as number };
}

function age(seconds: number): string {
  if (seconds < 3600) return `vor ${Math.max(1, Math.floor(seconds / 60))} Min.`;
  if (seconds < 172_800) return `vor ${Math.floor(seconds / 3600)} Std.`;
  return `vor ${Math.floor(seconds / 86_400)} Tagen`;
}
const dateTime = (ms: number) => new Date(ms).toLocaleString("de-CH", { dateStyle: "medium", timeStyle: "short" });

export default function CheckoutReservationsPanel({ brand }: { brand: BrandId }) {
  const [entries, setEntries] = useState<CheckoutReservation[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Which page to show: cursor null = first page; revision forces a reload.
  const [page, setPage] = useState<{ cursor: string | null; revision: number }>({ cursor: null, revision: 0 });

  const load = (cursor: string | null) => {
    setBusy(true);
    setError(null);
    setPage((current) => ({ cursor, revision: current.revision + 1 }));
  };

  useEffect(() => {
    const controller = new AbortController();
    const { cursor } = page;
    const query = new URLSearchParams({ brand, limit: String(PAGE_SIZE) });
    if (cursor) query.set("cursor", cursor);
    fetch(`/api/checkout-reservations?${query}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]) })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!response.ok) { setError(ERRORS[response.status] || "Die Übersicht konnte nicht geladen werden. Es wurde nichts verändert."); return; }
        const parsed = parseReservationPage(body, brand);
        if (!parsed) { setError("Die Antwort war unvollständig und wird deshalb nicht angezeigt. Es wurde nichts verändert."); return; }
        setEntries((previous) => cursor ? [...previous, ...parsed.reservations.filter((entry) => !previous.some((known) => known.sessionId === entry.sessionId))] : parsed.reservations);
        setNextCursor(parsed.nextCursor);
        setCheckedAt(parsed.checkedAt);
      })
      .catch(() => { if (!controller.signal.aborted) setError("Keine Verbindung zur Übersicht. Bereits geladene Einträge bleiben sichtbar."); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [brand, page]);

  return (
    <section className="ops-reservations" aria-labelledby={`ops-reservations-${brand}`} aria-busy={busy || undefined}>
      <header>
        <h2 id={`ops-reservations-${brand}`}>Offene Kaufversuche</h2>
        <p>Kaufversuche ohne zugeordnete Bestellung – zum Beispiel, wenn eine Kundin oder ein Kunde nach „bereits begonnen“ Kontakt aufnimmt. <strong>Nur lesen:</strong> Diese Liste ist kein Zahlungsnachweis und gibt nichts frei.</p>
      </header>
      <div className="ops-reservations-bar">
        <span role="status">{busy ? "Wird geladen …" : checkedAt ? `${entries.length} geladen · Stand ${dateTime(checkedAt)}` : ""}</span>
        <button type="button" onClick={() => load(null)} disabled={busy}>Aktualisieren</button>
      </div>
      {error && <p className="ops-reservations-error" role="alert">{error}</p>}
      {!busy && !error && checkedAt && entries.length === 0 && <p className="ops-reservations-empty">Keine offenen Kaufversuche.</p>}
      {entries.length > 0 && (
        <ul className="ops-reservations-list">
          {entries.map((entry) => (
            <li key={entry.sessionId}>
              <p className="ops-reservations-state">{STATE_LABELS[entry.state] || `Status: ${entry.state}`}</p>
              <dl>
                <div><dt>Referenz</dt><dd><code>{entry.sessionId}</code></dd></div>
                <div><dt>Begonnen</dt><dd>{dateTime(entry.createdAt)} ({age(entry.ageSeconds)})</dd></div>
                <div><dt>Kunde</dt><dd>{entry.account ? "Konto (Adresse verborgen)" : "Gast"}</dd></div>
                <div><dt>Shopify-Kennung</dt><dd>{entry.shopifyId ? <code>{entry.shopifyId}</code> : "Keine gespeichert – im Shopify-Admin über Zeit und Positionen suchen"}</dd></div>
                <div><dt>Positionen</dt><dd>{entry.items
                  ? <ul>{entry.items.map((item) => <li key={item.variantId}>{item.quantity} × {item.sku}</li>)}</ul>
                  : "Nicht zuverlässig lesbar – im Shopify-Admin prüfen"}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}
      {nextCursor && <button type="button" className="ops-reservations-more" onClick={() => load(nextCursor)} disabled={busy}>Weitere laden</button>}
      <details className="ops-reservations-help">
        <summary>So gleichst du einen Kaufversuch ab</summary>
        <ol>
          <li>Referenz, Zeit und Positionen von hier notieren.</li>
          <li>Im Shopify-Admin Bestellungen und abgebrochene Checkouts dieser Zeit ansehen und Positionen, Betrag und Zahlungsstatus vergleichen. Kein Treffer heisst nicht sicher, dass kein bezahlbarer Checkout mehr existiert.</li>
          <li>Gibt es eine eindeutige Bestellung: intern festhalten und der Kundin oder dem Kunden bestätigen. Keine zweite Bestellung, Gutschrift oder Produktion anlegen.</li>
          <li>Ist es unklar oder noch bezahlbar: Der Versuch bleibt gesperrt. Zeit allein oder ein Kontakt hebt die Sperre nicht auf.</li>
          <li>Ein Ergebnis hier speichern und einen neuen Kauf freigeben geht noch nicht – dafür fehlt der Serververtrag (Übergabe D.2/D.3).</li>
        </ol>
      </details>
    </section>
  );
}

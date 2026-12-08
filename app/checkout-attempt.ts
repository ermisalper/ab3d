/**
 * Eine Checkout-Kennung (requestId, UUIDv4) je bewusst begonnenem AB3D-Checkout (Übergabe D.2, Ergänzung 07.12.).
 *
 * - Dieselbe Kennung bleibt bei Doppelklick, Timeout, Fehlern und Neuladen im selben Tab erhalten.
 *   Der Server reserviert damit höchstens einen Shopify-Checkout; eine Wiederholung prüft nur, ob schon einer begonnen wurde.
 * - Erst eine bestätigte Weiterleitung zu Shopify schliesst den Versuch ab; der nächste Checkout bekommt eine neue Kennung.
 * - Ein Kontowechsel setzt den alten Versuch nicht unter der neuen Identität fort.
 * - Ohne nutzbaren Speicher bleibt die Kennung nur für diese Seite erhalten.
 * Nie wird eine neue Kennung erzeugt, um einen Fehler zu umgehen. Kein Login, keine Zahlung, nur eine Zufallskennung.
 */
export const AB3D_CHECKOUT_ATTEMPT_KEY = "ab3d:checkout-attempt:v1";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type Attempt = { requestId: string; owner: string };
type AttemptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Kryptographisch zufällige UUIDv4 (crypto.randomUUID, sonst getRandomValues). */
export function randomUuidV4(source: Pick<Crypto, "getRandomValues"> & { randomUUID?: () => string } = globalThis.crypto): string {
  if (typeof source.randomUUID === "function") return source.randomUUID();
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Wem der Versuch gehört: Gast oder ein Konto. Nur zum Erkennen eines Wechsels; die Adresse selbst wird nicht gespeichert
 * (FNV-1a, kein Sicherheitsmerkmal – die Absicherung macht der Server).
 */
export function checkoutOwnerKey(email: string | null | undefined): string {
  const normalized = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!normalized) return "guest";
  let hash = 0x811c9dc5;
  for (let index = 0; index < normalized.length; index++) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `account:${hash.toString(16).padStart(8, "0")}`;
}

function readAttempt(storage: AttemptStorage | null): Attempt | null {
  if (!storage) return null;
  try {
    const parsed: unknown = JSON.parse(storage.getItem(AB3D_CHECKOUT_ATTEMPT_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    const { requestId, owner } = parsed as Partial<Attempt>;
    return typeof requestId === "string" && UUID_V4.test(requestId) && typeof owner === "string" && owner ? { requestId, owner } : null;
  } catch {
    return null;
  }
}

export function createCheckoutAttempts(storage: AttemptStorage | null, newId: () => string = randomUuidV4) {
  let memory: Attempt | null = null;
  return {
    /** Kennung des laufenden Versuchs für diese Identität; legt nur dann eine neue an, wenn keiner läuft oder das Konto gewechselt hat. */
    current(owner: string): string {
      const stored = readAttempt(storage) ?? memory;
      if (stored && stored.owner === owner) { memory = stored; return stored.requestId; }
      const requestId = newId().toLowerCase();
      if (!UUID_V4.test(requestId)) throw new Error("checkout_request_id_invalid");
      memory = { requestId, owner };
      try { storage?.setItem(AB3D_CHECKOUT_ATTEMPT_KEY, JSON.stringify(memory)); } catch { /* Speicher gesperrt: Kennung bleibt für diese Seite. */ }
      return requestId;
    },
    /** Nur nach einer bestätigten Weiterleitung zu Shopify aufrufen. */
    complete(): void {
      memory = null;
      try { storage?.removeItem(AB3D_CHECKOUT_ATTEMPT_KEY); } catch { /* nichts gespeichert */ }
    },
  };
}

/** sessionStorage des Tabs, falls nutzbar. */
export function tabStorage(): AttemptStorage | null {
  try { return typeof window !== "undefined" && window.sessionStorage ? window.sessionStorage : null; } catch { return null; }
}

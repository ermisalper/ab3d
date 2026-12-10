/**
 * Eine Checkout-Kennung (requestId, UUIDv4) je bewusst begonnenem AB3D-Checkout (Übergabe D.2).
 *
 * - Dieselbe Kennung bleibt bei Doppelklick, Timeout, Fehlern, Neuladen, neuem Tab und Browser-Neustart erhalten.
 *   Der Server reserviert damit höchstens einen Shopify-Checkout; eine Wiederholung prüft nur, ob schon einer begonnen wurde.
 * - Gespeichert wird je Konto bzw. Gast getrennt (Codex-Antwort 08.12., Punkt 2): Ein Kontowechsel setzt den alten Versuch
 *   nicht unter der neuen Identität fort und vergisst ihn auch nicht.
 * - Ein Versuch mit unklarem Ausgang (keine Verbindung, unklare Antwort, Server meldet „bereits begonnen“) bleibt sichtbar,
 *   bis eine bestätigte Weiterleitung zu Shopify ihn abschliesst. Erst der nächste bewusste Checkout bekommt eine neue Kennung.
 * - Lässt sich die Kennung nicht zuverlässig speichern und zurücklesen, beginnt kein Checkout (Codex-Antwort 08.12., Punkt 1).
 *   Es wird nie still eine neue Kennung erzeugt, um einen Fehler zu umgehen.
 * Kein Login, keine Zahlung, nur eine Zufallskennung. Eine bestätigte Weiterleitung ist kein Zahlungsnachweis.
 */
export const AB3D_CHECKOUT_ATTEMPT_KEY = "ab3d:checkout-attempts:v2";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const OWNER = /^(?:guest|account:[0-9a-f]{8})$/;
const MAX_OWNERS = 8;

export type CheckoutAttempt = { requestId: string; startedAt: number; unclear: boolean };
type AttemptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type AttemptMap = Record<string, CheckoutAttempt>;

export class CheckoutStorageUnavailable extends Error {
  constructor() { super("checkout_storage_unavailable"); }
}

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

function validAttempt(value: unknown): value is CheckoutAttempt {
  if (!value || typeof value !== "object") return false;
  const { requestId, startedAt, unclear } = value as Partial<CheckoutAttempt>;
  return typeof requestId === "string" && UUID_V4.test(requestId) && Number.isSafeInteger(startedAt) && (startedAt as number) > 0
    && typeof unclear === "boolean";
}

/** Liest alle gespeicherten Versuche; beschädigte Einträge werden ignoriert. Wirft, wenn der Speicher nicht lesbar ist. */
function readMap(storage: AttemptStorage): AttemptMap {
  const raw = storage.getItem(AB3D_CHECKOUT_ATTEMPT_KEY);
  let parsed: unknown = null;
  try { parsed = JSON.parse(raw || "null"); } catch { parsed = null; }
  const map: AttemptMap = {};
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [owner, attempt] of Object.entries(parsed)) if (OWNER.test(owner) && validAttempt(attempt)) map[owner] = { ...attempt };
  }
  return map;
}

/** Schreibt und liest zurück. Stimmt das Ergebnis nicht, gilt der Speicher als unzuverlässig. */
function writeMap(storage: AttemptStorage, map: AttemptMap): void {
  const owners = Object.keys(map).sort((a, b) => map[b].startedAt - map[a].startedAt).slice(0, MAX_OWNERS);
  const serialized = JSON.stringify(Object.fromEntries(owners.map((owner) => [owner, map[owner]])));
  if (owners.length) storage.setItem(AB3D_CHECKOUT_ATTEMPT_KEY, serialized); else storage.removeItem(AB3D_CHECKOUT_ATTEMPT_KEY);
  const back = storage.getItem(AB3D_CHECKOUT_ATTEMPT_KEY);
  if (owners.length ? back !== serialized : back !== null) throw new CheckoutStorageUnavailable();
}

export function createCheckoutAttempts(storage: AttemptStorage | null, newId: () => string = randomUuidV4, now: () => number = Date.now) {
  const guarded = <T>(work: (store: AttemptStorage) => T): T => {
    if (!storage) throw new CheckoutStorageUnavailable();
    try { return work(storage); } catch (error) {
      if (error instanceof Error && error.message === "checkout_request_id_invalid") throw error;
      throw new CheckoutStorageUnavailable();
    }
  };
  return {
    /**
     * Kennung des laufenden Versuchs dieser Identität; legt nur dann eine neue an, wenn keiner läuft.
     * Wirft `CheckoutStorageUnavailable`, wenn sie nicht zuverlässig gespeichert werden kann – dann beginnt kein Checkout.
     */
    current(owner: string): string {
      return guarded((store) => {
        const map = readMap(store);
        if (map[owner]) return map[owner].requestId;
        const requestId = newId().toLowerCase();
        if (!UUID_V4.test(requestId)) throw new Error("checkout_request_id_invalid");
        map[owner] = { requestId, startedAt: now(), unclear: false };
        writeMap(store, map);
        return requestId;
      });
    },
    /** Ausgang unklar (keine Verbindung, unklare Antwort, „bereits begonnen“): Versuch sichtbar halten. */
    markUnclear(owner: string): void {
      guarded((store) => {
        const map = readMap(store);
        if (!map[owner] || map[owner].unclear) return;
        map[owner] = { ...map[owner], unclear: true };
        writeMap(store, map);
      });
    },
    /** Offener Versuch mit unklarem Ausgang für diese Identität, sonst null. Liest nur; ein gesperrter Speicher ergibt null. */
    unclear(owner: string): CheckoutAttempt | null {
      if (!storage) return null;
      try { const attempt = readMap(storage)[owner]; return attempt?.unclear ? attempt : null; } catch { return null; }
    },
    /** Nur nach einer bestätigten Weiterleitung zu Shopify aufrufen. Andere Identitäten bleiben unberührt. */
    complete(owner: string): void {
      guarded((store) => {
        const map = readMap(store);
        if (!map[owner]) return;
        delete map[owner];
        writeMap(store, map);
      });
    },
  };
}

/** Dauerhafter Browserspeicher (localStorage), nur wenn Schreiben, Zurücklesen und Löschen tatsächlich funktionieren. */
export function durableStorage(): AttemptStorage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const store = window.localStorage;
    const probe = `${AB3D_CHECKOUT_ATTEMPT_KEY}:probe`;
    const value = `probe-${Date.now()}`;
    store.setItem(probe, value);
    const back = store.getItem(probe);
    store.removeItem(probe);
    return back === value && store.getItem(probe) === null ? store : null;
  } catch {
    return null;
  }
}

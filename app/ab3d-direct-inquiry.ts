import { TOKEN_PACK_RELEASES } from "./token-pack-releases";

/**
 * Start von AB3D (Entscheid des Betreibers vom 23.12.2026): Neue Kunden fragen per WhatsApp oder E-Mail an.
 * Ohne freigegebenes Tokenpaket kann ein neues Konto kein Modell erstellen. Sobald ein Paket freigegeben ist,
 * zeigt das Studio wieder den normalen Weg; Konten mit Guthaben oder Launch-Pass haben ihn immer.
 */
export const TOKEN_SALES_OPEN = TOKEN_PACK_RELEASES.length > 0;

export function directInquiryOnly(account: { signedIn: boolean; unlimited: boolean; tokenBalance: number | null }, salesOpen = TOKEN_SALES_OPEN): boolean {
  if (salesOpen) return false;
  return !account.signedIn || (!account.unlimited && account.tokenBalance === 0);
}

/** Text, den der Kunde selbst in WhatsApp oder im E-Mail-Programm sieht, ergänzt und abschickt. */
export function directInquiryText(plan: { product: string; idea: string; choices: readonly string[]; look: readonly string[]; photo: boolean }): string {
  const idea = plan.idea.trim();
  return [
    "Hallo Berk, ich möchte bei AB3D unverbindlich ein eigenes Objekt anfragen.",
    "",
    `Produkt: ${plan.product}`,
    ...(idea ? [`Idee: ${idea}`] : []),
    ...(plan.choices.length ? [`Meine Auswahl: ${plan.choices.join(" · ")}`] : []),
    ...(plan.look.length ? [`Stil, Oberfläche und Farbe: ${plan.look.join(" · ")}`] : []),
    ...(plan.photo ? ["Mein Foto hänge ich an."] : []),
    "Gewünschte Grösse: ",
  ].join("\n");
}

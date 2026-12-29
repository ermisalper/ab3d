/**
 * Start von AB3D (Entscheide des Betreibers vom Dezember 2026): Kunden fragen per WhatsApp oder E-Mail an, und Tokens
 * gelten nur für KI-Motive bei CAPPATEX. Bewusst nicht an die Freigabe der Tokenpakete gekoppelt, damit diese den Start
 * von AB3D nicht nebenbei ändert. Nur der Launch-Pass behält die Modellerstellung. Das hier ist die Anzeige;
 * die verbindliche Sperre gehört auf den Server.
 */
export const AB3D_SELF_SERVICE_OPEN: boolean = false;

export function directInquiryOnly(account: { signedIn: boolean; unlimited: boolean; tokenBalance: number | null }, selfServiceOpen = AB3D_SELF_SERVICE_OPEN): boolean {
  if (selfServiceOpen) return false;
  return !account.signedIn || (!account.unlimited && account.tokenBalance !== null);
}

/** Wofür Tokens beim Start gelten. Steht überall, wo Tokens gezeigt oder verkauft werden. */
export const START_TOKEN_NOTE = "Tokens gelten beim Start nur für KI-Motive bei CAPPATEX. Eigene 3D-Objekte fragst du bei AB3D per WhatsApp oder E-Mail an, ohne Tokens.";
/** Dieselbe Regel auf CAPPATEX-Seiten, ohne Verweis auf das Angebot von AB3D. */
export const CAPPATEX_TOKEN_NOTE = "Tokens gelten beim Start nur für KI-Motive bei CAPPATEX: ein Token pro Motiv. Eigene Bilder brauchen keine Tokens.";
export const START_TOKEN_RULES: ReadonlyArray<readonly [string, string]> = [["1 Token", "KI-Motiv bei CAPPATEX"]];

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

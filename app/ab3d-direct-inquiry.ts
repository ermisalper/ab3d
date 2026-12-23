/**
 * Start von AB3D (Entscheid des Betreibers vom 23.12.2026): Neue Kunden fragen per WhatsApp oder E-Mail an.
 * Bewusst nicht an die Tokenpakete gekoppelt: Diese werden für die KI-Motive von CAPPATEX vorbereitet, und ihre
 * Freigabe soll den Start von AB3D nicht nebenbei ändern. Konten mit Guthaben oder Launch-Pass behalten die Modellerstellung.
 */
export const AB3D_SELF_SERVICE_OPEN: boolean = false;

export function directInquiryOnly(account: { signedIn: boolean; unlimited: boolean; tokenBalance: number | null }, selfServiceOpen = AB3D_SELF_SERVICE_OPEN): boolean {
  if (selfServiceOpen) return false;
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

import type { Metadata } from "next";
import LegalShell, { type LegalPageProps } from "../legal-shell";

export const metadata: Metadata = { title: "Design-Tokenpakete | AB3D" };

export default function TokenPackConditions({ brand = "ab3d" }: LegalPageProps = {}) {
  return <LegalShell brand={brand} title="Einmalige Design-Tokenpakete" intro="Tokens für einzelne KI-Aktionen kaufen, ohne ein Creator-Abo abzuschliessen.">
    <section><h2>Dein einmaliger Kauf</h2><p>Vor dem Kauf siehst du die Anzahl der Design-Tokens, den Paketpreis in CHF und dein Rechnungsland. Das Paket ist eine einmalige Zahlung; es entsteht kein Abonnement und keine automatische Verlängerung. Der verbindliche Gesamtbetrag wird vor der Zahlung bei Shopify angezeigt.</p></section>
    <section><h2>Gutschrift nach der Zahlung</h2><p>Die Tokens werden nach bestätigter und zugeordneter Zahlung deinem angemeldeten AB3D-Konto einmalig gutgeschrieben. Ein gestarteter Checkout oder eine Rückkehr auf die Website ist keine Zahlungsbestätigung. Bei einer verzögerten oder unklaren Bestätigung wird der Kauf geprüft; wiederholte Zahlungsbenachrichtigungen erzeugen keine zusätzliche Gutschrift.</p></section>
    <section><h2>Wofür du Tokens verwendest</h2><p>Tokens werden für die jeweils freigegebenen KI- und Druckaufbereitungsaktionen verwendet. Den Tokenbedarf siehst du vor dem Start der jeweiligen Aktion. Ein Paket allein schaltet keine zusätzlichen Dateidownloads oder Abo-Leistungen frei. Die Freigaben deines Kontos gelten weiterhin.</p></section>
    <section><h2>Gültigkeit und Rückzahlung</h2><ul>
      <li><b>Kein Ablaufdatum:</b> Nicht gebrauchte Tokens verfallen nicht.</li>
      <li><b>Kein Motiv entstanden:</b> Schlägt die Erstellung fehl, erhältst du den Token automatisch zurück.</li>
      <li><b>Motiv gefällt dir nicht:</b> Der Token ist verbraucht, weil die Erstellung ausgeführt wurde.</li>
      <li><b>Paket ganz ungebraucht:</b> Auf Anfrage innert 14 Tagen nach dem Kauf zahlen wir dir den Kaufpreis zurück. Die Tokens des Pakets ziehen wir dabei von deinem Guthaben ab.</li>
      <li><b>Paket teilweise gebraucht:</b> Der Kaufpreis wird nicht zurückgezahlt, auch nicht anteilig. Die restlichen Tokens bleiben gültig.</li>
      <li><b>Fehler von uns:</b> Falsche Abzüge oder Gutschriften korrigieren wir immer.</li>
    </ul><p>Für eine Rückzahlung melde dich bitte über die Kontaktseite und nenne die Shopify-Bestellreferenz und deine Konto-E-Mail. Tokens sind kein Zahlungsmittel. Zurückgezahlt wird der Kaufpreis des Pakets, einzelne Tokens werden nicht ausgezahlt.</p></section>
    <section><h2>Fragen zu einem Kauf</h2><p>Bitte nenne bei einer fehlenden Gutschrift die Shopify-Bestellreferenz und die verwendete Konto-E-Mail. Der Kaufstatus lässt sich im Konto aktualisieren. Kontaktmöglichkeiten findest du auf der Kontaktseite und im Impressum. Gesetzliche Rechte bleiben vorbehalten.</p></section>
  </LegalShell>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireChatGPTUser } from "../../chatgpt-auth";
import { generationAccess } from "../../cappatex-generation-access";
import Operations from "./operations";
import CheckoutReservationsPanel from "../../checkout-reservations-panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Betriebsprüfung | CAPPATEX", robots: { index: false, follow: false } };
export default async function OperationsPage() {
  const user = await requireChatGPTUser("/cappatex/betrieb");
  if (!generationAccess(user.email, "owner", process.env.CAPPATEX_GENERATION_ALLOWED_EMAILS).allowed) redirect("/cappatex/konto");
  return <main id="main-content" className="cappatex-ops-page">
    <header className="cappatex-ops-head">
      <nav className="cappatex-ops-nav" aria-label="Betreiberbereich"><Link href="/cappatex/konto">← Mein Konto</Link><Link href="/cappatex">CAPPATEX Studio</Link></nav>
      <p className="eyebrow">Nur für den Betreiber</p><h1>Bestellungen im Blick</h1>
      <p>Prüfe Freigaben und Aufträge, die deine Aufmerksamkeit brauchen. Hier werden keine Bestellungen oder Produktionsaufträge ausgelöst.</p>
    </header>
    <Operations />
    <CheckoutReservationsPanel brand="cappatex" />
  </main>;
}

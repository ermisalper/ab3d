import Link from "next/link";
import SiteHeader from "../../../site-header";
import { getChatGPTUser } from "../../../chatgpt-auth";
import PreparedReview from "./review";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deine Bestellung | CAPPATEX", robots: { index: false, follow: false } };
export default async function PreparationPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getChatGPTUser()]);
  return <main id="main-content" className="cappatex-page cappatex-order-page">
    <SiteHeader area="cappatex" userName={user?.fullName || user?.displayName || null} />
    <div className="cappatex-preparation cappatex-preparation-review">
      <header className="cappatex-review-head">
        <nav className="cappatex-review-nav" aria-label="Zurück"><Link className="text-link" href="/cappatex#studio">← Zurück zum Studio</Link></nav>
        <h1>Deine Bestellung</h1>
      </header>
      <PreparedReview id={id} />
    </div>
  </main>;
}

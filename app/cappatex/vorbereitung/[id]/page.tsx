import Link from "next/link";
import PreparedReview from "./review";

export const metadata = { title: "Gespeicherte Druckseiten | CAPPATEX", robots: { index: false, follow: false } };
export default async function PreparationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <main id="main-content" className="cappatex-preparation cappatex-preparation-review">
    <header className="cappatex-review-head">
      <nav className="cappatex-review-nav" aria-label="Zurück und gespeicherte Gestaltungen">
        <Link className="text-link" href="/cappatex#studio">← Zurück zum CAPPATEX Studio</Link>
        <Link className="text-link" href="/cappatex/gestaltungen">Alle meine Gestaltungen</Link>
      </nav>
      <p className="eyebrow">CAPPATEX · Druckvorbereitung</p><h1>Deine gespeicherten Druckseiten</h1>
      <p>Motiv, Platzierung und Druckdatei bleiben für jede Seite zusammen gespeichert.</p>
    </header>
    <PreparedReview id={id} />
  </main>;
}

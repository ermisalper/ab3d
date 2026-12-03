import Link from "next/link";
import LegalShell, { type LegalPageProps, legalBase } from "./legal-shell";

const cards = [
  ["Impressum", "Wer AB3D und CAPPATEX betreibt und wie du uns erreichst.", "/impressum"],
  ["Datenschutz", "Welche Daten wir wofür verarbeiten und welche Rechte du hast.", "/datenschutz"],
  ["Allgemeine Geschäftsbedingungen", "Regeln für Kollektion, individuelle 3D-Produkte, KI-Designs und Abos.", "/agb"],
  ["Versand & Rückgabe", "Liefergebiete, Kosten, Fertigungszeiten, Schäden und Rückgaben.", "/versand-rueckgabe"],
  ["KI & Produktsicherheit", "Verantwortung für Uploads, Designprüfung, Material- und Sicherheitshinweise.", "/ki-produktsicherheit"],
  ["Design-Tokenpakete", "Einmalige Tokenkäufe, Zahlungsbestätigung und Gutschrift im Konto.", "/tokenpakete"],
] as const;

export default function LegalOverviewPage({ brand = "ab3d" }: LegalPageProps = {}) {
  return (
    <LegalShell brand={brand} title="Rechtlich klar. Verständlich erklärt." intro="Hier findest du die Regeln für beide Marken: individuelle 3D-Objekte von AB3D und Print-on-Demand-Produkte von CAPPATEX.">
      <section>
        <h2>Alles an einem Ort</h2>
        <p>Diese Dokumente bilden den Arbeitsstand für den geplanten Schweizer Shop. Sie sind bewusst in verständlicher Sprache geschrieben und orientieren sich an den tatsächlichen Abläufen der Website.</p>
        <div className="legal-card-grid">
          {cards.map(([title, text, path]) => <Link href={`${legalBase(brand)}${path}`} key={path}><b>{title}</b><span>{text}</span><i>Öffnen →</i></Link>)}
        </div>
      </section>
      <section className="legal-action-box">
        <h2>Vor dem öffentlichen Start noch erforderlich</h2>
        <ul>
          <li>Vollständigen Namen beziehungsweise Firma und Rechtsform bestätigen.</li>
          <li>Ladungsfähige Geschäftsadresse ergänzen.</li>
          <li>UID- und MWST-Nummer ergänzen, sofern vorhanden beziehungsweise erforderlich.</li>
          <li>Freiwillige Rückgabefrist und genaue Abo-Kündigungsregeln festlegen.</li>
          <li>Finale rechtliche Prüfung für das konkrete Unternehmen und Sortiment durchführen lassen.</li>
        </ul>
      </section>
    </LegalShell>
  );
}

# CAPPATEX zuerst · Startcheckliste für Berk

Stand 27.12.2026. Ziel ist ein kleiner Schweizer Pilot bis Monatsende.
AB3D bleibt vorerst zurückgestellt. Die Freigabe hängt von den folgenden
Nachweisen ab. Heute ist das Studio für den Verkauf gesperrt.

## Was ich geprüft habe

- [GitHub main](https://github.com/ermisalper/ab3d/commit/397c3ecc3888e21bf5badfb21e14a081287db3a9)
  steht seit 10.12. auf `397c3ec`. Die [Frontend-Änderungen von Claude](https://github.com/ermisalper/ab3d/pull/14)
  und [Katalogtrennung von Codex](https://github.com/ermisalper/ab3d/pull/13)
  sind Entwürfe. Der gemeinsame lokale Branch `codex/summary-release-2026-12-25`
  stand bei Prüfungsbeginn auf `659e8c0`. Anwendungscode `411c727`,
  1’336 Offline-Tests bei der [vorigen Endabnahme](ABLAUF-PRUEFUNG-2026-12.md).
- Die [gehostete Seite](https://ab3d-swiss-design.berk-ermis.chatgpt.site/cappatex)
  zeigt die ältere Gestaltung mit AB3D-Navigation. Fertige Artikel sind sichtbar
  und verlinken direkt zu Shopify. Unter «Produkt» erscheint die Sperrmeldung
  für Blankos. Der [neue lokale Stand](http://127.0.0.1:3196/cappatex)
  hat eine eigene CAPPATEX-Navigation, einen klaren Einstieg und drei Schritte.
  Die lokale Vorschau läuft mit abgeschaltetem Shopify-Zugang.
- Die Startseite wechselt von Alpine Bloom auf Orbit 03. Das ist eine
  Beispielanimation. Die eigentliche Druckplatzierung erfolgt im Studio.
  Im lokalen Browser verschiebt «Produkt» bei etwa 990 px Breite die
  Sperrmeldung hinter die Kopfzeile. [Claude sollte das Scrollziel prüfen](../app/cappatex/cappatex-designer.tsx#L663).
  Bei leerem Katalog sollen Hinweis und nächste Aktion sichtbar bleiben.
  Die Startseite sollte vor dem Erstellen eines kostenpflichtigen Motivs
  erklären, ob für dieses Motiv aktuell eine Produktwahl möglich ist.
- Heute erneut 111 Browserprüfungen mit Testdaten bestanden. Die Vorderseite
  des weissen Gildan 64000 in S wurde bei 320, 390 und 1440 px mit der
  berechneten Druckposition verglichen. Die grösste Abweichung betrug
  0,56 CSS-Pixel. Zusätzlich bestanden 40 Geometrieprüfungen für Weiss und
  Schwarz in S bis 2XL mit vier Bildformaten. Die Rückseite wurde am
  Tanktop geprüft. Beim Gildan ist nur die Vorderseite registriert.
  Die [Bildvorschau](../app/cappatex-design-profiles.ts#L38) nutzt ein
  Referenzfoto in L mit eigener Druckfläche je Grösse. Ausdruck und Waschtest
  stehen aus.
- Der letzte Vorschaunachweis ist am 22.12. um 20:43 Uhr Schweizer Zeit
  abgelaufen. Das Verkaufs- und das Versandregister sind leer. Die separate
  Katalogberechtigung für den API-Audit fehlt lokal.
  Der [Shopify-Beleg vom 22.12.](evidence/cappatex-shopify-admin-2026-12-22.json)
  zeigt für den Pilot 10 passende Varianten, Entwurf, CHF 0.00, Bestand 0 und
  «Pause and Build». Dieser Stand muss vor einem Verkauf neu abgeglichen werden.

## Printify nach der Anmeldung · 26.12.2026, 19:41 Uhr Schweizer Zeit

- Der [CAPPATEX-Pilot](https://printify.com/app/product-details/6ac927b73b3a3e64620a53a3?fromProductsPage=1)
  im Shop `23104859` ist unveröffentlicht und im Shop ausgeblendet. Das
  Produkt ist Gildan 64000 (Modell 145) bei OPT OnDemand (Anbieter 30).
  Alle zehn ausgewählten Varianten sind auf Lager. Die 10 SKUs, Farben und
  Grössen stimmen mit dem lokalen Register und dem Shopify-Beleg vom 22.12.
  überein. Das ist ein aktueller Printify-Abgleich mit einem älteren
  Shopify-Stand. Die Printify-Varianten-IDs waren in der Tabelle nicht sichtbar.
- Der Einkaufspreis beträgt je Variante USD 8.90. Der Anbieter nennt für
  die Schweiz Standardversand mit 5–15 Werktagen, USD 8.49 für das erste
  und USD 1.19 für jedes weitere Shirt. Das ergibt USD 17.39 für ein
  Shirt inklusive Anbieterversand vor weiteren Kosten. Der Printify-
  Versandrechner für Shopify ist aus. Der Shopify-Tarif bleibt separat
  zu prüfen. [OPT OnDemand, EFTA](https://printify.com/shipping-rates/opt-ondemand/)
- Der Editor zeigt für L vorne und hinten 4’200 × 4’800 px, beide Ärmel
  je 1’181 × 1’050 px und das Innenetikett 750 × 750 px bei 300 dpi.
  Die Vorderseite verwendet die transparente Blanko-Datei. Printify
  verkleinert das Motiv bei S und M. Die [Skalierungsregel](https://help.printify.com/hc/en-us/articles/4483635618961-Will-my-design-be-scaled-up-or-down-based-on-the-garment-size)
  ersetzt keine Einzelprüfung der exakten Pixelmasse je Variante.
  Beide Frontfotos in L (Weiss und Schwarz) stimmen per SHA-256 und
  Abmessungen mit den lokal hinterlegten Referenzdateien überein.
- Die Schicht «Care Instructions» ist beim bedruckten Innenetikett als
  Pflichtschicht markiert. Printify beschreibt diese Vorgabe für ein
  [individuell bedrucktes Innenetikett](https://help.printify.com/hc/en-us/articles/9691640023185-How-can-I-create-a-custom-neck-label).
  Für den Pilot bleibt das vorhandene Herstelleretikett vorgesehen.
  Ob der API-Entwurf mit ausschliesslich Vorderseitendruck eine weitere
  Schicht zurückliefert, muss separat belegt werden.
- [Auftragseinstellungen](https://printify.com/app/store/settings/order-settings)
  für normale und personalisierte Bestellungen stehen auf manuell.
  Automatisches Routing ist aus. Das Dashboard zeigt zugleich «Connect your
  Shopify store». Die laufende Shopify-Verbindung und der Ausschluss
  eines doppelten Imports müssen gesondert geprüft werden.
- Der [Gildan-Katalog](https://printify.com/app/products/145/gildan/unisex-softstyle-t-shirt)
  führt OPT OnDemand mit 9.1 und Textildruck Europa mit 8.4 im Printify-Ranking.
  Beide bieten DTG. Bei Textildruck Europa beginnt der Preis für Weiss und
  Schwarz bei USD 9.28. Das Ranking ersetzt keinen Musterdruck.
  Dieser Leseabgleich erneuert keine Freigabe.

## Pilotentscheid und API-Abgleich · 27.12.2026

Berk hat OPT OnDemand, Gildan 64000, Weiss und Schwarz, ausschliesslich
Vorderseite und Schweiz bestätigt. Das ist der Umfang für die Vorbereitung.
Preis, Verkauf, Produktion und Veröffentlichung brauchen eigene Freigaben.

Unter [Connections](https://printify.com/app/account/api) ist «CAPPATEX
Katalogprüfung» vorhanden. Der bereits lokal hinterlegte Lesezugang hat
funktioniert. Die [Prüfung](PRINTIFY-REVALIDIERUNG-2026-12.md) um 18:47 UTC
betraf nur dieses Shirt. Alle zehn Varianten sind verfügbar. Die IDs, SKUs,
Farben, Grössen, Frontflächen und beide Referenzfotos stimmen. Die Schweizer
Anbietertarife sind für jede Variante bestätigt. Der Shopify-Abgleich beruht
auf dem Admin-Beleg vom 22.12. Der Pilot hat keine native Produktverknüpfung.

**Pflegeetikett:** Auf dem bestehenden Blanko liefert Printify neben der
Front eine eigene Nackenebene. Das korrigiert die Annahme vom 26.12.
Die Kundenauswahl bleibt auf die Vorderseite beschränkt. Beide derzeitigen
Entwurfsprüfungen blockieren die zusätzliche Ebene. Die vollständige
Etikettprüfung und die Antwort auf einen individuellen Entwurf fehlen noch.
[Technischer Befund](CAPPATEX-FIRST-BLANK.md#vorlage-und-gespeicherte-einstellungen)

## Nächster Schritt für Berk · Shopify lesen

1. In Codex die Browserberechtigungen für `accounts.shopify.com` prüfen.
   Die gespeicherte Sperre verhindert derzeit die Anmeldung. Den Zugriff
   für die Shopify-Anmeldung erlauben.
2. Das [Pilotprodukt im Shopify-Admin](https://admin.shopify.com/store/1hagfh-b0/products/15925915418998)
   öffnen und bei Bedarf anmelden. «Freigegeben» im Chat genügt.
3. Codex prüft den Produktstatus, die zehn Varianten, die Blankokollektion,
   den Verkaufskanal, das CH-Versandprofil und die Importtrennung. Dafür
   genügt die Ansicht. Die letzte Shopify-Bestätigung stammt vom 22.12.

**Lokale Schutzregeln.** Der Verkaufskatalog schliesst Vorlagen mit
zusätzlichem Druckinhalt oder nativer Verknüpfung aus. Der Zahlungswebhook
prüft alle Vorlagen erneut, bevor er das erste Motiv hochlädt. Ein neu
verknüpfter Entwurf stoppt den Auftrag. Für das Gildan-Profil gilt nur CH,
auch in gemischten Warenkörben. Die Gestaltungsansicht hat eigene Nachweise.
Ein erneuter Test von Printify allein verlängert deren Gültigkeit nicht.

## Reihenfolge bis zum Start

1. **Berk · Umfang bestätigt.** Gildan 64000, Weiss und Schwarz, S bis 2XL,
   Vorderseite, Direktdruck, Schweiz. Einzelversand bleibt der Vorschlag
   für die erste Tarifprüfung.
2. **Codex · Printify-Lesezugriff geprüft.** Produkt und Anbieterdaten sind
   abgeglichen. Offen sind eine aktuelle Shopify-Prüfung, die genaue
   Behandlung des Pflegeetiketts und die Importtrennung im Bestellablauf.
3. **Berk und Codex · Hosting entscheiden.** Die bestehende Site braucht vor
   jedem Update eine vollständige Sicherung von Datenbank und Dateien samt
   getesteter Rückspielung. Der Support verlangt für seinen Exportweg eine
   vorherige Bereitstellung eigener Logik. Deshalb bleibt das Update blockiert.
   Als Alternative einen getrennten CAPPATEX-Start mit eigenem Backup und
   Wiederherstellung prüfen. Vorher klären, wie bestehende Konten, Guthaben,
   Abos, Motive und Dateien erhalten und übernommen werden. Eine leere
   Vorschau übernimmt diese Daten nicht. [Sicherungsstatus](BACKUP-RESTORE-VERIFICATION.md)
4. **Berk · Geschäftsdaten bestätigen.** Anbietername, Geschäftsadresse,
   Steuer- und Rückgaberegeln, Lieferangaben, Domain und Kundenlogin festlegen.
   Nach belegten Kosten Verkaufspreis in CHF und Versand bestimmen.
   Die bisherige CH-Regel CHF 9.00 bis 79.99, gratis ab 80.00, ist für
   diesen Pilot noch zu bestätigen. [Betreiberschritte](NEXT-MANUAL-STEPS.md)
5. **Claude und Codex · Bedienung und Technik.** Claude prüft den
   sichtbaren Hinweis, die Auswahl und die mobile Ansicht. Codex prüft
   Login, Upload, verbindliche Druckdatei, Shopify-Zuordnung, Versand und
   genau einen Weg zur Produktion. Für den separaten Start müssen auch
   Startseite, Rücksprung, Konto und Navigation sauber bei CAPPATEX bleiben.
   Der AB3D-Checkout bleibt geschlossen.
6. **Berk · Shopify separat freigeben.** Erst jetzt Tarif, Zahlungsart,
   Produktstatus, Preis, Bestand, Verkaufskanal und Versandprofil einrichten.
   Codex prüft die signierte Zahlungsbenachrichtigung, die Auslieferung
   an die richtige Adresse und die Trennung von Tokenkäufen. Die automatische
   Produktion bleibt aus. Ein Tarifwechsel allein genügt nicht.
7. **Berk · Muster und Testkauf getrennt freigeben.** Kontrollierter
   End-to-End-Test mit einem eindeutig erkennbaren Motiv. Druckposition,
   Grösse, Farben, Text, Qualität nach dem Waschen, Lieferzeit, Tracking
   und tatsächliche Kosten vergleichen. Verkauf erst nach erfolgreicher
   Abnahme und eigener Freigabe. Ohne diese Nachweise bleibt es bei der Vorschau.

## Printify-Kandidaten für den Schweizer Markt

Die veröffentlichten Versandwerte gelten für die EFTA-Zone in USD, jeweils
erstes und weiteres Stück desselben Typs. Sie sind weder Verkaufspreise noch
eine Versandzusage für den eigenen Shop. Für die genaue Variante den Tarif
im Shop prüfen. Bei mehreren Druckpartnern kann der volle Tarif pro Partner
anfallen. [Printify zu gemischten Warenkörben](https://help.printify.com/hc/en-us/articles/4483643971473-How-are-shipping-costs-calculated-for-multiple-items)

| Kandidat | Einsatz | EFTA-Versand | Nächste Prüfung |
| --- | --- | --- | --- |
| [OPT OnDemand](https://printify.com/shipping-rates/opt-ondemand/) · Tschechien | Bestehendes Gildan 64000, DTG vorne | 8.49 / 1.19 | Pilot neu prüfen |
| [Textildruck Europa](https://printify.com/shipping-rates/textildruck-europa/) · Halle, Deutschland | [Gildan 64000](https://printify.com/app/print-provider/26/textildruck-europa), zweiter Kandidat für dasselbe Modell | 7.29 / 1.99 | Eigenes Profil, Druckverfahren und Muster vergleichen |
| [Printful](https://printify.com/shipping-rates/printful/) · mehrere Länder | Oversized Tie-Dye T-Shirt mit Stickerei | 10.39 / 1.10 | Produktionsort, Stickfläche, Garn und Muster klären |

## So soll die Auswahl im Shop funktionieren

Kunden wählen «Direktdruck», «Transferdruck» oder «Stickerei». Der Shop
zeigt nur passende Produkte, Farben, Grössen und Druckseiten. Zu jeder
Kombination gehören eigene Fotos, Preis, Lieferzeit und ein fester Anbieter.
Bei Wechsel des Verfahrens muss der Kunde die neue Platzierung bestätigen.
Das Studio sollte den **Druckpartner intern** auswählen. Ein Wechsel nach
der Freigabe erfordert eine neue Prüfung von Motiv und Preis.
[Printify zu mehreren Anbietern](https://help.printify.com/hc/en-us/articles/4483625778577-How-can-I-use-multiple-Print-Providers-for-a-single-listing)

- **DTG** eignet sich für detaillierte, farbige Motive auf Baumwolle.
  Für das Gildan-Profil gelten 300 dpi bei der tatsächlichen Motivgrösse.
  Ein quadratisches Motiv mit 2’048 px ist dabei höchstens rund 17,3 cm breit.
  Die volle Druckfläche in S misst 29,3 × 33,5 cm. Ein kleineres Bild
  muss entsprechend verkleinert werden. [Dateianforderungen](https://help.printify.com/hc/en-us/articles/4483617936657-What-type-of-print-files-does-Printify-require)
- **DTF** überträgt das Motiv über Folie und Hitze. Das ergibt einen
  spürbaren Aufdruck und kräftige Farben. **Sublimation** eignet sich für
  vollflächige Motive auf geeigneten Textilien. **Puff- und Metallic-Druck**
  sind weitere Spezialeffekte. [Printify-Verfahren](https://help.printify.com/hc/en-us/articles/4483609561233-What-decoration-methods-does-Printify-use)
- **Stickerei** setzt Garn auf ein fertiges Kleidungsstück. Beim Stricken
  entsteht das Muster im Stoff selbst. Für ein gestricktes Wunschmotiv
  liegt hier kein bestätigter Partner vor. Für Stickerei gelten bis zu sechs
  Garnfarben, mindestens 6,35 mm hohe Schrift und 1,27 mm starke Linien.
  Fotos und Farbverläufe eignen sich schlecht. Printify wandelt das Bild in
  eine Stichdatei um. Die Stickvorschau und ein Muster müssen separat geprüft
  werden. [Stickregeln](https://help.printify.com/hc/en-us/articles/4483608843921-How-do-I-prepare-my-design-for-embroidery)
  · [Digitalisierung](https://help.printify.com/hc/en-us/articles/4483629986321-How-does-embroidery-digitization-work)

## Was an den Druckpartner geht

Die [vorbereitete Druckdatei](../app/cappatex-prepared-draft.ts#L6) enthält
das Motiv bereits an seiner endgültigen Stelle auf einer transparenten
Fläche je Druckseite. Die Bilddatei wird als Ganzes mittig und in Originalgrösse
übergeben. Der Anbieter, das Modell, die genaue Variante, die Seite und das
Verfahren müssen zum bestätigten Entwurf passen. Beim [Bestellereignis](../app/api/cappatex/webhooks/shopify/route.ts#L203)
kommen Auftragsreferenz, Menge, Lieferadresse, Kontaktdaten und Versandart
hinzu. Die API prüft die gewählte Druckfläche. Die Methode ist an diese
Fläche gebunden. Für Stickerei braucht es deshalb einen eigenen Ablauf.
Vorab den manuellen Freigabemodus im richtigen Printify-Shop bestätigen.
[Printify API](https://developers.printify.com/)

# CAPPATEX · Architektur und Weg zum ersten Verkauf

**Ziel.** Eine Kundin besucht CAPPATEX ohne ChatGPT-Konto, gestaltet ein
T-Shirt, prüft die Druckdatei, bezahlt bei Shopify und erhält genau das
bestellte Shirt. Berk kann Bestellung, Druckfreigabe und Versand zuordnen.
Der erste erfolgreiche Auftrag ist der Massstab für den Ausbau.

**Stand.** Lokaler Branch `codex/summary-release-2026-12-25`, geprüfter
Ausgangspunkt `b7125b4`. Der Pilot ist gesperrt. Die letzte Printify-Prüfung
vom 27.12.2026 und der Shopify-Beleg vom 22.12.2026 haben unterschiedliche
Stichtage. Dieses Konzept erteilt keine Freigabe.

## 1. Startumfang und Entscheidungen

| Thema | Festgelegt oder vorgeschlagen |
| --- | --- |
| Bestätigt | CAPPATEX zuerst. OPT OnDemand, Gildan 64000, Weiss und Schwarz, S bis 2XL, ausschliesslich Vorderseite mit DTG, Lieferung Schweiz. |
| Vorgeschlagen | Erstes Angebot mit einem Shirt je Bestellung und belegtem Standardversand. Mengen 2–5 erst nach separater Tarifprüfung. Fertige Artikel zur Ansicht. |
| Kundenkonto | Öffentlich stöbern. Für Upload, Speicherung und Kauf ein verifiziertes Konto. E-Mail-Code als bevorzugter Weg, Shopify-Kundenlogin als mögliche Alternative. |
| Gestaltung | Eigene Bilder zuerst. KI-Motive mit freigegebenen Tokens und Kostenlimits ergänzen. Die Galerie ist freiwillig. |
| Abwicklung | CAPPATEX führt durch die Gestaltung. Shopify übernimmt den Checkout. Die CAPPATEX-API legt genau einen Printify-Auftrag an. Berk prüft und gibt den Druck manuell frei. |
| Später | Weitere Anbieter, Druckverfahren, Rückseite, andere Produktgruppen, Liechtenstein, Tokenkauf und AB3D-Verkauf erhalten eigene Abnahmen. |

**Zwei unterschiedliche Ziele.** Ein Pilot mit Bildupload kann ohne
KI-Kosten starten, wenn alle übrigen Voraussetzungen erfüllt sind. Für
den vollständigen KI-Ablauf braucht ein neues Konto zusätzlich einen
genehmigten Weg zu Tokens. Neue Konten beginnen mit 0 Tokens.

## 2. Zielarchitektur

```mermaid
flowchart TD
  A["CAPPATEX · Startseite, Katalog und Studio"] --> B["Verifiziertes Kundenkonto"]
  B --> C["Eigenes Bild oder KI-Motiv"]
  C --> D["Farbe, Grösse, Platzierung und Druckprüfung"]
  D --> E["Gespeicherte Gestaltung und Druckdatei"]
  E --> F["Serverprüfung von Preis, Versand und Freigaben"]
  F --> G["Shopify · Checkout und Zahlung"]
  G --> H["Signiertes orders/paid"]
  H --> I{"Bestellung eindeutig zugeordnet?"}
  I -->|Physischer Pilot| J["Printify · ein Auftrag mit manueller Freigabe"]
  I -->|Abweichung| K["Manuelle Prüfung in CAPPATEX Betrieb"]
  I -->|Tokenpaket, später| L["Getrennte Gutschrift im Konto"]
  J --> M["Berk prüft Druck, Etikett und Adresse"]
  M --> N["Druck und Versand durch OPT OnDemand"]
  N --> O["Versandstatus und Tracking für den Kunden"]
```

| Baustein | Zuständigkeit und Datenquelle |
| --- | --- |
| CAPPATEX | Produktwahl, Motiv, Druckposition, Kundenfreigabe und Status. Getrennte Markenoberflächen auf gemeinsamer Codebasis. [Markenrouting](../app/brand-routing.ts) |
| Shopify | Ein Shop für beide Marken. Verbindliche Varianten, CHF-Preise, Lieferoptionen und Zahlungsstatus. Fertige Kollektion `cappatex`, Blankos `cappatex-selbst-gestalten`. [Katalog](../app/shopify-catalog.ts) |
| Printify | Verfügbarkeit, Anbieter, Druckflächen, Vorlagen, Einkaufskosten und Versand. Der Pilot ist ein ausgeblendetes Blanko. Keine automatische Umleitung zu einem anderen Anbieter. [Anbieterprüfung](../app/printify-catalog.ts) |
| D1 und R2 | D1 verwaltet Konten, Guthaben, Entwürfe, Bestellzuordnungen und Bearbeitungsstände. R2 hält private Originale und Druckdateien. Zugriff über Kontoprüfung. [Speicherung](../app/api/cappatex/preparations/route.ts#L122) |
| Betrieb | `/cappatex/betrieb` zeigt Prüfgründe und Auftragsreferenzen. `/konto` zeigt die eigenen Bestellungen. Produktion und Tracking brauchen einen belegten Rückweg. [Betrieb](../app/api/cappatex/operations/route.ts) · [Konto](../app/api/orders/route.ts) |

## 3. Was heute belegt ist

| Bereich | Nachweis | Offen |
| --- | --- | --- |
| Printify | 10/10 Varianten verfügbar, zwei geprüfte Frontfotos. S 3461 × 3955 px, M 3839 × 4387 px, L bis 2XL 4200 × 4800 px bei 300 dpi. | Aktueller Profilnachweis mit neuer Gültigkeit. Inhalt und Behandlung der DTF-Pflegeebene im Nacken. |
| Shopify | Am 22.12. stimmen 10/10 Zuordnungen. Entwurf, CHF 0.00, Bestand 0, «Pause and Build». | Aktuelle Admin- und Storefront-Prüfung. Die gespeicherte Browserberechtigung blockiert die Anmeldung. |
| Studio | Lokale Vorschau, Upload, Speicherung, Wiederaufnahme und Druckdatei geprüft. Die frühere Browserprüfung ergab maximal 0,56 CSS-Pixel Abweichung beim weissen Shirt in S. | Profil abgelaufen. Die Vorschau verwendet Referenzfotos in L. Ein echter Druckvergleich fehlt. |
| Verkauf | Die [Verkaufsprofile](../app/cappatex-profiles.ts) und [Versandfreigaben](../app/cappatex-shipping-releases.ts) sind leer. Lokale Tests belegen die Sperren. | Verkaufspreis, Kundenversand, eindeutiger Importweg, signierte Zustellung und reale Abnahme. |
| Hosting | Offline-Wiederherstellung mit synthetischen Daten geprüft. | Vollständige D1-/R2-Sicherung der bestehenden Site und isolierter Restore. |

[Printify-Protokoll](PRINTIFY-REVALIDIERUNG-2026-12.md#pilotprüfung-am-27122026--1847-utc)
· [Shopify-Beleg](evidence/cappatex-shopify-admin-2026-12-22.json)
· [Browserprüfung und Pilotentscheidung](CAPPATEX-START-2026-12-26.md)

## 4. Arbeitsaufträge in der Reihenfolge der Abhängigkeiten

### A · Sofort lokal möglich

- [ ] **Codex · Kundencheckout.** Die [Kundenvorbereitung](../app/api/cappatex/preparations/route.ts#L96)
  verwendet für Kunden `customerDesignCatalog`. Die [Checkout-Prüfung](../app/cappatex-prepared-checkout.ts#L22)
  liest dagegen `designCatalog`, der [nur Betreiber zulässt](../app/cappatex-design-catalog.ts#L48).
  Die laufende Prüfung für Vorschau, Checkout und Zahlungsereignis auf
  dieselbe rollenabhängige Auswahl umstellen. Für Kunden nur Varianten
  aus der Schnittmenge von Gestaltungs- und Verkaufsprofilen verwenden.
  Die aktuelle Verkaufsabfrage innerhalb einer Anfrage gemeinsam nutzen.
  **Abnahme:** Normales Kundenkonto speichert eine erlaubte Frontgestaltung,
  sieht den bestätigten Preis, erreicht den simulierten Checkout und erzeugt
  bei gültiger Zahlung genau einen Entwurf. Fremde Konten bleiben ausgesperrt.
- [ ] **Codex und Claude · Anzeigen und Bestellbarkeit.** Die [Katalogroute](../app/api/cappatex/catalog/route.ts#L13)
  liefert im Kundenmodus Gestaltungsprodukte mit `purchaseReady: false`.
  Der [Prüfschritt](../app/cappatex-prepared-checkout.ts#L113) entscheidet
  separat über die Bestellung. Ein verbindliches Ergebnis je Variante
  mit Preis, zulässigen Seiten und Mengen vereinbaren. Die Karte zeigt
  «Bestellbar» nur bei mindestens einer zugelassenen Variante. Die
  ausgewählte Kombination muss selbst freigegeben sein. Der Server
  prüft erneut. **Abnahme:** Kein Widerspruch zwischen Karte, Auswahl,
  gespeichertem Stand und Warenkorb bei gemischtem Katalog.
- [ ] **Codex · Schweizer Versand.** [Profilprüfung](../app/cappatex-print-profile.ts#L98)
  verlangt derzeit CH und LI. Die [Versandprüfung](../app/cappatex-shipping.ts#L50)
  sperrt LI für das Gildan-Profil. Zugelassene Länder und Mengen explizit
  an die Profilversion binden. Für diesen Pilot nur CH und die genehmigte
  Menge berücksichtigen. Bestehende Profile behalten ihre bisherigen
  Anforderungen. **Abnahme:** Vollständiger CH-Nachweis genügt für die
  CH-Prüfung. LI, gemischte Warenkörbe ohne Freigabe und andere Mengen
  scheitern vor Shopify und erneut beim Zahlungsereignis.
- [ ] **Claude · Studio.** Bei 320, 390, 990 und 1440 px den leeren
  Katalog, Ausfall, «Nur gestalten» und «Bestellbar» prüfen. Das
  [Scrollziel](../app/cappatex/cappatex-designer.tsx#L663) muss Hinweis
  und nächste Aktion sichtbar lassen. Vor einem Tokenverbrauch muss die
  verfügbare Produktauswahl erkennbar sein. Bei Kontowechsel private
  Inhalte ausblenden, bei Netzfehlern die eigene Eingabe erhalten.
  **Abnahme:** Bedienung mit Tastatur und NVDA, lesbarer Preis,
  nachvollziehbare Druckgrösse und korrekte Wiederaufnahme.
- [ ] **Codex · Schutz vor Umgehung des Studios.** Ein Blanko im
  Storefront-Kanal darf durch direkten Shopify-Warenkorb oder eine
  geänderte Menge keinen ungeprüften Auftrag auslösen. Die
  [Zahlungsroute](../app/api/cappatex/webhooks/shopify/route.ts#L52)
  hält fehlende Zuordnungen nach Zahlung zurück. Vor dem Verkauf
  prüfen, wie Shopify den Kauf eines Blankos ohne gültige Gestaltung
  bereits an der Kasse verhindern kann. **Abnahme:** Direkter
  Variantenkauf, manipulierte Merkmale und falsches Lieferland werden
  vor Belastung abgewiesen. Ohne belegten Schutz bleibt der Pilot gesperrt.

### B · Anbieterprüfung und Etikett

- [ ] **Berk · Shopify-Zugang.** In Codex die Browserberechtigung für
  `accounts.shopify.com` erlauben, [Pilotprodukt öffnen](https://admin.shopify.com/store/1hagfh-b0/products/15925915418998)
  und anmelden. Danach genügt «freigegeben». Der Printify-Lesezugang
  funktioniert bereits.
- [ ] **Codex · Abgleich.** Produkt, Kollektion, Verkaufskanal,
  Verfügbarkeit, Varianten-ID, SKU, Farbe und Grösse in Admin und
  Storefront mit Printify abgleichen. Prüfen, weshalb der Blanko-Katalog
  leer ist. Entwurf, fehlender Kanal, abgelaufenes Profil und
  Anbieterfehler getrennt belegen. [Produktliste](PRINTIFY-REVALIDIERUNG-2026-12.md)
- [ ] **Codex · Pflegeetikett.** Die aktuelle Vorlage enthält
  `neck` mit `text_layer.svg`. Der [Schutz im Katalog](../app/printify-catalog.ts#L30)
  blockiert zusätzliche belegte Flächen. Für jede Grösse Inhalt,
  Position, Massstab, Ausrichtung, Verfahren und Pflichtstatus belegen.
  Klären, wie Printify das Etikett beim Erstellen der Einzelvorlage
  erhält. Die Bild-ID und ein Hash der Metadaten reichen dafür nicht.
- [ ] **Codex · Entwurfsvertrag.** Erst nach dem Anbieterbeleg die
  [Front- und Mehrseitenprüfung](../app/cappatex-prepared-draft.ts)
  um die exakt belegte Pflichtschicht ergänzen. Das Kundenmotiv bleibt
  ausschliesslich vorne. Fehlende, veränderte oder zusätzliche Ebenen
  stoppen die Verarbeitung. Die gemeinsame Blankovorlage bleibt
  unverändert. **Abnahme:** Erlaubte Antwort pro Grösse, Negativtests
  für falsche Etiketten und ein separat genehmigter Anbieterentwurf.
  Falls die API das Etikett nicht zuverlässig erhält, bleibt OPT für
  den automatisierten Weg gesperrt. Ein Alternativanbieter braucht
  einen neuen Entscheid und eigene Nachweise.
- [ ] **Codex · Einziger Importweg.** Produktverknüpfung, SKU-Import,
  automatische Zuordnung, Routing sowie manuelle Produktionsfreigabe
  im richtigen Shop prüfen. Fehlende `external.id` allein genügt nicht.
  Lesezugang und spätere Schreibrechte getrennt prüfen. **Abnahme:**
  Ein Shopify-Auftrag ergibt genau einen Printify-Auftrag, auch nach
  erneutem Zahlungsereignis. Keine automatische Produktionsfreigabe.

### C · Hosting, bestehende Daten und Anmeldung

- [ ] **Berk und Codex · B-01.** Für die bestehende Site einen
  unterstützten vollständigen Export von D1 und R2 zum selben
  konsistenten Zeitpunkt nachweisen. Schema, Migrationen, ungekürzte
  Felder, Dateien, Metadaten, Mengen und Prüfsummen erfassen. Isoliert
  zurückspielen und vergleichen. Der Support beschreibt eine eigene
  Exportlogik, die zuerst bereitgestellt werden müsste. Das löst die
  Voraussetzung für die erste Sicherung nicht.
  [Sicherungsprüfung](BACKUP-RESTORE-VERIFICATION.md)
- [ ] **Berk · Hostingentscheidung.** Bestehende Site erst nach B-01
  aktualisieren. Falls kein unterstützter Weg verfügbar wird, eine
  getrennte CAPPATEX-Umgebung mit eigener Sicherung und Restore prüfen.
  Die bisherige Site bleibt in diesem Fall erhalten. Vor der Wahl
  erklären, wie alte Konten, Abos, Tokens, Motive und Dateien erhalten
  und zugänglich bleiben. Ein leerer Neustart braucht eine ausdrückliche
  Entscheidung. [Hostingvergleich](GASTZUGANG-ENTSCHEIDUNG-2026-12.md)
- [ ] **Codex · Datenbank.** Erst nach Sicherung und Freigabe den
  tatsächlichen Produktionsstand prüfen, die [Variante für 0016](MIGRATION-0016-RISIKOARM.md)
  entscheiden und nur ausstehende Migrationen in Journal-Reihenfolge
  anwenden. Guthaben, Kontoanzahl, Abos, Ledger, gespeicherte
  Gestaltungen und Dateiverweise vorher und nachher vergleichen.
- [ ] **Berk, Codex und Claude · Login.** Domain, Mailanbieter,
  verifizierten Absender und Aufbewahrung festlegen. Der [E-Mail-Code](EMAIL-CODE-LOGIN-CONTRACT.md)
  ist vorbereitet. Vor Aktivierung den öffentlichen Gastzugang und
  die getrennte Betreiberanmeldung prüfen. Kunden erhalten keine
  Betreiberrechte durch eine E-Mail allein. **Abnahme:** Anmeldung,
  Ablauf, Wiederverwendung, Logout, fremdes Konto, unverändertes Guthaben
  und geschützte Dateien am echten Host geprüft. Keine automatische
  Zusammenführung verschiedener Adressen.

### D · Geschäftsentscheidungen und Shopify

- [ ] **Berk · Anbieter und Bedingungen.** Verantwortliche Person
  oder Firma, veröffentlichbare Adresse, Steuerbehandlung, Rückgabe,
  Reklamationen, Lieferangaben, Datenschutz und Löschfristen festlegen.
  CAPPATEX-Rechtsseiten und Checkout-Verweise prüfen. Keine ungeklärten
  Angaben veröffentlichen. [Betreiberschritte](NEXT-MANUAL-STEPS.md)
- [ ] **Berk und Codex · Kalkulation.** Printify nennt USD 8.90 pro
  Shirt sowie USD 8.49 für den ersten und USD 1.19 für jeden weiteren
  Artikel nach CH. Für ein Shirt ergibt das USD 17.39 vor ungeklärten
  Zusatzkosten. Effektive Abrechnungswährung, Etikett, Steuern,
  Wechselkurs, Zahlungsgebühren und Rücklagen klären. Je Variante
  CHF-Verkaufspreis, Kundenversand und Marge festlegen. Die bisherige
  CHF-9-Regel mit Gratisversand ab CHF 80 ist ein Vorschlag.
  [Kalkulationsgrundlage](CAPPATEX-SALES-AND-SHIPPING-ACCEPTANCE.md)
- [ ] **Berk · Shopify separat freigeben.** Erst nach den Vorprüfungen
  Tarif, Zahlungsmittel, Produktstatus, Bestand, Kanal, CH-Markt,
  Versandprofil und Checkout-Domain entscheiden. Codex prüft die
  tatsächlichen Preise, den Tarif bei genau CHF 80 und die Rückkehr
  zu CAPPATEX. Der AB3D-Checkout bleibt geschlossen.
- [ ] **Codex · Freigaben.** Datiertes Gestaltungsprofil, Verkaufspreis
  je Variante für Frontdruck, Renderer-Version und exakte Versandfreigabe
  je Warenkorb hinterlegen. Die zehn Varianten brauchen jeweils eigene
  Zuordnungen. Ablauf, Abweichung und Ausfall müssen den Kauf sperren.

### E · Zahlung, Produktion und Versand

- [ ] **Codex · Zahlungsnachweis.** Shopify sendet `orders/paid` an
  [physische Bestellungen](../app/api/cappatex/webhooks/shopify/route.ts)
  und bei späterem Tokenverkauf an den [Tokenempfang](../app/api/token-purchases/webhooks/shopify/route.ts).
  Shop, Thema und Signatur prüfen. Die gespeicherte Gestaltung `CPP`
  wird an den unveränderlichen Checkout-Beleg `CPS` gebunden.
  Auslieferung nur nach bestätigtem Preis, Variante, Kundenzuordnung,
  Menge, Druckdatei und Versand. Niemals vom Browser-Rücksprung
  auf Zahlung schliessen.
- [ ] **Codex und Berk · Unklare Aufträge.** [Bestehende Zustandslogik](../db/cappatex-fulfillment.ts)
  hält `creating` nach unklarer Anbieterantwort fest. Vor einem erneuten
  Versuch anhand der externen Referenz in Printify abgleichen.
  `draft_ready` bedeutet angelegter Printify-Auftrag. Berk prüft
  Motiv, Etikett, Variante, Lieferadresse und Kosten vor dem Druck.
  Storno, Rückerstattung und Reklamation brauchen vereinbarte Abläufe.
- [ ] **Codex und Claude · Versandstatus.** Für den Pilot die manuelle
  Zuordnung von Printify-Sendung und Shopify-Bestellung dokumentieren.
  Danach einen verifizierten Rückkanal für Produktionsstatus,
  Sendungsnummer und Zustellung planen. Kunden sehen nur eigene
  Aufträge, Betreiber unklare Fälle. **Abnahme:** Eine echte Sendung
  lässt sich bis zum Kunden verfolgen. Eine unbestätigte Meldung
  erzeugt weder «versandt» noch «zugestellt».
- [ ] **Berk · Testkauf und Muster separat genehmigen.** Zuerst mit
  eigenem Motiv, einem Shirt und CH-Adresse. Ein Test mit synthetischer
  Zahlung belegt keine echte Shopify-Zustellung. Vor einem Druck die
  Vorschau mit der tatsächlichen Anbieterdatei vergleichen. Für beide
  Farben die Druckqualität, Position, Pflegeetikett, Waschtest, Kosten
  und Lieferzeit nachweisen. Nur die geprüften Kombinationen freigeben.

### F · KI, Tokenkauf und Sortiment

- [ ] **Berk und Codex · KI.** Budget, zulässige Konten, Tagesgrenze
  und Preis pro Motiv festlegen. Die App prüft Konto, Berechtigung und
  Guthaben. Eine Motivvorschau benötigt regulär einen Token.
  [Generierung](../app/api/cappatex/route.ts) · [Sicherheitsregeln](../SECURITY.md)
  **Abnahme:** Eindeutige Abbuchung, keine automatische Wiederholung,
  verständlicher Fehler und privates Motiv ohne Galerieeinwilligung.
- [ ] **Berk und Codex · Tokenpakete.** Separate digitale Shopify-Varianten,
  Preis, Steuer, Länder und Gutschrift genehmigen. Das
  [Register](../app/token-pack-releases.ts) verlangt derzeit CH und LI.
  Für einen reinen CH-Start zuerst den Länderumfang entscheiden.
  **Abnahme:** Eine gültige Zahlung erzeugt genau eine Gutschrift ohne
  Druckauftrag. Ein Shirtkauf verändert kein Guthaben.
- [ ] **Codex und Claude · Erweiterungen.** Nach dem Pilot jedes Produkt
  nach Anbieter, Verfahren, Variante, Druckseite, Foto, Preis, Versand
  und Muster freigeben. Eine Stickerei benötigt eigene Regeln für
  Garnfarben, Linien, Stichdatei und Vorschau. Anbieterwechsel verlangt
  eine neue Produktprüfung und Kundenbestätigung.
  [Sortimentsvorschläge](CAPPATEX-SORTIMENT-VORSCHLAG-2026-12.md)

## 5. Entscheidung vor dem Start

| Stufe | Bedingung |
| --- | --- |
| Lokale Abnahme | Kundenweg mit simulierten Antworten, getrennte Rechte, fehlerhafte Dateien, Doppelklick, erneute Zustellung, Abbruch und Wiederaufnahme geprüft. `pnpm check` und Browserprüfung auf demselben Commit. |
| Private Abnahme | B-01 und gewählter Hostingweg belegt. Genehmigte Datenbankänderungen und private Bereitstellung gesondert freigegeben. Keine öffentlichen Verkäufe. |
| Kontrollierter Pilot | Anbieter, Preise, Checkout, Versand und Etikett belegt. Separate Freigabe für Testkauf, Produktionsmuster und gegebenenfalls KI-Kosten. |
| Verkauf | Muster, Zustellung, Kundenschutz, Rücknahmeplan und Betriebsablauf akzeptiert. Berk gibt Umfang und Veröffentlichung ausdrücklich frei. |

Bei einem Fehler zuerst neue Checkouts sperren. Bereits bezahlte Aufträge
anhand der gespeicherten Referenz abgleichen. Keine erneute Auftragserstellung
bei unklarem Ergebnis. Rückspielung von Daten nur nach gesonderter Prüfung.

## 6. Freigaben in der richtigen Reihenfolge

Ein kontrollierter Test mit dem echten Shopify-Checkout braucht eine
begrenzte Freigabe vor dem öffentlichen Verkauf. Die derzeitige
[Checkout-Route](../app/api/cappatex/checkout/route.ts#L43) verlangt
ein angemeldetes Konto und eine eingeschaltete Kasse, aber keine
eigene Liste für Testkäufer. Vor einem solchen Test muss der Zugang
auf die bestätigten Testkonten begrenzt und die Sperre für alle
anderen Konten auch auf der Shopify-Seite geprüft sein.

1. **Vorbereitung.** Freigaben und Testumfang dokumentieren. Mit
   synthetischen Daten die gesamte Strecke prüfen. Keine echte Zahlung.
2. **Anbieterentwurf.** Nach separater Erlaubnis die Druckvorlage
   ohne Produktionsauftrag prüfen. Etikett und Druckfläche belegen.
3. **Einzelkauf.** Erst nach Bestätigung von Betrag, Käufer, Lieferziel
   und Testzugang. Den signierten Zahlungseingang und genau einen
   Printify-Auftrag mit manueller Freigabe kontrollieren.
4. **Muster.** Nach eigener Druckfreigabe das erhaltene Shirt prüfen.
   Abweichungen vor der nächsten Variante klären. Erst danach den
   Umfang des Verkaufsstarts entscheiden.

**Nächster Schritt für Berk.** Shopify-Lesezugriff gemäss Abschnitt B.
Parallel kann Codex Abschnitt A mit Testdaten bearbeiten. Claude übernimmt
die Bedienung. Jede Übergabe nennt Commit, Prüfart, Ergebnis und offene
Freigaben. [Gemeinsame Übergabe](CHATGPT-CODEX-HANDOFF.md)

**Prüfstand dieses Konzepts.** 329 gezielte Offline-Tests auf `b7125b4`
bestanden, 0 übersprungen. Die [Kundenvorbereitung](../tests/cappatex-routes.test.mjs#L1734)
ist mit deaktiviertem Checkout getestet. Der [Kaufweg](../tests/cappatex-routes.test.mjs#L2117)
ist separat geprüft. Die offenen Punkte in Abschnitt A stammen aus dem
Codeabgleich. Für dieses Konzept gab es keine neue Anbieter-, Browser-
oder Live-Abnahme.

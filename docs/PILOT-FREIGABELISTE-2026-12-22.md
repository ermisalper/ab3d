# Pilot-Freigabeliste CAPPATEX und AB3D Swiss

Stand 22.12.2026, 17:45 UTC. Diese Liste gibt keinen Verkauf frei. Sie zeigt, was
belegt ist, bis wann der Beleg gilt und wer den nächsten Schritt macht.

**Ergebnis:** Kein Artikel ist heute bestellbar. Keine Druckseite hat einen
vollständigen gültigen Nachweis für den Verkauf.

## CAPPATEX: Druckprofile

Die Spalte «Shopify» zeigt den Abgleich von Varianten-ID, SKU, Farbe und Grösse vom
22.12.2026. [Beleg](evidence/cappatex-shopify-admin-2026-12-22.json) Printify wurde
an diesem Tag nicht gelesen, weil der Lesezugang in der Prüfumgebung fehlt.

| Produkt und Seite | Shopify | Nachweis gültig bis (UTC) | Status |
| --- | --- | --- | --- |
| Gildan 64000 T-Shirt, vorne, 10 Varianten | 10 von 10 stimmen | 22.12.2026, 19:43 | läuft am 22.12. ab, danach gesperrt |
| Gildan 64000 T-Shirt, hinten | nicht registriert | kein Nachweis | gesperrt |
| Bella+Canvas 3480 Tanktop, vorne und hinten, 6 Varianten | 6 von 6 stimmen | 21.12.2026, 23:56 | abgelaufen, gesperrt |
| Bella+Canvas 3480 Tanktop, Schwarz M | in Shopify vorhanden | kein Nachweis | gesperrt |
| Gildan 2400 Langarm, vorne, 14 Varianten | 14 von 14 stimmen | 21.12.2026, 23:29 | abgelaufen, gesperrt |
| Poster EU, 4 Varianten | 4 von 4 stimmen | 21.12.2026, 23:26 | abgelaufen, gesperrt |
| B&C King Hoodie, vorne und hinten, 26 Varianten | 26 von 26 stimmen | 09.11.2026 | abgelaufen, Fotos geändert, gesperrt |
| B&C WUI23 Pullover, vorne und hinten, 15 Varianten | 15 von 15 stimmen | 09.11.2026 | abgelaufen, Anbieterseite zuletzt nicht erreichbar, gesperrt |
| Gildan 18000 Sweatshirt | 10 Varianten in Shopify | kein Druckprofil | gesperrt |

Ein abgelaufener Nachweis lässt sich nicht verlängern. Nötig ist eine vollständige
neue Prüfung nach [PRINTIFY-REVALIDIERUNG-2026-12.md](PRINTIFY-REVALIDIERUNG-2026-12.md).
Mit dem Ablauf um 19:43 UTC zeigt auch das Betreiberkonto im Studio keine
Blanko-Produkte mehr zur Auswahl. Das ist die vorgesehene Sperre.

## CAPPATEX: kleinster sinnvoller Pilot

Von Berk am 23.12.2026 bestätigt: Gildan 64000, nur Vorderseite, nur Schweiz.
Das legt den Umfang fest und ist keine Verkaufsfreigabe. Die Nachweise unten bleiben offen.
Der Pilot hat keine native Printify-Verknüpfung (Stand 11.12.2026). Damit ist er der
einzige Blanko-Artikel, für den genau ein Bestellweg vorbereitet ist.

| Nachweis | Stand 22.12.2026 | Zuständig |
| --- | --- | --- |
| Zuordnung Shopify | belegt, 10 von 10 | erledigt |
| Printify-Bestand, Druckfläche, Foto | letzter vollständiger Beleg läuft am 22.12. ab | Berk gibt den Lesezugang frei, Codex prüft |
| Pflichtetiketten | kein Beleg | Codex mit Printify-Lesezugang |
| Verkaufspreis | entschieden am 23.12.2026: CHF 29.99 für alle zehn Varianten, zuzüglich Versand. In Shopify steht weiter der Platzhalter CHF 0.00 | Codex prüft die Printify-Kosten neu, Eintrag in Shopify nur mit Freigabe |
| Verfügbarkeit | Bestand 0 und Verkauf ohne Bestand ausgeschaltet | Berk entscheidet, Änderung mit Freigabe |
| Versand Schweiz | CHF 9.00 bis CHF 79.99, gratis ab CHF 80.00 | Tarif von Berk am 23.12.2026 für diesen Artikel übernommen, Codex prüft den Checkout und die Printify-Versandkosten |
| Versand Liechtenstein | Markt im Entwurf, Zone ohne Tarif | nicht im Pilot (Entscheid 23.12.2026) |
| Einziger Bestellweg | Verknüpfung zuletzt am 11.12. leer, Import nicht getestet | Codex prüft erneut mit Lesezugang |
| Zahlungsmeldung | in Sites fehlt `SHOPIFY_WEBHOOK_SECRET` (Stand 14.12.) | Berk gibt die Einrichtung frei |
| Motive | entschieden am 23.12.2026: eigene Bilder und KI-Motive | Tokenkauf fehlt: digitale Shopify-Pakete, Zahlungsmeldung, Abnahme, Regeln für Erstattung. Upload und KI sind nur für das Betreiberkonto frei |
| Druckfreigabe | Printify stand am 14.12. auf manuell | Berk gibt jeden Druck einzeln frei |

Hoodie, Sweatshirt und Tanktop sind in Printify nativ mit Shopify verknüpft
(Beleg vom 11.12.2026). Für Pullover, Langarm und Poster ist das nicht geprüft.
Bei verknüpften Artikeln könnte eine Bestellung doppelt ankommen: über den
nativen Import und über den eigenen Weg. Sie bleiben gesperrt, bis ein einziger Weg
nachgewiesen ist.

### Preise, die Berk ansehen sollte

- Poster 8.3 × 11.7 Zoll glänzend kostet CHF 15.99. Das grössere Poster
  11.7 × 16.5 Zoll glänzend kostet CHF 13.99.
- Sweatshirt weiss: M kostet CHF 54.99, L und XL kosten CHF 50.99.
- Alle Blanko-Preise sind Entwürfe ohne bestätigte Kalkulation.

## CAPPATEX: fertige Artikel

Sechs fertige Artikel sind aktiv und werden angezeigt. Empfehlung bleibt, sie beim
ersten Start nur zu zeigen (K-10). Das Frontend lässt nur diese sechs bestätigten
IDs zu. Die Entwürfe in derselben Shopify-Kollektion erscheinen deshalb nicht.

## AB3D Swiss

| Angebot | Belegt | Offen |
| --- | --- | --- |
| Zehn fertige Produkte | aktiv in Shopify, Preise CHF 21.17 bis CHF 49.88, Versand Schweiz eingerichtet | Schalter `AB3D_CHECKOUT_ENABLED` ist aus. Tarifwechsel, Zahlung, Herstellbarkeit und Lieferzeit sind nicht bestätigt |
| Eigene 3D-Idee | unverbindliche Anfrage mit Richtpreis, Prüfung und interner Angebotsentwurf | Angebotsannahme, Zahlung, Dateifreigabe und Versand (X-06) warten auf Berks Regeln |

Für den ersten Start empfohlen: Studio nur mit unverbindlicher Anfrage. Angebot und
Zahlung folgen, sobald Gültigkeit, Zahlungsfrist, Preisregel und Lieferzusage feststehen.

# Entwicklungsaufträge AB3D Swiss und CAPPATEX

Begonnen22.11., aktualisiert02.12.2026, ausschliesslich `ermisalper/ab3d`, `codex/cappatex-production`.
Zieltermin des Betreibers:31.12.2026. Dieser Arbeitsbericht ist keine Freigabe
für öffentlichen Verkauf, Zahlung, kostenpflichtige KI oder Produktion.

## 1. CI und Integrationsvorbereitung

**Implementiert und getestet:** Fehlgeschlagenen Lauf43751561382/Job132926436104
nativ gelesen:942/943Tests, Fehler in `token-response-component.test.mjs:138`.
Die bestehende App wartete korrekt auf die Wiederherstellung; der Test nahm den
Klickabschluss fälschlich als Abschluss des nativen WebCrypto-Digests an.
Test auf tatsächlichen Refresh-Abschluss synchronisiert, unveränderte Prüfungen
für ursprüngliche UUID, fehlende automatische POSTs und erneute Zustimmung.
Zwei deterministische Regressionen für verzögerte und abgebrochene Wiederherstellung.

Geändert: `tests/token-response-component.test.mjs`,
`docs/INTEGRATION-AND-PRIVATE-DEPLOYMENT.md`, Einleitung von
`docs/NEXT-MANUAL-STEPS.md`. Appcode und Lockfile unverändert.

`pnpm check`: **945/945Tests**, TypeScript, ESLint und ein Produktionsbuild
erfolgreich. Commit `47765f263574696cc1d4b117e5d204caecf3eeff` gepusht;
[GitHub-CI45034692828](https://github.com/ermisalper/ab3d/actions/runs/45034692828)
mit allen Schritten nativ als erfolgreich bestätigt.

**Extern verifiziert:** GitHub-main vor der Korrektur91Commits zurück,0voraus;
vollständiger Branchvergleich dokumentiert. Kein Merge nach main.

**Weiterhin blockiert:** Vollständiges D1-Backup, unterstützter und nachgewiesener
Restoreweg und unterstützte atomare Migration0016. Live21Tabellen nativ gelesen;
neue Angebots-/KI-Tabellen noch nicht vorhanden. Die private Bereitstellung ist
bereits autorisiert, aber diese Voraussetzungen sind nicht erfüllt. Kein Deployment.

## 2. Katalogabgleich

**Extern verifiziert:** Nach ausdrücklicher Korrektur der gespeicherten
Shopify-Browserberechtigung alle sechs registrierten Produkte im richtigen
Shopify-Admin geöffnet, Gruppen ausgeklappt und76Varianten-/SKU-/Optionszuordnungen
gegen den bisherigen Profilstand abgeglichen:76/76passen, keine Duplikate.
Alle sechs Produkte sind Entwürfe; kein Status, Preis oder Kanal wurde verändert.
Die Blankokollektion ist vorhanden, Handle `cappatex-selbst-gestalten`,0veröffentlichte
Kanäle. Die sichtbare Mitgliedsliste enthält auch den älteren Gildan18000-Entwurf.
Kein fehlendes Storefront-Ergebnis als Löschung der Produkte gedeutet.

Neuer wiederholbarer Read-only-Recheck für sechs vorhandene Printify-Produkte
und die vorhandenen Shopify-Katalogqueries, mit fester Endpoint-Allowlist und
optionaler Überprüfung der registrierten Originalbilder. Am22.11. richtiges
Printify-Konto bestätigt;60Front-/56Back-Datensätze passen. Tanktop24640 bleibt
ausgeschlossen. Pullover-Produkt HTTP200; Varianten und Providerliste von
Blueprint457 HTTP404. Kein Ersatzprodukt oder Anbieter erfunden.

Foto-Bytevergleich:12von26registrierten Originalbildern unverändert,14abweichend.
Nicht registrierte T-Shirt-Rückseiten bleiben unbestätigt. Deshalb keine pauschale
Erneuerung aller Profile oder Druckseiten. Die aktuellen Adminzuordnungen sind
in `docs/evidence/cappatex-shopify-admin-2026-11-22.json` dokumentiert.

**Implementiert und lokal getestet, nicht bereitgestellt:** Private Betreiber sehen gesperrte Produktgruppen
als eigene, nicht auswählbare Karten. Keine Varianten oder Preise aus ungeprüften
Diagnosemetadaten. Datierte Teil-Erneuerung ausschliesslich für belegte Seiten
mit Providerdaten vom22.11., Adminzuordnung und identischen Kalibrierbytes:
T-Shirt10Frontvarianten, Tanktop6Front/6Back, Langarmshirt14Front, Poster4Front.
Vier Profile,34Front-/6Backvarianten, Version `2026-11-22-preview-2`.
Die alte Gültigkeitsdauer wurde je Profil exakt übernommen. Hoodie/Pullover,
T-Shirt-/Langarmrückseiten und Tanktop24640 bleiben gesperrt. Keine Verkaufsfreigabe.

Am02.12. alte Testannahmen korrigiert: Zweiseitige Tests verwenden nun einen
dafür weiterhin geeigneten Tanktop statt eines T-Shirts ohne erneuerte Rückseite.
Zusätzliche Ablehnungstests für alte rückseitige/zweiseitige T-Shirt-/Langarmstände;
die historischen Auditfälle sind ausdrückliche synthetische Fixtures. Keine
Tests übersprungen oder Sicherheitsanforderungen zur Erfolgsanzeige entfernt.
Vollständiger `pnpm check`: **965/965Tests**, TypeScript, ESLint und genau ein
Produktionsbuild erfolgreich. Keine neuen Anbieteraufrufe oder Browserabnahme
am02.12. Dieser Quellstand wird für die Weiterarbeit mit Claude gesichert;
Übergabe und offene Aufgaben in `docs/CLAUDE-HANDOFF.md` und `CLAUDE.md`.

## 3–5. Folgende Arbeitsschritte

Die folgenden Aufgaben werden nach der Katalogprüfung in der beauftragten
Reihenfolge bearbeitet. Dieser Eintrag behauptet noch keine Umsetzung oder Abnahme:

3. Bestehenden CAPPATEX-Bestellweg und vollständig simulierte Seitenkombinationen
   prüfen; reale Preis-/Versand-/Etiketten-/Webhooknachweise offen lassen, soweit sie fehlen.
4. Bestehende AB3D-Anfragen und Angebote um kontrollierte Annahme, bestätigte
   Adresse, belegte Zahlung, Dateisicherung und getrennte manuelle Fertigungsfreigabe ergänzen.
5. Getrennte Marken-/Hostnamekonfiguration vorbereiten; keine Domains erfinden
   oder öffentliche Bereitstellung vornehmen. Tatsächliche Browserabnahmen und
   offene Betreiberentscheidungen getrennt dokumentieren.

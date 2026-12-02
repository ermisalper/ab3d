# Noch notwendige Betreiberschritte

Diese Schritte benötigen später eine Betreiberentscheidung, Anmeldung oder
gesonderte Freigabe. Sie aktivieren durch diese Dokumentation keinen Verkauf.

Für die gemeinsame Abnahme zuerst Browser-/Kontozugang klären, danach die
Produkt-, Preis-, Versand-, Rechts- und Zahlungsnachweise prüfen. Bereitstellung
und Migration setzen eine bestätigte vollständige Sicherung und einen nutzbaren
Restoreweg voraus. Die private Bereitstellung ist bereits autorisiert; ein kostenpflichtiger Ende-zu-Ende-Test
folgt erst mit den dafür notwendigen eigenen Freigaben. Individuelle
AB3D-Fertigungsanfragen zusätzlich separat nach Punkt 3 und 4 abnehmen.

Stand02.12.2026: `berkermis-cmd` besitzt bestätigten GitHub-Schreibzugriff.
Dieser Punkt benötigt keine erneute Repository-Einladung. Die separate
Claude-Verbindung muss das richtige Repository `ermisalper/ab3d` verwenden.
Die technische Übergabe steht in [CLAUDE-HANDOFF.md](CLAUDE-HANDOFF.md).

## 1. Browserabnahme und Kontozugang

- **Fehlt:** Aktuelle Sicht- und Bedienungsprüfung auf Desktop sowie 320/390 Pixeln und aktuelle Kontoabnahme.
- **Wo:** Gespeicherte Browserberechtigungen für die lokale Vorschau und Shopify, anschliessend bestehender Shopify-/Printify-Shop.
- **Benötigt:** Die gespeicherten Sperren ausdrücklich korrigieren und bei Bedarf im vorhandenen Konto anmelden. Keine zusätzlichen Konten oder Dienste anlegen.
- **Erfolgreich:** Beide Studios, Konto und Betreiberansichten sind ohne abgeschnittene Bedienelemente geprüft; Wiederaufnahme, Zurücknavigation und Fehlerzustände im echten Browser bestätigt. Die jetzigen DOM-Tests ersetzen diese Sichtprüfung nicht.

## 2. Sicherung bereitstellen und private Bereitstellung fortsetzen

- **Fehlt:** Vollständige Hosting-Datenbanksicherung samt nutzbarem Wiederherstellungsweg, anschliessend unterstützte Produktionsanwendung der vorbereiteten Migrationen `0014_third_expediter.sql`, `0015_brief_onslaught.sql` und `0016_powerful_tenebrous.sql` sowie ein neuer geprüfter privater Bereitstellungskandidat aus dem aktuellen Entwicklungsbranch. Gespeicherte Version68 (`0cd2edd`) ist historisch und enthält die späteren CI-/Katalogkorrekturen nicht; nicht als neuesten Quellstand bereitstellen.
- **Wo:** Bestehende D1-/Sites-Verwaltung, nach Prüfung des Branches `codex/cappatex-production`.
- **Benötigt:** Sicherungskennung/-datei, Zeitpunkt und unterstützten Rückspielweg des Hostings bereitstellen. Die private Bereitstellung ist bereits autorisiert; eine erneute allgemeine Freigabe fehlt nicht. Der native Tabellenleser kürzt selbst bei einer einzelnen Gestaltungszeile ein langes Datenfeld und ist kein vollständiger Export. Vorher vorhandene Tabellen und Migrationsstand erneut prüfen; keine SQL-Datei blind erneut ausführen. Atomare, unterstützte Ausführung der Guthabenspaltenkopie in 0016 klären. Die gemeinsame KI-Anfragegrenze vor Bereitstellung prüfen: Standard 12/Konto/10 Minuten, 30/Konto/UTC-Tag und 100/gesamt/UTC-Tag; optionale Serverwerte dürfen nur ganzzahlig 0–100000 sein, 0 sperrt. Diese Werte begrenzen Anfragen, kein CHF-Budget. Keine neuen Schlüssel erforderlich.
- **Erfolgreich:** Zwei neue interne Angebotstabellen und Versionsindex, zwei optionale Anfrage-ID-/Hashspalten mit Eindeutigkeitsindex sowie `ai_usage_admissions` mit beiden Zeitindizes vorhanden; alte Anfragen, Kontoguthaben und Zuordnungen unverändert. Neue Konten starten auch beim Datenbankdefault mit 0 Tokens. Betreiber können Entwürfe speichern und Kunden erhalten keinen Zugriff. Eine wiederholte Studio-Anfrage mit derselben ID erzeugt genau einen Datensatz. Eine erlaubte simulierte Grenzprüfung bestätigt den zentralen KI-Stopp ohne kostenpflichtigen Anbieteraufruf. Neue Site-Version und zugehöriger Git-Commit sind dokumentiert. Bis dahin sind die neuen Funktionen nur lokal implementiert.

Vorbereiteter Klärungstext für die Sites-/Hosting-Verwaltung, **nicht versandt**:

> Für meine bestehende Site „AB3D Swiss Design“ benötige ich vor einem privaten Update eine vollständige Sicherung der D1-Datenbank mit Binding `DB`, einschliesslich aller Tabellen und ungekürzter langer JSON-Felder. Der verfügbare Tabellenleser kürzt bereits `cappatex_preparations.payload_json` und reicht nicht als Export. Bitte nennen Sie den unterstützten Sicherungsweg, Sicherungskennung und Zeitpunkt sowie das Verfahren zur Wiederherstellung in dieselbe Site. Zusätzlich ist zu klären, ob eine einzelne Migration als vollständige atomare Transaktion ausgeführt wird: Die vorbereitete Migration 0016 kopiert eine bestehende Guthabenspalte vor DROP/RENAME; vorhandene Guthaben müssen erhalten bleiben. Bitte keine Daten löschen, Zugriffsfreigaben erweitern oder kostenpflichtigen Vorgänge auslösen.

Eine gespeicherte oder zurückgesetzte Site-Version ist kein belegter Ersatz für
eine vollständige Datenbanksicherung. Die aktuellen offiziellen Hinweise trennen
[gespeicherte Version und Bereitstellung](https://learn.chatgpt.com/docs/sites/managing-a-site#understand-projects-versions-and-deployments);
ein konkreter vollständiger Export-/Rückspielweg ist damit noch nicht nachgewiesen.

## 3. AB3D-Kalkulation und Fertigungsweg bestätigen

- **Fehlt:** Tatsächliche Kosten, geplanter Verkaufspreis, Fertigungsweg, Qualitätsprüfung und belastbare Lieferzusage je Anfrage.
- **Wo:** Bestehender Betreiberbereich `/betrieb`, später im bestätigten eigenen Fertigungsablauf.
- **Benötigt:** Material, Farbe, Masse, Menge, Druckzeit, alle zutreffenden einmaligen und stückbezogenen Kosten; nicht zutreffende Positionen ausdrücklich ausschliessen. Steuerliche Behandlung und betriebliche Preisregeln geschäftlich klären. Bei externer Fertigung Lieferant, Verfügbarkeit, Preis, Datenweitergabe und Übergabe separat vereinbaren. Die Garage mit sechs H2D ist lediglich ein möglicher bezahlter Dienstleister, ohne vereinbarte Preise, Verfügbarkeit, Partnerschaft oder Beteiligung.
- **Erfolgreich:** Keine ungeklärten Kosten als Null behandelt; vollständige Kalkulation und Marge überprüft; Modell auf Herstellbarkeit, Wandstärke und Masshaltigkeit geprüft. Ein interner Entwurf allein bleibt unverbindlich und erteilt keinen Auftrag.

## 4. AB3D-Angebot, Zahlung und Übergabe festlegen

- **Fehlt:** Verbindliches Kundenangebot, bestätigte vollständige Lieferadresse, Zahlungsnachweis, Versandabwicklung und dauerhafte Sicherung der tatsächlich freigegebenen Druckdatei.
- **Wo:** Bestehender AB3D-Anfrage-/Shopify-Ablauf und betriebliche Dateiablage nach gesonderter Freigabe.
- **Benötigt:** Geschäftliche Regeln zur Angebotsannahme, Zahlung, Steuern, Versand und Aufbewahrung. Eine Anbieterdatei kann ablaufen; der jetzige Prüfdownload ist keine dauerhafte Produktionsarchivierung.
- **Erfolgreich:** Anfrage, angenommener Preis, konkrete Datei, Adresse und Zahlung eindeutig zugeordnet; Fertigung erst nach gesonderter Freigabe. Kein manuelles Umbenennen einer unverbindlichen Anfrage in „bezahlt“.

## 5. CAPPATEX-Produkt-, Foto- und Etikettennachweise vervollständigen

- **Fehlt:** Verkaufsabnahme der tatsächlich angebotenen Varianten sowie ungeklärte Pflichtlayer und offene Rückseiten-/Hoodiefotos. Vier private Vorschauprofile sind anhand der Belege vom22.11. teilweise erneuert; das ersetzt keine Verkaufsabnahme.
- **Wo:** Richtiger Printify-Shop über vorhandene Shopify-Verbindung; bestehende Profil- und Fotoregister, Freigabeprüfung unter `/cappatex/betrieb`.
- **Benötigt:** Eindeutige reale SKU-/Shopify-/Printify-IDs, verfügbare Varianten, Provider, exakte Front-/Back-Druckmasse und Dateivorgaben. Die Blankokollektion `cappatex-selbst-gestalten` war am22.11. im Admin vorhanden, aber ohne veröffentlichte Kanäle; später im vorgesehenen Storefront-Kanal separat abnehmen. Tanktop Schwarz/M (Printify24640) bleibt ausgeschlossen. Hoodie, Pullover und offene T-Shirt-/Langarmrückseiten vollständig erneut belegen; keine Frist ohne Nachweis verlängern. Beim Pullover liefert Blueprint457/Provider26 weiterhin404 (am22.11. Varianten und Providerliste, Produkt selbst200). Originalbytes und Kalibrierung der offenen Produktfotos sowie unveränderten Inhalt und Layout erforderlicher Etiketten nachweisen. Beim bekannten Nackenlayer fehlt der Inhalts-Hash; Bild-ID und Metadatenhash reichen nicht.
- **Erfolgreich:** Jede angebotene Seite besitzt passende Variante, Druckprofil und bestätigte Fotogeometrie. Ungeklärte Produktseiten und Pflichtlayer bleiben gesperrt; keine allgemeine Etikettenfreiheit aus fehlender Beobachtung ableiten.

## 6. Verkaufspreise und Versand CH/LI abnehmen

- **Fehlt:** Genehmigte CHF-Preise und tatsächlich bezahlbare Shopify-Versandtarife für die konkreten Produkte, Seitenkombinationen, Mengen und Warenkörbe.
- **Wo:** Shopify-Märkte, Versandprofile und Checkout; bestehende CAPPATEX-Verkaufs- und Versandfreigaberegister.
- **Benötigt:** Tatsächliche Providerkosten, zweite Druckseite/Pflichtlayer, Währungsumrechnung, Gebühren, Steuern und bestätigter Verkaufspreis. Separate Nachweise für Schweiz und Liechtenstein; Anbieterversandpreise sind keine Shopify-Checkout-Abnahme.
- **Erfolgreich:** Reale Zuordnungen und datierte Freigaben mit Gültigkeitsfrist dokumentiert; Checkout-Betrag und Tarif stimmen exakt. Keine offenen oder abgelaufenen Nachweise als freigegeben behandeln.

## 7. Shopify-Verkaufsbetrieb und Rechtstexte bestätigen

- **Fehlt:** Aktuelle Konto-, Markt-, Zahlungs- und Geschäftsabnahme für einen späteren Verkaufsstart sowie benannter verantwortlicher Anbieter und veröffentlichbare Kontaktadresse. Es besteht laut Betreiber noch keine Firma; das Projekt wird derzeit neu aufgebaut.
- **Wo:** Bestehende Shopify-Einstellungen sowie Impressum, Datenschutz und Verkaufs-/Rückgabebedingungen beider Bereiche.
- **Benötigt:** Festlegen, wer beim Verkaufsstart tatsächlich als Anbieter auftritt (verantwortliche Person beziehungsweise später gegründeter Rechtsträger), und vollständigen Namen sowie veröffentlichbare Kontaktadresse bestätigen. Keine Firma, Rechtsform, UID oder MWST-Nummer erfinden oder automatisch ein Einzelunternehmen annehmen. Persönliche Geschäftsentscheidung zu Tarifwechsel aus „Pause and Build“, Zahlungsmethoden, Steuern und anwendbaren Kundenbedingungen separat treffen. Diese Änderungen benötigen eine ausdrückliche Genehmigung.
- **Erfolgreich:** Verantwortliche Geschäftsdaten und Bedingungen bestätigt; CH-/LI-Checkout mit erlaubten Zahlungsarten nach gesonderter Testfreigabe geprüft. Ein Shopify-Upgrade allein öffnet weder Studios noch Produktion.

## 8. Einzigen Fulfillment-Weg und Webhook-Zustellung extern belegen

- **Fehlt:** Tatsächliche Schreibrechte, Trennung individueller Produkte vom nativen Printify-Import und signierte Zustellung an die private Site.
- **Wo:** Bestehender Printify-Shop, Shopify-Webhooks und Sites-Zugangsverwaltung.
- **Benötigt:** Vorhandene Berechtigungen prüfen; notwendige Erweiterungen nur später ausdrücklich freigeben. Beide `orders/paid`-Ziele (`/api/cappatex/webhooks/shopify` und `/api/token-purchases/webhooks/shopify`) korrekt einrichten. Unterstützten Zugang zur privaten Site klären, ohne den öffentlichen Zugriff zu erweitern. Der beabsichtigte individuelle Bestellweg ist ausschliesslich AB3D → Printify API; Produktionsfreigabe bleibt manuell.
- **Erfolgreich:** Signierte Zustellungen im richtigen Shop nachgewiesen; eine physische Bestellung erzeugt höchstens einen zugeordneten Printify-Entwurf, Tokenkäufe keinen. Unklare Anbieterantworten werden manuell abgeglichen, nicht automatisch wiederholt.

## 9. Digitale Tokenpakete und Rückabwicklungsregeln bestätigen

- **Fehlt:** Reale digitale Shopify-Paketvarianten, Zahlungsabnahme und bestätigte Geschäftsregeln für Erstattung/Rückbuchung.
- **Wo:** Bestehende Shopify-Produkte und `app/token-pack-releases.ts`; gesonderter Token-Zahlungsweg.
- **Benötigt:** Digitale SKUs/Varianten-IDs, Paketmengen, genehmigte CHF-Endpreise/Steuern, CH-/LI-Checkout und signierter Gutschriftnachweis. Erstattungs- und Guthabenkorrekturregeln ausdrücklich entscheiden; aktuell keine automatische Regel ergänzen.
- **Erfolgreich:** Ein bestätigter Paketkauf wird genau einmal korrekt gutgeschrieben, wiederholte Benachrichtigungen bleiben wirkungslos. Physische Bestellungen erzeugen keine Tokengutschrift. Das Register bleibt bis zur Abnahme leer und der Kauf gesperrt.

## 10. Kontrollierten Ende-zu-Ende-Test und späteren Start freigeben

- **Fehlt:** Externe Abnahme des vollständigen erlaubten Kaufwegs und physischer Druckqualität.
- **Wo:** Bestehendes privates Testsystem mit Shopify/Printify und anschliessend tatsächlicher Druckkontrolle.
- **Benötigt:** Separate Freigaben für jede kostenpflichtige KI-Generierung, Testzahlung/-bestellung, Druck und Produktion; vorher alle offenen Produkt-, Preis-, Versand-, Etiketten- und Webhook-Nachweise abschliessen. Für eine als unbestätigt gemeldete KI-Annahme zuerst Status im vorhandenen Anbieterkonto und Kontoguthaben abgleichen; bei unbestätigter Tokenbuchung zusätzlich Saldo und Ledger prüfen. Keine erneute kostenpflichtige Neuanlage oder Guthabenkorrektur aus einem unbekannten Ausgang ableiten. Öffentlicher Verkauf und Produktion bleiben eigenständige spätere Entscheidungen.
- **Erfolgreich:** Vorderseite, Rückseite und beide Seiten stimmen von Vorschau bis unveränderter Produktionsdatei und realem Artikel überein; Preis, Versand und eindeutige Bestellzuordnung bestätigt. Ein unklarer KI-Auftrag ist vor einem erneuten Start eindeutig abgeglichen. Keine Sperre allein aufgrund bestandener Offline-Tests aufheben.

## 11. E-Mail-Code-Login: Anbieter, Absender und Live-Abnahme bestätigen

- **Fehlt:** Gesonderte Anbieterfreigabe B-10a, authentifizierte Absender je Marke, sichere Serverkonfiguration, reale Zustellung und unterstützte Erreichbarkeit ohne vorgeschaltete ChatGPT-Pflicht. Der direkte D.4-Vertrag ist vorbereitet; die bestehende Shopify-Entscheidung wird dadurch nicht rückwirkend widerrufen.
- **Wo:** Genehmigte Mail-/Domainverwaltung und bestehendes Sites-Hosting. Vertrag und begründeter Vorschlag Brevo Free: [EMAIL-CODE-LOGIN-CONTRACT.md](EMAIL-CODE-LOGIN-CONTRACT.md).
- **Benötigt:** Mailanbieter, Datenschutz/Aufbewahrung und eigene Absenderdomains bestätigen; Gmail kann nicht als eigene authentifizierte Domain verwendet werden. Anschliessend DNS-/Absenderprüfung und geschützte Serverkonfiguration separat autorisieren. Die aktuelle private Sites-Sperre muss über einen unterstützten, ausdrücklich genehmigten Hostingweg geklärt werden. Migrationen0017–0018 erst nach vollständiger Sicherung, Restoreweg und konkreter Freigabe; keine automatische öffentliche Freigabe. Betreiber-Verknüpfungsweg/MFA separat entscheiden. Optionaler Shopify-OAuth benötigt zusätzlich Client-ID, Callback-Registrierung und echten signierten E-Mail-Nachweis; er ist keine Voraussetzung für den direkten Codeweg.
- **Erfolgreich:** Codes beider Marken treffen beim vorgesehenen Empfänger ein; gültiger Code öffnet exakt das bestehende Konto mit unverändertem Guthaben/Abo/Designs. Neue Konten0Tokens, getrennte Sitzungen auf beiden Hosts, Ablauf/Widerruf/Logout und Betreibertrennung im echten Browser belegt. Bis dahin alle Auth-/Mailfreigabeschalter false; Claude schaltet `EMAIL_CODE_LOGIN_LIVE` erst nach Backendabnahme und Betreiberfreigabe. Offline-Tests ersetzen diese Nachweise nicht.

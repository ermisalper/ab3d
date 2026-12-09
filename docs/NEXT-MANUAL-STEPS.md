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

### Jetzt parallel anstossen

1. **B-01, Sicherung:** Abschn. 2 mit der bestehenden Sites-/Hosting-Verwaltung
   abarbeiten. Der Text für die Anfrage ist vorbereitet. Zurück benötigt werden
   nur Sicherungskennung, UTC-Zeitpunkt, Umfang und Nachweis eines isolierten
   Restores. Produktionsdaten und Schlüssel bleiben in der geschützten Ablage.
2. **B-03, Printify:** Den Lesezugang für den bestehenden CAPPATEX-Shop bestätigen.
   Codex kann dann den Katalog- und Versand-Audit ohne Shopify ausführen.
   Die erste Bestandsprüfung läuft am 21.12.2026, 23:26 UTC ab. Ergebnisse lassen
   sich auch vor der Shopify-Anmeldung sichern und später mit Shopify abgleichen.
3. **B-04, Shopify:** Die gespeicherte Browserberechtigung für
   `accounts.shopify.com` auf lesenden Zugriff korrigieren und beim bestehenden
   Shop anmelden. Alternativ die bereinigten Admin-Angaben aus Tarif, Produkten,
   Märkten und Versand bereitstellen. Zuerst die gemeldete CH-Lücke bei genau
   CHF 80.00 und die AB3D-Versandzone für LI abgleichen. Shopify-Tarife und
   Printify-Kosten werden als getrennte Belege geführt.

**K-10, fertige CAPPATEX-Artikel:** Für den ersten Start empfehlen wir, diese
Artikel vorerst zur Ansicht zu belassen. Für einen späteren Kauf werden die
konkreten Artikel und CHF-Preise bestätigt und die native Printify-Verknüpfung
sowie manuelle Auftragsfreigabe im richtigen Shop geprüft. Bei dieser Variante
läuft die Erfüllung über den bestehenden nativen Import, separat vom API-Weg für
personalisierte Artikel. Die Entscheidung gehört dem Betreiber.

### Entscheidungen für den geplanten Start (Stand 08.12.2026)

Die Termine unten sind empfohlene späteste Planungstermine, keine zugesagten
Lieferfristen. Ein verpasster Termin hebt keine Sperre auf. Die Printify-Ablauffrist
stammt dagegen aus den vorhandenen Nachweisen und bleibt verbindlich.

| Was du noch entscheiden oder bereitstellen musst | Wo / Empfehlung | Spätestens | Daran ist es erledigt |
| --- | --- | --- | --- |
| B-01: vollständige D1-/R2-Sicherung und Rückspielweg | Sites-/Hosting-Verwaltung, Schrittfolge in Abschnitt 2; zuerst sichern und isoliert wiederherstellen | 10.12. Sicherungsweg klären; vor jeder Migration/Bereitstellung Restore belegen | Kennung, Zeit, Zahlen/Hashes und erfolgreicher isolierter Restore bestätigt |
| B-03: bestehenden Printify-Lesezugang neu bestätigen | Richtiger Shop über vorhandenen Zugang; keine neuen Schlüssel nötig | 10.12.; **ohne Zugang am 14.12. als Terminblocker eskalieren** | Datierte Varianten-/Druckflächen-/Foto-/Etiketten-/Versandnachweise nach Prüfliste; alte Frist nicht bloss verlängern |
| B-04: bestehenden Shopify-Lesezugang bestätigen | Bestehender Shopify-Admin/Storefront; zunächst ausschliesslich lesen | 10.12. | Kataloge/Varianten/Preise/Verfügbarkeit und CH-/LI-Märkte datiert geprüft, offene Rechte ausdrücklich genannt |
| Migration 0016: A oder B entscheiden | `MIGRATION-0016-RISIKOARM.md`; bedingt B empfohlen, **nur wenn 0016–0018 nirgends angewendet wurden**. Sonst Historie erhalten und Alternative abstimmen | 12.12., immer vor Ausführung | Historie jeder Umgebung, Variante, konsistenter Kandidat und separate Ausführungsfreigabe vorhanden |
| F06: verbindlicher Fertigungsablauf | Bestehender Bereich `/betrieb`: Angebotsgültigkeit, Zahlungsweg/-frist, CHF-Endpreis/steuerliche Behandlung, Lieferzusage, Dateiarchivierung, QS und externe Fertigung festlegen; empfohlen versioniertes Angebot vor Zahlung, gesonderte Fertigungsfreigabe danach | 12.12. | Schriftliche Regeln und Pflichtangaben aus X-06 bestätigt; unbekannte Kosten/Fristen bleiben bis dahin offen |
| F07: Umgang mit gelöschten Werken | A = nur privat verbergen, B = gestuft löschen, C = Konto-Löschauftrag; B als Ziel empfohlen, bis zur bestätigten Aufbewahrungsregel nur vorhandene Rücknahme nutzen | 12.12. | Umfang und tatsächliche Aufbewahrungs-/Backupfristen sowie Bestell-/Streitfall-Ausnahmen bestätigt; noch kein Löschlauf |
| B-09: Versandregeln bestätigen | Shopify-Versandprofile/Märkte und Anbieterbelege. CHF 9 / frei ab CHF 80 ist nur der bestehende AB3D-Richtwert, kein abgenommener Tarif | 14.12. | Tatsächliche CH- und LI-Tarife je zulässigem Warenkorb datiert geprüft; Checkout-Test nur separat freigeben |
| Offene Kaufversuche verbindlich abgleichen dürfen | D.2/D.3 der Übergabe: vorgeschlagenen Audit-/Auflösungsvertrag und nötige Datenhaltung abstimmen; Empfehlung kein automatisches Entsperren | 14.12., vor Verkaufsstart | Auditentwurf beschlossen, danach Migration nur mit Backup/Freigabe und Umsetzung separat abgenommen |

**Printify:** erster dokumentierter Ablauf am **21.12.2026 um 23:26 UTC**
(22.12., 00:26 Uhr Schweiz). Stand 08.12. ist der neue Lesezugang nicht bestätigt;
die Prüfung bleibt offen. Falls B-03 am 14.12. weiterhin fehlt, ist dies ein
ausdrücklicher Startblocker. Kein Datum ohne vollständigen neuen Beleg verlängern.

Nach deiner ausdrücklichen B-04-Bestätigung kann Codex das vorbereitete
`scripts/audit-shopify-readiness.mjs --approved-read-only` ausführen. Das liest nur
die drei bestehenden Kollektionen und die Storefront-Länderliste; der datierte
Bericht bleibt unter `outputs/`. Es bestätigt keine Admin-Versandtarife oder Zahlung.
Du musst keine Zugangsdaten in diesen Chat kopieren und das Skript nicht selbst starten.

- **Fehlt:** Aktuelle Sicht- und Bedienungsprüfung auf Desktop sowie 320/390 Pixeln und aktuelle Kontoabnahme.
- **Wo:** Gespeicherte Browserberechtigungen für die lokale Vorschau und Shopify, anschliessend bestehender Shopify-/Printify-Shop.
- **Benötigt:** Die gespeicherten Sperren ausdrücklich korrigieren und bei Bedarf im vorhandenen Konto anmelden. Keine zusätzlichen Konten oder Dienste anlegen.
- **Erfolgreich:** Beide Studios, Konto und Betreiberansichten sind ohne abgeschnittene Bedienelemente geprüft; Wiederaufnahme, Zurücknavigation und Fehlerzustände im echten Browser bestätigt. Die jetzigen DOM-Tests ersetzen diese Sichtprüfung nicht.

## 2. Sicherung bereitstellen und private Bereitstellung fortsetzen

### Einfacher Ablauf für die vollständige Sicherung (08.12.2026, B-01)

1. **Bestehende Site öffnen:** In ChatGPT unter Sites „AB3D Swiss Design“ auswählen,
   dann „Weitere Aktionen / More actions → Einstellungen / Settings“. Keine neue Site
   anlegen, keine Version bereitstellen und keine SQL-Datei ausführen.
2. **Unterstützten Sicherungsweg beschaffen:** Ein vollständiger Export-/Restoreknopf
   für diese Site ist bislang nicht nachgewiesen. Die verfügbaren Sites-Werkzeuge
   können Tabellen auflisten und begrenzte Zeilen lesen, aber keinen vollständigen
   D1-/R2-Export starten. Deshalb nicht nach einem erfundenen „Backup“-Knopf suchen:
   den unten vorbereiteten Text an die zuständige Sites-/Hosting-Verwaltung geben.
   Benötigt werden **D1 `DB` und sämtliche gebundenen R2-Dateien**, ein gemeinsamer
   konsistenter Sicherungszeitpunkt und ein ausdrücklich unterstützter Rückspielweg.
   Zugang zu einem eigenen Cloudflare-Konto nicht voraussetzen.
3. **Erst nach deren Antwort sichern lassen:** Die Verwaltung soll den unterstützten
   Export im bestehenden Hosting anstossen oder dir den tatsächlich verfügbaren Weg
   zeigen. Vorher Umfang und lesenden Zugriff bestätigen. D1 enthält alle Tabellen,
   Schema, Migrationshistorie, vollständige lange JSON-/BLOB-Werte; R2 enthält die
   Originalbytes aller referenzierten Objekte samt notwendiger Metadaten. Keine
   tabellarische Vorschau und keine gespeicherte Site-Version als Ersatz akzeptieren.
4. **Privat aufbewahren:** Exportdateien, Objektliste und Vergleichsmanifest getrennt
   geschützt ablegen. Nicht in Git, Chat, Screenshots oder eine öffentliche Galerie
   hochladen. Das Referenzmanifest muss unabhängig aus der vollständigen Quelle
   zum selben Sicherungszeitpunkt stammen, nicht erst aus dem Rückspielergebnis.
5. **Nur Metadaten zurückmelden:** Sicherungskennung, UTC-Zeitpunkt, betroffene
   Bindings, Tabellenanzahl und Zeilenzahlen je Tabelle, Objektanzahl/Gesamtgrösse,
   Datei-/Manifest-Prüfsummen (SHA-256), Migrationsstand und Anleitung der Verwaltung.
   Keine Zeileninhalte, E-Mails, Dateischlüssel mit Kundennamen, Zugangsdaten oder Secrets.
6. **Rückspielung zuerst isoliert prüfen:** Die Verwaltung muss eine Testdatenbank
   und einen getrennten Test-Dateispeicher im unterstützten Verfahren zurückspielen;
   niemals versuchsweise die Produktion überschreiben. Ziel, Zeitpunkt und Ergebnis
   dokumentieren. Tabellen/Zeilen/Hashes, Fremdschlüssel, lange Felder, bestehende
   Guthaben und die Zuordnung jeder Druck-/Modelldatei vergleichen. Neue kostenpflichtige
   Ressourcen benötigen zuerst deine gesonderte Freigabe.
7. **Lokale Zusatzprüfung durch Codex:** Sobald ein erlaubter vollständiger Export
   lokal vorhanden ist, kann `scripts/verify-backup.mjs` mit Datenbank, Objektordner
   und unabhängigem Manifest vergleichen (Befehl in `BACKUP-RESTORE-VERIFICATION.md`).
   Der Prüfer ist mit synthetischem Export/Rückspielung getestet; er ersetzt keinen
   unterstützten Hosting-Restore. Bei Abweichungen stoppen, keine Daten automatisch korrigieren.

**Erfolgreich abgeschlossen:** vollständige D1- UND R2-Sicherung samt unabhängigem
Vergleichsstand, erfolgreicher isolierter Restore und bestätigter Rückspielweg zur
bestehenden Site. Bis dahin bleiben Migrationen und Bereitstellung blockiert.
Aktueller Kandidat: Integrationsbranch `codex/integration-review-2026-12`, PR #11;
Migrationen 0014–0018 nur nach Prüfung der tatsächlichen Historie und der 0016-Entscheidung.
Die nachfolgenden älteren Angaben zu Version 68 und zum Produktionsbranch sind Historie,
keine Anweisung, diesen alten Stand bereitzustellen.

- **Fehlt:** Vollständige Hosting-Datenbanksicherung samt nutzbarem Wiederherstellungsweg, anschliessend unterstützte Produktionsanwendung der vorbereiteten Migrationen `0014_third_expediter.sql`, `0015_brief_onslaught.sql` und `0016_powerful_tenebrous.sql` sowie ein neuer geprüfter privater Bereitstellungskandidat aus dem aktuellen Entwicklungsbranch. Gespeicherte Version68 (`0cd2edd`) ist historisch und enthält die späteren CI-/Katalogkorrekturen nicht; nicht als neuesten Quellstand bereitstellen.
- **Wo:** Bestehende D1-/Sites-Verwaltung, nach Prüfung des Branches `codex/cappatex-production`.
- **Benötigt:** Sicherungskennung/-datei, Zeitpunkt und unterstützten Rückspielweg des Hostings bereitstellen. Die private Bereitstellung ist bereits autorisiert; eine erneute allgemeine Freigabe fehlt nicht. Der native Tabellenleser kürzt selbst bei einer einzelnen Gestaltungszeile ein langes Datenfeld und ist kein vollständiger Export. Vorher vorhandene Tabellen und Migrationsstand erneut prüfen; keine SQL-Datei blind erneut ausführen. Atomare, unterstützte Ausführung der Guthabenspaltenkopie in 0016 klären. Die gemeinsame KI-Anfragegrenze vor Bereitstellung prüfen: Standard 12/Konto/10 Minuten, 30/Konto/UTC-Tag und 100/gesamt/UTC-Tag; optionale Serverwerte dürfen nur ganzzahlig 0–100000 sein, 0 sperrt. Diese Werte begrenzen Anfragen, kein CHF-Budget. Keine neuen Schlüssel erforderlich.
- **Erfolgreich:** Zwei neue interne Angebotstabellen und Versionsindex, zwei optionale Anfrage-ID-/Hashspalten mit Eindeutigkeitsindex sowie `ai_usage_admissions` mit beiden Zeitindizes vorhanden; alte Anfragen, Kontoguthaben und Zuordnungen unverändert. Neue Konten starten auch beim Datenbankdefault mit 0 Tokens. Betreiber können Entwürfe speichern und Kunden erhalten keinen Zugriff. Eine wiederholte Studio-Anfrage mit derselben ID erzeugt genau einen Datensatz. Eine erlaubte simulierte Grenzprüfung bestätigt den zentralen KI-Stopp ohne kostenpflichtigen Anbieteraufruf. Neue Site-Version und zugehöriger Git-Commit sind dokumentiert. Bis dahin sind die neuen Funktionen nur lokal implementiert.

Vorbereiteter Klärungstext für die Sites-/Hosting-Verwaltung, **nicht versandt**:

> Für meine bestehende Site „AB3D Swiss Design“ benötige ich vor einem privaten Update eine vollständige Sicherung der D1-Datenbank mit Binding `DB`, einschliesslich aller Tabellen und ungekürzter langer JSON-Felder. Der verfügbare Tabellenleser kürzt bereits `cappatex_preparations.payload_json` und reicht nicht als Export. Bitte nennen Sie den unterstützten Sicherungsweg, Sicherungskennung und Zeitpunkt sowie das Verfahren zur Wiederherstellung in dieselbe Site. Zusätzlich ist zu klären, ob eine einzelne Migration als vollständige atomare Transaktion ausgeführt wird: Die vorbereitete Migration 0016 kopiert eine bestehende Guthabenspalte vor DROP/RENAME; vorhandene Guthaben müssen erhalten bleiben. Bitte keine Daten löschen, Zugriffsfreigaben erweitern oder kostenpflichtigen Vorgänge auslösen.

> Ergänzung 08.12.: Bitte auch sämtliche R2-Bindings mit vollständigen Datei-Bytes
> und Metadaten konsistent zu D1 sichern; vollständiges Schema und Migrationsjournal
> einschliessen. Wir benötigen einen unterstützten Restore in eine getrennte Testumgebung
> sowie den dokumentierten Rückweg zur bestehenden Site. Bitte nur Sicherungskennung,
> UTC-Zeitpunkt, Zeilen-/Objektzahlen, Grössen, Prüfsummen und Testergebnis zurückmelden,
> keine Kundendaten oder Schlüssel. Noch keine Migration oder Bereitstellung ausführen.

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

### Was du für den Mailversand bereitstellen musst (K-5)

1. **Anbieter und Kosten bestätigen.** Brevo Free ist der vorbereitete Weg. Laut
   Anbieter umfasst der Tarif 300 Sendungen pro Tag. Empfehlung für den Start
   ist CHF 0 für den Mailtarif und kein Upgrade ohne deine ausdrückliche Freigabe.
   Die App begrenzt Codeanfragen zusätzlich auf insgesamt 100 pro UTC-Tag.
   Domainkosten bleiben getrennt. [Brevo-Tarifgrenzen](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan).
2. **Je Marke eine Absenderadresse auf einer bestätigten eigenen Domain wählen.**
   Betreiber bestätigt Domain und Mailbox. Codex trägt Adressen erst nach Freigabe
   in `AB3D_LOGIN_FROM_EMAIL` und `CAPPATEX_LOGIN_FROM_EMAIL` ein.
3. **DNS bestätigen.** Werte ausschliesslich aus dem gewählten Anbieter übernehmen.
   Brevo nennt Verifizierungs-TXT, DKIM (TXT oder CNAME) und DMARC (TXT). SPF mit
   der bereits vorhandenen Versandkonfiguration prüfen. Für die normale Brevo-
   Domainauthentifizierung fordert Brevo keinen zusätzlichen SPF- oder MX-Eintrag.
   Vorhandene DNS-Regeln kontrollieren und keine zweite SPF-/DMARC-Regel blind hinzufügen.
   [Brevo-Domainauthentifizierung](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC).
4. **Secrets und Datenschutz.** Freigeben, wer `BREVO_LOGIN_API_KEY` und den
   Sitzungsschlüssel `CUSTOMER_AUTH_ENCRYPTION_KEY` im Secret-Speicher des Hostings
   setzt. Keine Werte in Git oder Chat. Für B-07 Auftragsverarbeitung, Speicherorte,
   Unterauftragnehmer sowie Löschfristen von Maildaten, Logs und Sicherungen
   bestätigen. Das technische Inventar steht in der Übergabe D.4.

### Reihenfolge für die spätere Abnahme und Rücknahme (K-6)

| Schritt | Wer | Nachweis vor dem nächsten Schritt |
| --- | --- | --- |
| 1. B-01, Abschnitt 2 vollständig durchführen | Betreiber und Hosting-Verwaltung, Codex prüft | D1- und R2-Umfang, Sicherungskennung, UTC-Zeit, Hashes und isolierter Restore bestätigt |
| 2. Hostingweg aus `GASTZUGANG-ENTSCHEIDUNG-2026-12.md` wählen | Betreiber entscheidet, Codex bereitet vor | Schutz der Plattformidentität bzw. eigener Betreiberzugang, Domains/Hosts und Rückkehrplan geklärt |
| 3. Anbieter, Absender, Datenschutz und Secrets vorbereiten | Betreiber gibt frei, Codex richtet mit Freigabe ein | Verifizierte Absender beider Marken, dokumentierter Kostenrahmen, explizite HTTPS-Origins und bestätigte Host-Konfiguration |
| 4. Ausstehende Migrationen in Journal-Reihenfolge anwenden | Betreiber genehmigt, Codex führt nach Sicherung aus | 0014–0016 soweit tatsächlich ausstehend und 0016-Variante entschieden, dann 0017 und 0018. Restore, Tabellen, alte Konten/Guthaben und Integrität geprüft |
| 5. Server und Oberfläche gemeinsam abnehmen | Codex und Claude nach Betreiberfreigabe | In isolierter Abnahme `CUSTOMER_AUTH_ENABLED`, `EMAIL_CODE_LOGIN_ENABLED`, `EMAIL_CODE_PROVIDER_APPROVED` und `CUSTOMER_LOGIN_REDIRECT_ENABLED` bewusst setzen. Claude prüft einen separaten Commit für `EMAIL_CODE_LOGIN_LIVE=true`. Beide Änderungen zusammen abnehmen, bevor ein Kundenlink umschaltet |
| 6. Gast- und Zustellprüfung je Marke | Betreiber gibt Testadressen, Zustellprobe und Zielgruppe getrennt frei. Codex prüft Backend, Claude Oberfläche | Anonyme Seite, Empfang der erlaubten Mail, Konto/Logout, gemischte Sitzung, Operatorrolle, Ablauf/Widerruf und private Dateien geprüft. Shopify-/Printify-Kaufbereitschaft bleibt eine getrennte Abnahme |
| 7. Rücknahme bei Fehlschlag | Codex und Claude nach abgestimmtem Rücknahmeplan | Zuerst Kundenweiterleitung und UI-Schalter zurück. E-Mail-Code und Anbieterfreigabe ausschalten. `CUSTOMER_AUTH_ENABLED` ausschalten, wenn alle eigenen Sitzungen sofort abgewiesen werden sollen. Tabellen bleiben erhalten. Vor erneutem Einschalten Ablauf oder Widerruf noch vorhandener Sitzungen prüfen. Bei Hostingproblem private Zielgruppe wiederherstellen und ChatGPT-Anmeldung prüfen |

### Lesender Shopify-Abgleich zum Shopstart

Der Browserzugriff auf `accounts.shopify.com` ist in diesem Chat gesperrt.
Claudes Admin-Befunde vom 08.12. bleiben als datierte Beobachtungen im
`SHOP-START-SCHRITTE-2026-12.md`. Für den unabhängigen Abgleich bitte den
bestehenden Admin-Lesezugang bestätigen und die Browserberechtigung korrigieren,
oder bereinigte Lesebelege aus Tarif, Produktvarianten, Märkten und Versandprofil
bereitstellen. Keine Zahlungs-, Login- oder Kundendaten mitsenden. Die bestätigten
Printify- und Shopify-Quellen getrennt belegen. Früheste Printify-Frist bleibt
21.12.2026, 23:26 UTC (22.12., 00:26 Uhr in der Schweiz).

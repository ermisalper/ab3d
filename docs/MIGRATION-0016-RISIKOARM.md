# Migration 0016 – Entscheidungsvorlage vom 07.12.2026

**Beide Varianten lokal geprüft, keine Produktionsfreigabe.** Kein vorhandenes SQL,
Schema, Snapshot oder Journal wurde umgeschrieben. Der frühere Konzeptstand vom
02.12. ist durch diese Entscheidungsvorlage ersetzt.

| Variante | Vorteil | Risiko / Bedingung |
| --- | --- | --- |
| A: vorhandene 0016 unverändert | Historie und Schema bleiben identisch, DB-Default wird 0 | Spaltenkopie/UPDATE/DROP/RENAME benötigt unterstützte atomare Ausführung und vollständigen Restore; bei Abbruch ohne Transaktion gefährlich |
| B: nur ai_usage_admissions und zwei Indizes | Kein Schreiben an bestehenden Kontoguthaben, keine Änderung der accounts-Tabelle | DB-Default bleibt 2; jeder produktive Konto-Insert muss weiterhin ausdrücklich 0 setzen; nur nach nachgewiesener, noch nirgends angewendeter 0016/0017/0018-Historie und Betreiberentscheidung |

**Empfehlung bedingt:** B, falls die Nichtanwendung verlässlich nachgewiesen ist
und alle Umgebungen kontrolliert konsistent umgestellt werden können. Andernfalls
historische Migrationen erhalten; keine Journal-Einträge löschen oder Nummern
überspringen. Eine neue Alternative für bereits angewendete Historie muss gesondert
abgestimmt werden. B ist kein sofort ausführbarer Produktionsauftrag.

## Tatsächlich ausgeführte lokale Prüfung

`scripts/migration-0016-candidate.mjs` liefert beide Kandidaten ausschliesslich im
Speicher: SQL, vorgeschlagene Schemaquelle, Snapshots0016–0018 und bestehendes
Journal. Kein Datei-Schreiben, keine DB-Verbindung und keine Hosting-Aufrufe.

`tests/account-enrollment.test.mjs` prüft mit echten SQLite-Datenbanken:

- A und B auf Legacy0000–0015 mit bestehenden Konten, Guthaben73/4/8/0, Abos,
  Ledger, Anfragen, Designs, Vorbereitungen, Snapshots und Tokenkäufen;
  vorhandene Zeilen bleiben identisch, Fremdschlüssel intakt.
- Tatsächliches `ensureAccount()` erzeugt in beiden Varianten neue Konten mit0
  Tokens und erhält73 Tokens bei wiederholter Anmeldung.
- A: impliziter DB-Insert erhält0. B: impliziter Insert erhält weiterhin2;
  dieser Unterschied wird ausdrücklich getestet, nicht verschwiegen.
- Abbruch/Rollback an jeder SQL-Anweisungsgrenze stellt Schema und Daten wieder her.
- Lokales Hash-Journal verhindert doppelte Ausführung und verweigert geändertes SQL
  unter derselben Migrationskennung; Journal und Daten bleiben bei Konflikt erhalten.
  Dieses Testjournal ersetzt keinen Nachweis des tatsächlichen Hosting-Runners.
- Nachfolgende0017/0018 lassen sich in beiden lokalen Varianten anwenden.
- Kandidaten-Schema und alle betroffenen Snapshots tragen denselben DB-Default;
  UUID-Verkettung und Journal-Reihenfolge bleiben erhalten. Kein Default auslassen,
  während die reale DB weiterhin2 meldet: das wäre ein Schemaunterschied.

Bestehende Tests für die aktuelle Variante A bleiben vollständig bestehen.
Keine produktive Guthabenänderung, kein Drizzle-Generate gegen Produktionsdaten.
Für B wird `.default(2)` nur im Vorschlag verwendet, nicht in `db/schema.ts`.
Die Regel »neue Konten0« bleibt im expliziten Konto-Insert; zusätzliche Insert-Pfade
müssen vor einer Umstellung ausgeschlossen und durch Tests begrenzt werden.

## Benötigte Betreiberentscheidung und Ausführungsbelege

1. Unterstützte vollständige D1- und R2-Sicherung mit Kennung, Prüfsummen und
   erfolgreich getestetem Rückspielweg. Git/Build/Site-Version genügt nicht.
2. Nur lesend: tatsächlicher Migrationsstand und `PRAGMA table_info(accounts)` in
   jeder betroffenen Umgebung. Bei fehlender oder widersprüchlicher Historie stoppen.
3. Entscheidung A oder B. Bei B erst einen separaten überprüfbaren Änderungsstand
   für SQL, Schema, Snapshots und Journal erzeugen; keine bereits angewendete Datei ändern.
4. Ausführung0014–0018 gemäss bestätigtem Runner und atomaren Grenzen; eigene Freigabe.
5. Danach Zeilenzahlen/Prüfsummen, Guthaben, Ledger, Fremdschlüssel und neues Konto0
   prüfen. Bei Abweichung keine automatische Korrektur, sondern unterstützter Restore.

**Nicht verifiziert:** Hosted-Transaktionen, tatsächliche Migrationshistorie,
vollständige Produktionssicherung und Restore. Keine dieser lokalen Prüfungen
belegt die Einsatzbereitschaft der Produktion.

# Sicherung und Wiederherstellung: Nachweisgrenzen und lokale Prüfung

Stand02.12.2026. X-01 aus der Frontend-/Backend-Übergabe. Kein vollständiges
Produktionsbackup oder Hosting-Restore durch diese Datei behauptet.

## Aktuell extern gelesen

Native Sites-Abfrage derselben Site und `DB`: weiterhin private Custom-Audience
mit einem erlaubten Nutzer, keinen externen Besuchern, neuester gespeicherter
Version68 und21sichtbaren Tabellen. `production_offer_drafts`,
`ai_usage_admissions` und neue Auth-Tabellen sind nicht in der Übersicht.
Das ersetzt weder eine Migrationshistorie noch `PRAGMA table_info(accounts)`.

Die aktuell verfügbaren Sites-Werkzeuge liefern begrenzte Tabellenansichten,
keinen vollständigen D1-/R2-Export und keinen bestätigten Wiederherstellungsbefehl.
Historisch wurde eine einzelne lange Gestaltungszeile bereits gekürzt. Nicht
erneut private Kundendaten lesen, bloss um dieselbe Grenze zu demonstrieren.
Kein Schattenendpoint, keine eigene Export-API mit erweitertem Zugriff und kein
gekürzter Tabellenreader als Ersatzbackup. Vor jeder Migration weiter blockiert:
unterstützter vollständiger Export und tatsächlicher Restore-Nachweis.

## Neu: unabhängiger Offline-Integritätsprüfer

`scripts/verify-backup.mjs` liest eine **bereits lokal exportierte SQLite-Datei**,
einen vollständigen lokalen Objektordner und ein getrennt gewonnenes Referenz-
manifest. Es kontaktiert kein Hosting und führt keine Produktions-SQL aus.

```powershell
node scripts/verify-backup.mjs --database outputs/private-backup/restored.sqlite --objects outputs/private-backup/objects --manifest outputs/private-backup/reference-inventory.json
```

Die genannten Pfade sind ausschliesslich lokale Zielbeispiele; diese Dateien
wurden nicht als echte Produktionssicherung erzeugt. Private Sicherungen und
Manifeste nicht in Git oder Chat hochladen. Der Objektordner darf nur die
gesicherten R2-Dateien enthalten; zusätzliche Dateien werden als Abweichung erkannt.

Prüfungen:

- SQLite-Integrität und Fremdschlüssel, Schema-SHA und vollständige Tabellenliste
  einschliesslich `sqlite_sequence`, wenn vorhanden.
- Jede Zeile einschliesslich langer JSON-/BLOB-Werte, NULL und64Bit-Ganzzahlen;
  Multiset-Hashes erkennen geänderte Inhalte auch bei unveränderter Zeilenanzahl
  und berücksichtigen doppelte Zeilen. Keine Kürzung, keine Werte im Bericht.
- Jedes Objekt als Rohbytes: relativer Schlüssel, Grösse und SHA256. Zusätzliche,
  fehlende oder geänderte Dateien werden abgewiesen. Symlinks/Junctions innerhalb
  des Objektbaums, ungeeignete Dateitypen und während des Lesens erkennbare
  Änderungen werden gesperrt.
- CLI-Ausgaben enthalten nur technischen Status und Zähler, keine echten
  Kundendaten, Originalwerte oder Rohfehlermeldungen.

Die importierbare Funktion `backupInventory(db, objectDirectory)` erstellt den
Vergleichsstand aus den vollständig bereitgestellten Quelldaten. Ein Manifest,
das erst aus derselben beschädigten Sicherung erstellt wurde, belegt deren
Vollständigkeit gegenüber Produktion selbstverständlich nicht. Lesende Quelle
und Rückspielung müssen aus demselben nachgewiesenen konsistenten Zeitpunkt stammen.

Ein positiver Offlinebericht sagt deshalb ausdrücklich:

```json
{ "offlineInventoryMatches": true, "sourceCompletenessVerified": false, "hostedRestoreVerified": false }
```

**Diese beiden `false` sind keine automatisch zu öffnenden Freigabeschalter.**
Der Prüfer allein kann Herkunft/Vollständigkeit eines Hosted-Exports oder die
Wiederherstellung in die wirkliche D1-/R2-Bindung nicht belegen.

## Tatsächlich lokal getestet

Synthetische Datenbank mit allen vorhandenen Migrationen, aktivem Abo,73Tokens,
Ledger, einem langen ungekürzten JSON-Wert, BLOB und grosser Ganzzahl. Über die
lokale SQLite-Backupfunktion in eine neue Datei kopiert und diese read-only
gegen den Referenzstand geprüft. Hash-, Zeilen-, FK- und Objektvergleich passen.
Veränderte Bytes, ein anderer Kontostand, gekürzter Text, entfernte doppelte
Zeilen, abweichendes Schema, FK-Schäden und unsichere Objektverweise werden erkannt.
Das ist ein Offline-Restore-Test, kein Hosted-D1-Restore.

## Noch notwendiger Betreiber-/Hostingnachweis

1. Unterstützten D1-/R2-Vollsicherungsweg der vorhandenen Site bereitstellen,
   einschliesslich Kennung, konsistentem Zeitpunkt und vollständigem Objektbestand.
2. Sicherung geschützt aufbewahren; Referenz-Schema, Tabellen-/Objektmanifest
   und Hashes aus der vollständig nachgewiesenen Quelle festhalten.
3. In isolierter unterstützter Hosting-Umgebung wiederherstellen. Alle Tabellen,
   langen Werte, Guthaben, Ledger und gespeicherten Designs sowie R2-Dateien
   vergleichen; Wiederherstellung von Daten und Dateien zusammen dokumentieren.
4. Produktions-Migrationshistorie und Kontospalten separat lesen. Unklaren Stand
   von0016 nicht umschreiben. Fehler-/Rückspielweg und benötigte Berechtigung
   festhalten und die konkrete Produktionsanwendung gesondert freigeben.

Bis diese Nachweise vorliegen: weder0014–0018 produktiv ausführen noch deployen.
Die frühere Freigabe einer privaten Bereitstellung ersetzt keine dieser Voraussetzungen.

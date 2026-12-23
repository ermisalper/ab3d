# Sicherung und Wiederherstellung: Nachweisgrenzen und lokale Prüfung

Stand 14.12.2026. X-01 aus der Frontend-/Backend-Übergabe.

## Erste Sicherung der bestehenden Site

Der Betreiber hat die Antwort des OpenAI-Supports übermittelt. Die öffentliche
Sites-Hilfe bestätigt, dass die gemeinsame Sicherung und Rückspielung von
Datenbank und Uploads keine eingebaute Funktion ist. Die Versionsfunktion
stellt den Code wieder her. [Offizielle Sites-Hilfe](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)

Die nachgereichte Antwort des OpenAI-KI-Supports nennt für den vollständigen
Export eine eigene Exportlogik in der Site, die zuerst bereitgestellt werden
müsste. Sie nennt keinen gesonderten Leseweg für die bereits laufenden Bindings.
Der beschriebene Ablauf erfüllt daher die Voraussetzung einer vollständigen
Sicherung vor jeder neuen Bereitstellung nicht. Es liegt weiterhin weder
ein vollständiger Produktions-Export noch ein gehosteter Probe-Restore vor.

Historische Sites-Abfrage vom 02.12. für diese Site und `DB`: private Custom-Audience
mit einem erlaubten Nutzer, keinen externen Besuchern, neuester gespeicherter
Version 68 und 21 sichtbaren Tabellen. `production_offer_drafts`,
`ai_usage_admissions` und neue Auth-Tabellen sind nicht in der Übersicht.
Das ersetzt weder eine Migrationshistorie noch `PRAGMA table_info(accounts)`.

Die erneute Sites-Abfrage vom 14.12. bestätigt den Inhaberzugang, Cloudflare
als Hosting-Anbieter und 21 Tabellen im Binding `DB`, ohne gekürzte
Tabellenliste. Version 65 (`6e36c1d`) ist erfolgreich bereitgestellt. Version
68 (`0cd2edd`) ist gespeichert. Abgefragt wurden Metadaten und die
Tabellenübersicht. Ein vollständiger D1-/R2-Export ist weiterhin offen.

Die bisherige Tabellenansicht kürzt lange Felder. Für die erste Sicherung
brauchen wir bestätigten Lesezugriff auf die vorhandenen Bindings `DB` und
`BUCKET` ausserhalb dieser Ansicht. Ein separat verfügbarer Cloudflare-Zugang
ist für Sites-gehostete Ressourcen nicht nachgewiesen. Nur wenn der Hoster
für beide Ressourcen einen autorisierten Zugriff bereitstellt, kommen D1-Export
und vollständige R2-Objektabfrage über die jeweiligen Anbieterwerkzeuge infrage.
[Cloudflare D1 Export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) ·
[Cloudflare R2-Objekt- und Metadaten](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)

Ein neuer Exportpfad im Worker würde erst nach einer Bereitstellung auf die
Live-Bindings zugreifen. Er löst damit die Voraussetzung für die erste
Sicherung vor dem Update nicht. Kein Export-Endpunkt, keine Erweiterung der
Zugriffsrechte und keine Bereitstellung im laufenden Auftrag.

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
  Fehlerhaft kodierte SQLite-Texte werden über ihre Originalbytes geprüft.
  Unendliche REAL-Werte und negatives Null behalten eine eindeutige Darstellung.
- Jedes Objekt als Rohbytes: relativer Schlüssel, Grösse und SHA-256. Zusätzliche,
  fehlende oder geänderte Dateien werden abgewiesen. Symlinks/Junctions innerhalb
  des Objektbaums, ungeeignete Dateitypen und während des Lesens erkennbare
  Änderungen werden gesperrt.
- Mit einem Version-2-Manifest zusätzlich die wiederherstellbaren
  R2-HTTP- und Anwendungsmetadaten je Schlüssel. Fehlende, doppelte oder
  geänderte Metadaten melden einen Fehler. Die abgelegte Referenz enthält
  Metadaten-Hashes. Beim Upload neu vergebene Zeitstempel und Versionen
  gehören separat in den Herkunftsnachweis einer echten Sicherung.
- CLI-Ausgaben enthalten nur technischen Status und Zähler, keine echten
  Kundendaten, Originalwerte oder Rohfehlermeldungen.

Die importierbare Funktion `backupInventory(db, objectDirectory, r2Metadata)`
erstellt mit dem optionalen dritten Argument ein Version-2-Manifest. Dafür
braucht es einen separaten Satz Metadaten aus der Quelle zum Sicherungszeitpunkt.
Nach dem Restore die Metadaten erneut aus dem getrennten Ziel-Bucket lesen und
als JSON-Datei mit `--r2-metadata outputs/private-backup/restored-metadata.json`
an den Prüfer geben. Das Format ist ein Array mit je einem Eintrag pro Datei:

```json
[{ "key": "fixture.png", "httpMetadata": { "contentType": "image/png" }, "customMetadata": {} }]
```

`cacheExpiry` wird als ISO-Zeitpunkt mit UTC und Millisekunden gelesen. Beide
Metadatenobjekte sind auch bei leeren Werten erforderlich. Verzeichnispfade
müssen sich verlustfrei und eindeutig auf Originalschlüssel abbilden lassen.
Das gilt besonders für Gross-/Kleinschreibung unter Windows. D1 und R2 brauchen
einen nachgewiesenen gemeinsamen konsistenten Stand. Zwei getrennte Abrufe
während laufender Schreibvorgänge belegen diesen Stand nicht.

Ein positiver Offlinebericht sagt deshalb ausdrücklich:

```json
{ "offlineInventoryMatches": true, "r2MetadataMatches": true, "sourceCompletenessVerified": false, "hostedRestoreVerified": false }
```

`r2MetadataMatches` ist bei älteren Version-1-Manifesten `false`.
Herkunft, Vollständigkeit und Rückspielung in gehostete Bindings benötigen
weiterhin separate Nachweise.

## Tatsächlich lokal getestet

Synthetische Datenbank mit allen vorhandenen Migrationen, aktivem Abo,73Tokens,
Ledger, einem langen ungekürzten JSON-Wert, BLOB und grosser Ganzzahl. SQLite in
eine neue Datei und Objektbytes in einen separaten Ordner zurückgespielt.
Geänderte Bytes, ein anderer Kontostand, gekürzter Text, entfernte doppelte
Zeilen, abweichendes Schema, FK-Schäden und unsichere Objektverweise werden
erkannt. Eine separate synthetische R2-Metadatenliste prüft fehlende oder
geänderte Metadaten bei unveränderten Objektbytes.

In einem getrennten lokalen Miniflare-Probelauf wurden synthetische R2-Bytes
und Metadaten aus einem Quell-Bucket in einen anfangs leeren Ziel-Bucket
übertragen, erneut aus beiden Bindings gelesen und mit einer wiederhergestellten
SQLite-Datei verglichen. Das Referenzergebnis stimmte. Ein zweiter Lauf mit
identischen Bytes und ohne den ursprünglichen Cache-Header wurde abgewiesen.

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

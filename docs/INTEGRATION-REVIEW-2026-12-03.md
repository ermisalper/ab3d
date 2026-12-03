# Gemeinsamer Prüfstand · 03.12.2026

Repository `ermisalper/ab3d`, Integrationsbranch `codex/integration-review-2026-12`.
Lokaler Quellordner: `C:\Users\berk1\OneDrive\Desktop\ab3d`.

## Übernommene Stände

- Frontend PR9: `6d3146e6d5ec7899f2dbf6a009442c044fd5c2db`, einschliesslich
  CAPPATEX-Rechtsseiten5429bed, Studio-Schritten1–3 und inaktivem Login.
- Backend PR10: `3f78aa5ca98c52c70b42f79327cc47463cb195d3` mit Auth-Vertrag D.4,
  Printify-Bestätigungsprüfung und lokalem Backup-Integritätsprüfer.
- Gemeinsamer Merge4548ec3 nur im Integrationsbranch. Der Add/add-Konflikt der
  Handoff-Datei wurde mit a01d2d9 als gemeinsamer Dokumentbasis aufgelöst;
  beide Seiten der Ergänzung in Abschnitt C bleiben enthalten.
- Die beiden Ursprungsbranches und main wurden nicht verändert. Main ist ein
  Vorfahr des Kandidaten; der vorgesehene PR enthält auch die bisherigen,
  bislang nicht nach main übernommenen Entwicklungsarbeiten.

## Ergänzende Integrationskorrekturen

`app/legal-links.ts` verwendet Claudes `brandUrl`. CAPPATEX-Checkoutattribute
und Anmeldemail zeigen auf die eigenen Rechtsseiten. Gemeinsames Konto und
markenübergreifender Tokenkauf behalten die bestehenden AB3D-Rechtsseiten;
explizite URLs verhindern einen stillen Wechsel über das Domain-Rewrite.
Die drei Zustimmungslinks der bestehenden Tokenkomponente wurden entsprechend
gebunden. Keine Rechtstexte, Preise, IDs, Datenbank oder Auth-Verträge geändert.
Shopify-eigene Rechtstexte und Benachrichtigungsvorlagen bleiben ungeprüft.

Der tatsächliche Frontend-Loginadapter wird jetzt automatisch im Backendtest
mitgeprüft, sobald er im Checkout vorhanden ist. Keine manuelle externe Kopie
mehr für diesen gemeinsamen Stand nötig; der explizite optionale Pfad bleibt
für separate Backend-Checkouts kompatibel.

## Nachweise und Grenzen

- `pnpm check`: TypeScript, ESLint, ein Produktionsbuild und **1037/1037Tests**
  erfolgreich,0übersprungen. Anwendungs- und Komponentenprüfungen mit lokalen
  SQLite-Daten und simulierten Providerantworten; kein echter Mail-/KI-Aufruf.
- D.4-Frontendadapter gegen echte Backendrouten, Marken-Mailtexte und
  CAPPATEX-/Token-Checkoutattribute geprüft. Zusätzliche Routingregression
  simuliert getrennte Domains nur im Test (`example.test`).
- `git diff --check` ohne Fehler. Quellscan492Dateien,0bekannte Secret-Treffer;
  kein allgemeines Sicherheitszertifikat. Keine Secrets committed.
- Browseröffnung von `http://localhost:3186` wurde am03.12. durch eine gespeicherte
  Browserberechtigung verweigert. Kein anderer Browser, Port, HTTP-Client oder
  Screenshot-Weg als Umgehung verwendet. Sichtprüfung320/390/Desktop und
  Öffnung im gewünschten Tab sind damit **offen**. Devserver startete lokal;
  das ist kein Nachweis einer erfolgreich gerenderten Seite.
- CI des neuen PR wird separat auf GitHub dokumentiert. Die vorher erfolgreichen
  Einzel-PR-Prüfungen ersetzen die gemeinsame Prüfung nicht.

## Vor Freigaben

Der Kandidat ist zur Codeprüfung vorbereitet, keine pauschale Verkaufs- oder
Live-Abnahme. Main-Übernahme erst nach ausdrücklicher Betreiberbestätigung.
Kein Auto-Merge und keine Bereitstellung durch diesen Prüfauftrag.

Der neue E-Mail-Login bleibt deaktiviert. Vor Aktivierung muss Claude die
Konto-Abmeldung vom reinen ChatGPT-Link auf den eigenen POST-Logout für
E-Mail-Sitzungen ergänzen. Mailanbieter/Absender/Datenschutz/Zustellprüfung
und Hosting-Gastzugang bleiben offen. Keine Betreiberrechte per Code freischalten.

Vollständiges DB-/Dateibackup, unterstützter Restore und konkrete
Migrationsfreigabe fehlen weiterhin. Migrationen0017–0018 nur lokal getestet;
keine Produktionsmigration. Reale Produkt-/Preis-/Versand-/Etikettennachweise
und Bestellabnahme bleiben separate Voraussetzungen; sämtliche Verkaufssperren
und Produktionssperren bleiben erhalten.

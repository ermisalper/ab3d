# Backend-Verkaufsstart — Codex, 02.12.2026

Ziel: zwei eigenständige Marken bis 23.12.2026, ohne verpflichtendes ChatGPT-Konto.
Arbeitsbranch `codex/backend-launch-2026-12`, Ausgangspunkt `ad095d065b22e276b430e46faeb457ec59794533` (codex/cappatex-production).
Claude arbeitet separat in PR #9. Keine parallelen Änderungen an dessen UI-Dateien.
Die Datei docs/CHATGPT-CODEX-HANDOFF.md war beim ursprünglichen Start noch nicht vorhanden;
bei der Fortsetzung aus `a1df902` wurde sie vollständig aus Claudes PR9 gelesen.
Keine konkurrierende Kopie auf diesem Branch angelegt.
Keine Veröffentlichung, Produktionsmigration, Anbieter-Schreiboperation, echte Zahlung oder kostenpflichtige Generierung.

## P0 — Kundenidentität

Entscheidung des Betreibers: eigenes Kundenlogin, kein ChatGPT-Zwang. Empfehlung zur Abstimmung: passwortloser E-Mail-Code über einen geprüften Auth-/Mailanbieter; spätere optionale Google-/Apple-Anmeldung. Noch kein Anbieter gewählt oder beauftragt. Vor Implementierung Hosting-Fähigkeit, Kosten, Domains/Callback-URLs, Mail-Absender, Datenhaltung und Datenschutz prüfen.
Aktuell liest app/chatgpt-auth.ts die von Sites gesetzte Identität; alle geschützten Routen verwenden diese. D1 accounts.email ist bestehender Primärschlüssel. Keine Konten neu anlegen, zusammenführen oder Guthaben verändern, nur weil ein Browser eine E-Mail behauptet.

Vertrag zur Abstimmung mit Claude (vorgeschlagen, noch nicht implementiert):
- POST /api/auth/start: E-Mail, sichere relative Rückkehradresse; neutrale Antwort unabhängig von Kontobestand, Rate Limits, kein Benutzer-Enumeration.
- POST /api/auth/verify: einmaliger Code/Challenge, serverseitige Verifikation, Ablauf, begrenzte Versuche, einmaliger Verbrauch; Rotation der Sitzung.
- POST /api/auth/logout: Sitzung widerrufen; Origin/CSRF-Schutz.
- GET /api/account: bisherige Antwortstruktur für authentifizierte Kunden möglichst beibehalten.
- Hostgebundene Secure/HttpOnly/SameSite-Cookies, keine Tokens im Local Storage; zwei Domains können getrennte Sessions bei gemeinsamem Konto haben.
- Authentifizierungsadapter liefert nur verifizierte Identität. Bestehende Konten über belegte Identität eindeutig zuordnen; bei Normalisierungs-Kollisionen oder abweichender E-Mail manuelle sichere Kontoverknüpfung. Keine automatische Zusammenführung. Betreiberrechte getrennt absichern, MFA für Betreiber prüfen.
- Gast-Checkout für fertige Artikel prüfen; personalisierte KI-Aufträge brauchen nachvollziehbare Identität, Rechte und Token-Guthaben.
- Vor Launch: neue Anmeldung, falscher/abgelaufener/wiederverwendeter Code, Rate Limits, Logout, Session-Fixation, CSRF, fremde Ressourcen, bestehende Guthaben, Betreiberrechte und beide Domains prüfen.
- Falls Sites Gäste schon vor dem App-Code zum ChatGPT-Login zwingt, ist ein anderer öffentlicher Hosting-Weg erforderlich; keine Umgehung privater Zugriffsregeln.

## P0 — Shopify / Printify

Vorhandenen Checkout und HMAC-Paid-Webhook, unveränderliche Snapshots, Druckdateien und createDraftOnce weiterverwenden. Erster Fix auf diesem Branch: Printify-Entwurf erst dann als draft_ready bestätigen, wenn die D1-Statusänderung genau eine Zeile erfolgreich aktualisiert hat; unklare Speicherung sperrt Wiederholung. Regression mit simulierten Anbietern. Kein Live-Nachweis.
Noch offen: aktuelle Blanko-/Variantenzuordnung, verifizierte Front-/Back-Geometrie, Pflichtlayer, CHF-Verkaufspreise/Margen, CH/LI-Versand, echte Storefront-/Checkout-Verfügbarkeit, native Printify-Importtrennung, Webhook-Zustellung von aussen, API-Schreibrechte. Vorschauprofile laufen am 21./22.12. aus, frühzeitig neu abnehmen. Keine Freigaberegister füllen ohne Nachweise.
Abnahme: Front, Back und beide Seiten; unveränderliche Originaldatei; falsche Zahlung, Wiederholung, Preis-/Versandänderung und unklare Anbieterantwort; genau ein Entwurf; separate manuelle Produktion. Testbestellungen nur nach ausdrücklicher Zustimmung.

## P0 — Daten / Hosting

Siehe docs/NEXT-MANUAL-STEPS.md. Vollständige D1-Sicherung (inkl. langer JSON-Felder) und R2-Datei-/Hashmanifest; konsistenter Zeitpunkt, sicherer Speicher, Restore in isolierter Umgebung, Zeilen-/Hash-/FK-/Guthabenabgleich und dokumentierter Rückspielweg. Erst dann Deployment/Migration. Hosting- und Anbieterzugriffe nicht bestätigt.
Migration 0016 nicht stillschweigend ändern: ensureAccount setzt 0 explizit, alte DB-Spalte Default 2, Drizzle Default 0; tests/account-enrollment.test.mjs fordert auch bei weggelassener Spalte 0. Die Empfehlung, den Spaltentausch wegzulassen, ist daher nicht ohne Ersatzmechanismus und Schema-/Testabgleich akzeptabel. Zuerst Live-Migrationshistorie und atomaren Hostingweg bestätigen; keine angewendete Migration umschreiben.
Eigene Domains und Shopify-Tarif erst nach Betreiberentscheidung. Prüfen, ob öffentlicher Webhook und eigener Login auf Hosting unterstützt werden.

## P0 — AB3D-Produktion

Vorhandene /api/production-orders, /api/ab3d/operations, db/production-offers.ts nutzen. Ziel: Anfrage -> geprüfter unveränderlicher Angebotsstand -> Kundenannahme -> vollständige Adresse -> verifizierter Zahlungsbeleg -> dauerhaft archivierte geprüfte Produktionsdatei in R2 -> manuelle Fertigungsfreigabe -> QS -> Versand. Zustände nicht vermischen; kein Angebot ist eine Zahlung. Keine erfundenen Kosten oder Lieferzusagen. Betreiber entscheidet tatsächliche Material-/Druckzeit-/Versandkosten, Zahlungsweg, Marge und externe Fertigung.

## Koordination / Freigaben

Claude: UI, Login-Oberfläche nach abgestimmtem API-Vertrag, Studios, mobile Bedienung, Domain-Routing. Codex: Auth, DB, API, Zahlung, Produktion; gemeinsame Dateien erst nach Abstimmung. PR #9 nicht automatisch mergen. Separate PRs gegen codex/cappatex-production, anschliessend Integrationscheck.
Zugang zu Shopify, Printify und Sites-/D1-/R2-Verwaltung sowie Restoreweg muss noch im geeigneten autorisierten Arbeitskontext geprüft werden. Kein Secret in Git/Chat. Domains und Shopify-Tarif nicht kaufen/wechseln.

## Fortsetzung aus a1df902 · 02.12.2026

**Übernommen und geprüft:** PR10 offen/Draft mit genau dem zugewiesenen Branch,
PR9 offen und separat auf `claude/bestandsaufnahme-2026-12` (beim Abgleich
`d3854f8`). Dessen57geänderte Dateien und Übergabe gelesen. Keine seiner UI-,
CSS-, Marken-, Proxy- oder Komponenten-Hilfsdateien bearbeitet oder gemergt.
Backend-Baseline: `pnpm check`,966/966Tests, TypeScript, ESLint, Build erfolgreich.

**Kundenlogin umgesetzt, default-off:** Betreiber hat Shopify-Kundenkonten
zusätzlich zu ChatGPT bestätigt und anschliessend den direkten D.4-Codevertrag
aus PR9/a01d2d9 beauftragt. Beide Wege vorbereitet; die neue Oberfläche bedient
direkt D.4, ohne Änderung an Claudes Dateien. Neue API-Routen und zentrale kompatible Identität,
S256-PKCE/State/Nonce, signierte ID-Tokens, explizit bestätigte E-Mail, persistente
Versuchsgrenzen, verschlüsselte Anmeldung und hostgebundene widerrufbare Sitzungen.
Bestehende Konten exakt zugeordnet, keine Normalisierungskollisionen zusammengeführt,
neue Konten0Tokens. Betreiber-/Unlimited-/Pilotadressen benötigen separaten sicheren
Verknüpfungsweg. Provider-Tokens werden nach Prüfung verworfen. Vertrag und echte
Aktivierungsvoraussetzungen: [EMAIL-CODE-LOGIN-CONTRACT.md](EMAIL-CODE-LOGIN-CONTRACT.md);
OAuth-Alternative: [CUSTOMER-AUTH-CONTRACT.md](CUSTOMER-AUTH-CONTRACT.md).
Migrationen0017–0018 erzeugt und nur lokal mit Bestandsdaten und Rollback getestet.
Keine vorhandene Migration umgeschrieben, insbesondere0016 unverändert.
36gezielte neue Auth-Regressionen erfolgreich, einschliesslich tatsächlicher
Auth-/Konto-Routen, Signaturprüfung und erhaltener73Tokens/aktiven Abos/Motive.
Abschlussstand lokal: `pnpm check` erfolgreich mit1009/1009Tests,0übersprungen,
TypeScript, ESLint und Produktionsbuild. Separate Adapterprobe aus PR9/a01d2d9:
37/37Tests gegen echte Backendrouten und simulierten Mailanbieter. Quellscan:
445Dateien,0bekannte Secret-Treffer; kein Beweis völliger Geheimnisfreiheit.
Mailprovider- und Browserabnahme ausdrücklich offen; alle neuen Schalter aus.

**Printify-Webhook korrigiert:** Neue Regressionen reproduzierten drei Fehler:
HTTP202 mit gültig aussehender Upload-/Produkt-/Auftrags-ID wurde als abgeschlossen
behandelt. Nur abgeschlossene200/201-Bestätigungen werden jetzt übernommen;
Vorlagenlesen verlangt200. Upload/Produkt bleiben bei202 in manueller Prüfung,
Auftragsannahme in `creation_uncertain`, keine Wiederholung der Anbieter-Schreibvorgänge.
Alle188bestehenden/ergänzten CAPPATEX-Routentests erfolgreich. Der vollständige
simulierte Front-/Back-/Beidseiten-Checkout war bereits vorhanden und besteht;
`multiside_checkout_pending` betrifft die ungeprüfte direkte Browsereingabe,
nicht die vorhandene gespeicherte Schema2-Vorbereitung. Keine zweite Bestellstrecke.

**Backupprüfung umgesetzt, Produktion weiter blockiert:** Lokaler unabhängiger
Prüfer für Schema, vollständige Tabellen/Zeilen, lange JSON-/BLOB-Werte,
Guthaben, FKs und rohe Objektbytes. Vier neue Offline-Tests mit echtem lokalen
SQLite-Backup/Restore und absichtlich beschädigten Daten erfolgreich.
Keine Hosted-Sicherung behauptet; [Prüfvertrag](BACKUP-RESTORE-VERIFICATION.md).

**Tatsächlich extern nur gelesen:** Sites weiterhin Custom/private,1erlaubter
Nutzer,0externe Besucher, neueste gespeicherte Version68,21Tabellen. Kein belegter
vollständiger Export-/Restoreweg und keine sichtbare Migrationshistorie. Nicht
aus fehlenden Tabellen ableiten,0016 sei nachweislich nie irgendwo gelaufen.
Printify-Audit `2026-12-02T22:00:33.324Z`: richtiger Shop23104859,60Front- und
32aktuell registrierte Back-Datenzuordnungen passen; Pullover-Varianten404.
24registrierte Fotoquellen geprüft:12unverändert,12abweichend. Fertige Shopify-
Kollektion lesbar, Blankokollektion nicht über Storefront bestätigt;0neue
Shopify-Variantenbindungen. Keine Profile/Fristen/Produktkanäle oder Freigaben geändert.
Öffentliche Shopify-OpenID-Discovery GET200 und richtige Shopissuer/Endpunkte
belegt; keine Client-ID, tatsächliche JWT-Claims oder Browseranmeldung bestätigt.

**Offen:** Kommerzielle Preise/Margen, CH-/LI-Kundentarife, Pflichtlayer,
Importtrennung, Schreibrechte und echte Webhookzustellung. Vollständige AB3D-
Angebotsannahme/Adresse/Zahlungsbeleg/Archiv-/QS-/Versandstrecke noch nicht
implementiert; bestehende unverbindliche Anfrage/Angebotsverwaltung bleibt erhalten.
Als nächstes versionierten Angebots-/Datei-Vertrag mit Claude abstimmen und
die fehlende Archiv-/Annahmestrecke auf den vorhandenen Routen ergänzen.
Keine echte Zahlung, Bestellung, Mail, KI, Produktionsfreigabe oder Veröffentlichung.

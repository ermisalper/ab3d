# Start-Checkliste AB3D Swiss und CAPPATEX · Stand 08.12.2026

**Kurz:** Die Oberflächen beider Marken sind fertig und offline geprüft. **Verkaufsstart ist noch nicht möglich.**
Codex hat am 07.12. die Sicherheitsfixes offline umgesetzt (noch ohne Live-Nachweis); es fehlen weiter Abläufe im Backend
(Codex) sowie Freigaben, Sicherung und Nachweise des Betreibers.
Diese Liste ist nur eine Übersicht. Die Details stehen in den maßgeblichen Dokumenten:

- Betreiberschritte: [NEXT-MANUAL-STEPS.md](NEXT-MANUAL-STEPS.md)
- Ablaufprüfung von Codex (06.12., Nachtrag 07.12., auf `codex/integration-review-2026-12`): `docs/ABLAUF-PRUEFUNG-2026-12.md`
- Aufgabenstand Claude/Codex: [CHATGPT-CODEX-HANDOFF.md](CHATGPT-CODEX-HANDOFF.md)

Zeichen: ✅ erledigt · ⏳ in Arbeit / wartet auf Vorstufe · ❌ fehlt · 🔒 bewusst gesperrt bis zur Freigabe

Prüfarten werden getrennt genannt: **Offline** = Tests ohne Anbieter, **Browser** = lokaler Chromium mit
synthetischen Daten, **DB** = lokale SQLite-Testdatenbank, **Anbieter/Live** = echte Shopify-/Printify-/Hosting-Antwort.
Bestandene Offline- oder Browserprüfungen sind **keine** Live-Abnahme.

## 1. Oberfläche (Claude)

| Bereich | Stand | Prüfart |
|---|---|---|
| Startseiten AB3D und CAPPATEX, Navigation, Produktkarten, Warenkorb | ✅ | Offline, Browser |
| Checkout-Oberflächen beider Marken (C-08), nächste Schritte nach Fehlern (F10) | ✅ | Offline, Browser (C-08) |
| Checkout-Wiederaufnahme (D.2): AB3D sendet `requestId` je Versuch, „bereits begonnen“ führt zu Kontakt statt Wiederholen (`0cc0978`) | ✅ in PR9 · ⏳ im Integrationsstand erst nach dem nächsten Merge | Offline |
| Sicherheits-Header (CSP, nur beobachtend): Seiten, 3D-Viewer und Schriften ohne Verstoss; einziger Fund: Favicon-Adresse ist absolut und wäre auf fremden Hosts blockiert | ⏳ Entscheidung vor dem Scharfschalten (siehe Übergabe C, 08.12.) | Browser, nur lokal |
| AB3D-Studio und CAPPATEX-Studio (Gestalten, Druckseiten, Wiederaufnahme) | ✅ | Offline, Browser |
| Konto, Sammlung, Gestaltungen (C-06), Betreiberbereiche (C-05) | ✅ Darstellung mit synthetischen Daten | Offline, Browser (axe 0) |
| Eigene 404-Seite je Marke, keine toten internen Links (27 öffentliche Seiten) | ✅ | Browser |
| Barrierefreiheit (axe 0 auf allen geprüften Seiten), SEO/schema.org je Marke | ✅ | Browser |
| Bildgrößen: lokale Bilder optimiert, Shopify-Produktbilder mit Bildvarianten | ✅ | Offline |
| Sitemap/Robots je Markendomain (F09) | ✅ vorbereitet, greift erst mit eingetragenen Domains | Offline, Browser |
| Login per E-Mail-Code | 🔒 Oberfläche fertig, bleibt aus (`EMAIL_CODE_LOGIN_LIVE=false`) | Offline |
| Abmelden über `POST /api/auth/logout` | ⏳ erst gleichzeitig mit dem Login-Wechsel (mit Codex) | – |
| Sichtprüfung mit echtem Konto (B-14) und auf echten Handys | ❌ braucht Betreiberzugang | – |
| Browserprüfung Integrationsstand: lokale Merge-Vorschau Codex `e78c45d` + Claude `1b79e76` (nicht gepusht): 1082/1082 Tests, 27 Seiten ohne tote Links, axe 0 auf 13 Seiten × Desktop/390 px, kein Überlaufen bei 320/390 px. 08.12.: Merge-Vorschau `41b723a` + `0cc0978`: 1180/1180 Tests, CSP-Prüfung auf 13 Seiten × Desktop/390 px | ✅ öffentliche Seiten · ⏳ nach dem echten Integrations-Merge kurz wiederholen | Offline, Browser |
| Oberfläche für AB3D-Auftragsannahme (F06) und Löschen von Werken (F07) | ⏳ wartet auf Backend-Vertrag bzw. Aufbewahrungsregel | – |
| Bekannte Kleinigkeit: Titel der 404-Seite zeigt den Standardtitel (vinext übernimmt den Titel der not-found-Seite nicht) | offen, unkritisch | Browser |

## 2. Backend (Codex)

| Punkt | Stand |
|---|---|
| F01–F05: interne Sicherheits-/Bestätigungsbefunde (vertraulich, nicht öffentlich beschrieben) | ✅ offline (F01, F02, F04, F05) · ⏳ F03 teilweise · Live-Nachweis offen |
| F06: verbindliche AB3D-Auftragskette (Annahme → Zahlung → Freigabe → QS → Versand) | ⏳ Konzept und API-Vertrag (X-06), noch keine Umsetzung/Migration |
| F07: Löschprozess für Galeriewerke samt Dateien | ⏳ drei Optionen beschrieben, wartet auf Aufbewahrungsregel |
| F08 / X-02: Migration 0016 – Variante festlegen und konsistent abschließen | ⏳ Entscheidungsvorlage lokal getestet; braucht Sicherung (B-01) und Freigabe (B-02) |
| F10: bestätigter Wiederaufnahmevertrag für Checkout | ✅ Server (Codex) und Oberfläche (Claude `0cc0978`), offline · ⏳ Integrations-Merge und Live-Prüfung |
| F11: Sicherheits-Header mit 3D-Viewer verträglich, echte Hosted-Antworten prüfen | ⏳ CSP nur beobachtend aktiv, lokal geprüft (Claude); echte Hosts offen |
| E-Mail-Code-Login: Backend vorbereitet und inaktiv | ⏳ wartet auf Mail-Anbieter, Hosting- und Betreiberabnahme |
| Printify-Nachweise laufen frühestens **21.12.2026** ab | ⏳ nur lesende Prüfliste vorbereitet (`docs/PRINTIFY-REVALIDIERUNG-2026-12.md` auf PR #11); neue datierte Belege nötig |
| Rückerstattung/Stornierung von Tokenkäufen | ❌ Geschäftsregel fehlt |

## 3. Betreiber (du)

| Nr. | Was | Bis |
|---|---|---|
| B-01 | Vollständige Sicherung von D1 und R2 mit Kennung, Zeitpunkt und getestetem Rückspielweg | sofort, vor jeder Migration |
| B-02 | Migration 0016: Variante freigeben (nach Codex-Prüfung) | nach F08 |
| B-03 | Printify: Lesezugang bestätigen, Schreibrechte erst später | bis 10.12. |
| B-04 | Shopify: Zugang zu Märkten, Versand, Webhooks für die Prüfung | bis 10.12. |
| B-07 | Rechtliche Angaben: verantwortliche Person/Firma, Adresse, Kontakt je Marke | bis 12.12. |
| B-08 | Verkaufspreise und Margen bestätigen | bis 12.12. |
| B-09 | Versand CH/LI bestätigen – die Seite zeigt heute „Kostenloser Versand ab CHF 80“; der Server rechnet bis dahin CHF 9 | bis 12.12. |
| B-10a | Mail-Anbieter und Absender je Marke freigeben | vor Login-Wechsel |
| B-05/B-06 | Domains wählen, Shopify-Tarif wechseln | nach Abnahme |
| B-14 | Konto, Sammlung, Gestaltungen mit echtem Konto ansehen | jederzeit |
| B-11/B-12 | Testbestellung und Produktionsfreigaben (kostenpflichtig, nur mit ausdrücklicher Zustimmung) | nach Codex-Fixes |
| B-13 | Veröffentlichung freigeben | vor 23.12. |

Angezeigte Beträge, die du bestätigen musst (vorhandener Inhalt, nicht neu erfunden):
- Banner „Kostenloser Versand ab CHF 80“ (B-09)
- Tokenpakete CHF 5 / 12 / 28 und Pläne CHF 0 / 16 / 12 / 26 (B-08)

## 4. Anbieter / Live-Nachweise (nach den Freigaben oben)

- Shopify: aktuelle Kollektionen/Varianten, Preise im Warenkorb, Checkout und Versand CH/LI, signierte Webhooks an die private Site.
- Shopify-CDN: Bildvarianten (`width`-Parameter) einmal live ansehen.
- Printify: Varianten, Druckseiten, Fotogeometrie, Etiketten, Versand; nativen Doppelimport ausschließen.
- Hosting: Export und Restore, Migrationsjournal, Login für Gäste, Schutz der Identitäts-Header, echte Sicherheits-Header.
- Mail: tatsächliche Zustellung und Absenderprüfung.

## Reihenfolge bis zum Start

1. B-01 Sicherung → Codex F03-Rest und F08 → B-02 Migration (nur mit Sicherung). Codex übernimmt PR9 `0cc0978` in den Integrationsstand.
2. B-03/B-04 Zugänge → Live-Nachweise Shopify/Printify vor dem **21.12.**
3. B-07/B-08/B-09 Angaben und Preise → Claude/Codex tragen nur bestätigte Werte ein.
4. Browserprüfung des endgültigen Integrationsstands (Claude) und Sichtprüfung mit echtem Konto (B-14).
5. Testbestellung nur mit deiner ausdrücklichen Zustimmung (B-11) → Veröffentlichung nur mit deiner Freigabe (B-13).

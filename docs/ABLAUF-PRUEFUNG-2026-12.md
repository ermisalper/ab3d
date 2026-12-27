# Ablaufprüfung AB3D Swiss und CAPPATEX · 06.12.2026

**Ergebnis: offline integrierbar, nicht verkaufsfreigegeben.** Die vorhandenen
Sperren bleiben bestehen. Keine produktive Migration, Bereitstellung, Mail,
Generierung, Bestellung oder Änderung von Anbieter-/Zahlungseinstellungen.

## Prüfstand und Grenzen

- Repository `ermisalper/ab3d`, Arbeitsbranch `codex/integration-review-2026-12`.
- Merge `cea7d1a77a9778326ca10355299a5f62f2664486`: vorheriger Integrationskopf
  `7b5b069` + PR9 `cf6d17ef470485098375a4b9087eeaee75fc946c`;
  PR10 `3f78aa5ca98c52c70b42f79327cc47463cb195d3` ist enthalten. `cf6d17e`
  ersetzt auf ausdrücklichen Betreiberauftrag die ältere Referenz `f247e2c` im Auftragstext.
- Einziger Merge-Konflikt: `docs/CHATGPT-CODEX-HANDOFF.md`. Beide Seiten erhalten,
  einschliesslich Integrationsprüfung 03.12., Rechtslinkentscheidung und späterem Logoutwechsel.
  Ursprungbranches und `main` unverändert; PR #11 bleibt Entwurf.
- Node **24.22.3**, gepinntes **pnpm 11.9.0** über `pnpm dlx pnpm@11.9.0`;
  Lockfile und Abhängigkeiten unverändert. Desktop-pnpm 11.25.0 nicht als Prüftool verwendet.
- Erstes `pnpm check`: TypeScript, ESLint und ein Produktionsbuild erfolgreich;
  **1052/1053 Tests**, ein Windows-CRLF-Fehler in `tests/c10-quality.test.mjs`.
  Nur Testquellen vor den unveränderten Assertions auf LF normalisiert. Keine UI-/CSS-Datei geändert.
- Abschliessend TypeScript und ESLint erneut erfolgreich; **1061/1061 Tests,
  0 übersprungen**, mit Netzwerksperre. +3 Tests für die Sperre, +5 Migration-Replay-Tests.
  Der erfolgreiche Build wurde wiederverwendet: nach ihm nur Tests, Testaufruf, CI und Dokumentation geändert.
- CI checkt jetzt ausdrücklich `github.event.pull_request.head.sha` aus, nicht
  den synthetischen Merge mit `main`. Der Lauf für den abschliessenden Berichtskommit
  wird nach dem Push in PR #11 mit SHA, Ergebnis und Link nachgewiesen.
- **Browser: nicht geprüft.** Kein erneuter Zugriff auf das gesperrte localhost:3186,
  kein anderer Zugangsweg. DOM-Tests verwenden reale Anwendungskomponenten, aber kein Browserlayout.
  Frühere axe-/Lighthouse-Angaben von Claude sind kein Sichttest dieses Integrationskopfs.
- **Anbieter: nur nachgebildet.** Keine Shopify-, Printify-, OpenAI-, Meshy-, Mail-
  oder Hosting-Aufrufe für die Abläufe. GitHub wurde für Quellen, Repository-Metadaten und CI verwendet.
- **Lokale DB:** echte SQLite-Tabellen/Transaktionen mit synthetischen Daten hinter D1-Testadaptern;
  kein Zugriff auf die produktive D1. Lokales SQLite ist kein Nachweis der Hosting-Atomarität.

### Vertrauliche Sicherheitsbefunde

GitHub meldet dieses Repository als **öffentlich**. `SECURITY.md` verlangt:
„Bitte Sicherheitsprobleme nicht öffentlich als Issue veröffentlichen.“ Deshalb
werden ungefixte Reproduktionsdetails und ausführbare Diagnosen nicht publiziert.
Die vertrauliche Ergänzung liegt im ignorierten lokalen Ordner:
`outputs/ABLAUF-PRUEFUNG-2026-12-VERTRAULICH.md`, Diagnosen unter
`outputs/audit-2026-12-06/`. Sie enthält genaue Stellen, synthetische Reproduktionen,
beobachtete Ergebnisse und Vorschläge zu F01–F05. Kein Secret und keine Kundendatei darin.
Diese Dateien sind bewusst nicht über einen öffentlichen GitHub-Link verfügbar.

F01–F05 sind **offene Befunde**, keine bestandenen Regressionstests. Die beiden
Diagnoseprogramme enden mit Exitcode 1. Die grüne bestehende Testsuite widerlegt
diese zusätzlich gefundenen Lücken nicht. Vor Freigabe intern bearbeiten und dann
dauerhafte positive Regressionstests ergänzen. Keine Sicherheitsabnahme behauptet.

## B-1 · AB3D-Shopkauf

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Katalog, Auswahl, Warenkorb, Prüfen, Zurücknavigation | `app/shop-experience.tsx:1`, `app/shop-cart-storage.ts:1` | ja: `tests/c08-checkout.test.mjs` / `cart step shows steps, line totals, remove and the server's quantity limit`; `actual storefront maps the route's error code and only redirects to an https checkout`; `tests/shop-cart-storage.test.mjs` | ok für getestete Komponenten/Zustände; Layout nicht abgenommen | Offline-Test |
| POST, Ursprung, maximal 20 KB, Zustimmung, Katalogvariante/Preis | `app/api/shopify/checkout/route.ts:44` | ja: `tests/shopify-checkout-input.test.mjs` / `ordinary checkout retains origin and explicit terms checks`, `ordinary checkout still binds SKU, variant, quantities and versioned consent to the server catalogue` | ok für vorhandene Fälle; zusätzliche F02–F04 offen | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Shopify-Cart → `checkout_sessions.checkout_created`, Weiterleitung | `app/api/shopify/checkout/route.ts:98` | ja: obige Tests; ergänzende lokale Diagnose F02–F04 | Befund: weitere Bestätigung-/Wiederholungs-/Grenzfälle vor Freigabe absichern | Code gelesen; Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Signiertes `orders/paid` → `shopify_orders`, Sitzung → bezahlt | `app/api/cappatex/webhooks/shopify/route.ts:21`, `db/commerce.ts:58` | ja: `tests/cappatex-routes.test.mjs` / `invalid signatures and unpaid events never record or fulfill an order`; lokale Diagnose F01 zusätzlich | HMAC/erneute identische Order-ID geprüft; Zuordnung nicht vollständig bestanden, F01 | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Kontohistorie, fremde Konten | `app/api/orders/route.ts:4` | Kundenfilter im Code; direkter vollständiger AB3D-Shopkauf→Kontoliste-Komponententest fehlt | nicht vollständig prüfbar; nach F01 ergänzen | Code gelesen |
| Versand-Richtwert, Fehlermeldungen C-08 | `app/api/shopify/checkout/route.ts:134`, `app/checkout-feedback.ts:18` | ja: C-08-Codezuordnung; keine echte Shopify-Versandabnahme | Befund F10; Richtwert keine Tarifbestätigung | Code gelesen; Offline-Test |

Server ignoriert Browserpreise und setzt den Katalogpreis ein. `MAX_CART_QUANTITY=20`
bleibt erhalten; zusätzliche Grenzfälle F02 sind nicht durch die vorhandenen Einzelzeilentests bewiesen.
Schliessen/Zurück entfernt keine bezahlte Bestellung; lokale Warenkorbwiederherstellung
ist vorhanden. Ein POST ist noch keine Zahlung. Abgebrochene Carts werden nicht bezahlt markiert.

**B-09/X-04-Vorschlag:** verbindliche Versandquelle bleibt Shopify. Die bisherige Regel
CHF 9 / frei ab CHF 80 ist nur ein Richtwert, an zwei Stellen hinterlegt. Eine gemeinsame
serverseitige Schätzung mit Währung und Kennzeichnung `estimate` an den Client liefern;
den echten Tarif separat anhand von Shopify-Checkout und CH/LI-Nachweisen freigeben.
In diesem Auftrag weder Gebühren noch Kundendarstellung geändert.

## B-2 · CAPPATEX bis Printify-Entwurf

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Studio → kontogebundener CPP-Stand, beide Druckdateien atomar bereit | `app/api/cappatex/preparations/route.ts:64` | ja: `tests/cappatex-routes.test.mjs` / `same request and concurrent requests reuse one preparation and exactly two stored files`, `failure storing the second side never exposes the first side as a complete result` | ok; unfertige Zustände bleiben gesperrt | Offline-Test; lokale DB |
| Wiederaufnahme, Neuladen, Druckdateivorschau, Kontowechsel | `app/api/cappatex/preparations/[id]/route.ts:10`, `app/cappatex-prepared-checkout.ts:79` | ja: `tests/cappatex-preparation-component.test.mjs` / `actual review ignores a late receipt from the previous ID and never accepts a malformed current GET`; Routenfall `owned uploads survive prepare, history, detail, authenticated resume and idempotent copy without changing the original` | ok für simulierte Antworten; keine Browserprüfung | Offline-Test; lokale DB |
| Checkout-Schalter, Profil, Preis je Seitenkombination, Versand, Konto | `app/api/cappatex/checkout/route.ts:42`, `app/cappatex-prepared-checkout.ts:52` | ja: `tests/cappatex-routes.test.mjs` / `prepared checkout stays disabled without explicit sale, side-price and renderer approval`; `prepared checkout rejects … before cart creation or Printify writes` | ok; Freigaben nicht gesetzt | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Preis/Bestand/Seite/Datei erneut vergleichen; Snapshot `prepared` → `checkout_created` | `app/cappatex-prepared-checkout.ts:27`, `app/cappatex-prepared-checkout.ts:83`, `app/api/cappatex/checkout/route.ts:105` | ja: derselbe parametrisierte Ablehnungstest, `Shopify repricing or warnings leave snapshots prepared and prevent the checkout redirect` | ok; technische Checkout-Wiederholung siehe F03/F10 | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Paid-Webhook, Hash/Seiten/Adresse/Versand, `pending` → `preparing` → `creating` → `draft_ready` | `app/api/cappatex/webhooks/shopify/route.ts:50`, `db/cappatex-fulfillment.ts:1` | ja: `tests/cappatex-routes.test.mjs` / `front/back/both preparation reaches exactly one order with exact full-canvas files and centred placement` (drei Fälle), `paid prepared order holds … without creating an order` | ok mit Fixtures; keine echte Printify-Order angelegt | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Unklare Upload-/Produkt-/Order-Annahme, HTTP 202, doppelte Events | `app/api/cappatex/webhooks/shopify/route.ts:176`, `app/api/cappatex/webhooks/shopify/route.ts:223` | ja: `HTTP202 upload/product/order acceptance never confirms a two-sided Printify draft or repeats provider writes`; `ambiguous prepared order creation is locked and never retries either side upload or order` | ok; 202-Lücke bleibt geschlossen | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Rechtslinks und C-08-Aktion | `app/api/cappatex/checkout/route.ts:117`, `app/legal-links.ts:6`, `app/checkout-feedback.ts:49` | ja: `tests/legal-links.test.mjs`; `tests/c08-checkout.test.mjs` / `every CAPPATEX checkout code maps to one honest next step` | Ziele stimmen; einzelne Handlungszuordnungen F10 | Offline-Test; Code gelesen |

`multiside_checkout_pending` betrifft den **alten ungespeicherten** Weg, nicht den
bereits implementierten Schema-2-Kauf gespeicherter Vorder-/Rückseiten.
`prepared_checkout_required` führt fachlich zur gespeicherten Vorbereitung.
`account_changed` bleibt gesperrt; kein Eigentümerwechsel durch Browserfelder.
Die Prüfseite nutzt `/cappatex/recht/…`, die Cart-Attribute `brandUrl("cappatex", …)`:
heute dasselbe Ziel; auf eigener Domain führt der Präfix-Redirect zum gleichen CAPPATEX-Inhalt.

Die API erstellt bei späterer Freigabe unveröffentlichte personalisierte Produkte und
einen Printify-Auftragsentwurf. Kein `send_to_production`-Aufruf. `AUTO_PRODUCTION=true`
sperrt diesen Weg. **Manuelle Freigabe und ausgeschlossener nativer Doppelimport müssen
zusätzlich im richtigen Printify-Shop extern nachgewiesen werden**; Codewerte reichen nicht.
Abbruch/Zurück erzeugt keine Produktion; ein unklarer `creating`-Zustand wird nicht automatisch entsperrt.

## B-3 · Tokenkauf

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Token-Shop → POST, Schalter, Konto, Zustimmung | `app/konto/token-shop.tsx:1`, `app/api/token-purchases/checkout/route.ts:12` | ja: `tests/token-purchases.test.mjs` / `closed gates never mutate any table or contact Shopify, including for forged browser prices` | ok, keine Aktivierung | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Request-ID, Preis-/Token-Snapshot, unklarer Checkout | `db/token-purchases.ts:32` | ja: `same UUID and input returns the same cart without another Shopify request; changed input is rejected`; `unknown cart results are held for manual review and never retried even with a fresh UUID` | ok; keine Gutschrift durch Erstellen/Zurücknavigation | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| HMAC, echte bezahlte digitale Position, atomare Gutschrift | `app/api/token-purchases/webhooks/shopify/route.ts:10`, `db/token-purchases.ts:58`, `app/token-purchase-receipt.ts:62` | ja: `only an exact, paid, real and unmodified digital order can credit the frozen token amount`; `paid receipts are atomic and exactly once across repeated events, delivery IDs and concurrent requests` | ok; Storno-/Refund-Marker im Paid-Beleg abgelehnt | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Trennung physisch/digital und Rechtsmarke AB3D | `app/api/cappatex/webhooks/shopify/route.ts:39`, `app/legal-links.ts:5` | ja: `signed physical orders are acknowledged without token effects; malformed or mixed token markers remain review cases`; `physical fulfillment acknowledges pure signed digital token orders without recording shipping or invoking Printify`; `tests/legal-links.test.mjs` | ok | Offline-Test; lokale DB |
| Spätere echte Rückerstattung/Stornierung, Abo-Abrechnung | `app/api/token-purchases/webhooks/shopify/route.ts:10` | automatische Rückabwicklung: fehlt bewusst | nicht freigegeben; keine neue Guthabenregel erfunden | Code gelesen |

`creating_checkout`/`checkout_uncertain` sind keine erfolgreichen Käufe.
Kontoanzeigen testen Fehler/Neuladen getrennt (`tests/token-response-component.test.mjs`).
Der reine `orders/paid`-Handler ist kein Refund-Handler; eine später erstattete Zahlung
wird nicht automatisch vom Guthaben abgezogen. Geschäftsregel und Abnahme bleiben offen.

## B-4 · AB3D-Fertigung (X-06)

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Kunde: geprüfter eigener Task → unverbindliche Anfrage | `app/api/production-orders/route.ts:72` | ja: `tests/production-orders.test.mjs` / `keyed inquiry retries return the original ID and frozen estimate without another write, even after the pricing formula changes` | ok; Zustand `inquiry`, Preis serverseitiger Richtwert | Offline-Test; lokale DB |
| Betreiber: Prüfnotiz/Version, Dateien | `db/production-operations.ts:86`, `app/api/ab3d/operations/[id]/route.ts:21` | ja: `tests/ab3d-operations.test.mjs` / `operations require a configured owner; generation allowlists and customer ownership never grant access`; `stale initial and subsequent review versions cannot overwrite a newer note or append audit entries` | ok; Kunden erhalten keine Betreiberrechte | Offline-Test; lokale DB; Anbieter (Dateien nur nachgebildet) |
| Betreiber: Angebotsentwurf, Kosten, Fertigungsblatt | `db/production-offers.ts:32`, `app/production-offer.ts:1` | ja: `tests/production-offers.test.mjs` / `unknown cost amounts, quantity and sale value remain unknown instead of silently becoming zero`; `saved draft freezes normalized inputs, recomputes money on the server and changes no request, payment, credit or production state` | ok; Integer-Cents, einmalig/stückbezogen, keine Zahlungswirkung | Offline-Test; lokale DB |
| Annahme → Zahlung → Freigabe → QS → Versand einer neuen Anfrage | `app/api/production-orders/route.ts:169` | fehlt für vollständigen Neuprozess; ja: `inquiries remain isolated from payment and production even for the operator` | Befund F06: absichtlich noch gesperrter, fehlender Anschluss | Code gelesen; Offline-Test; lokale DB |
| Historischer Statuspfad und Zurück/Entwurf | `app/api/production-orders/route.ts:149` | ja: `historical orders and prices remain unchanged and keep their sequential status flow`; `tests/ab3d-review-drafts.test.mjs`, `tests/offer-component.test.mjs` | ok für Altbestände; kein Beleg für neuen Gesamtprozess | Offline-Test; lokale DB |

Nur der Betreiber darf historische `awaiting_payment → paid → production → shipped`
markieren. Für neue `inquiry` ist hier nur `cancelled` zulässig. Kein Kunde darf
bezahlte oder produktionsreife Zustände setzen. Angebotsentwürfe bleiben getrennt.

## B-5 · Anmeldung und Konto

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Bestehende Plattformidentität und zentraler Sitzungsadapter | `app/chatgpt-auth.ts:20` | ja: `tests/customer-auth.test.mjs` / `disabled customer login performs no provider/database writes and preserves the existing platform identity` | ok unter vertrauenswürdiger Hosting-Header-Grenze; extern nachzuweisen | Offline-Test; Code gelesen |
| D.4 Start/Verify, 10 Minuten, 5 Versuche, Cooldown/Tag | `app/email-code-auth.ts:16`, `db/customer-email-codes.ts:5` | ja: `D.4 invalid, expired, stolen and over-attempted codes cannot create a session`; `D.4 cooldown and daily cap prevent unbounded sends and do not invalidate a valid previous code on failed delivery` | ok; standardmässig aus | Offline-Test; lokale DB; Anbieter (Mail nur nachgebildet) |
| Rotation, Konto/Guthaben/Dateien, beide Marken | `app/email-code-auth.ts:58`, `app/customer-auth.ts:40` | ja: `D.4 ab3d/cappatex: real start/verify/session/account/logout routes with simulated mail preserve paid tokens and files`; `D.4 simultaneous verification consumes the correct code once and rotates any previous session` | ok; neue Konten 0, keine automatische Zusammenführung | Offline-Test; lokale DB |
| POST Logout, Cookie löschen, Origin | `app/api/auth/logout/route.ts:3`, `app/customer-auth-runtime.ts:104` | ja: dieselben beiden Markenfälle; `sessions are opaque, host-bound, expiring and do not fall back to a different platform account` | ok: 204 bei freigegebener Konfiguration; 403 bei fremdem Ursprung | Offline-Test; lokale DB |
| UI-Umschaltung und tatsächliche Zustellung/Hosting | `app/sign-in-link.ts:1`, `app/konto/page.tsx:24` | UI: `tests/login-component.test.mjs`; echte Zustellung/Gast-Login: fehlt | nicht prüfbar im Offlineauftrag; vor Aktivierung offen, aktuell kein Logout-UI-Fehler | Code gelesen; Offline-Test |

Cookie `__Host-ab3d-customer`: Secure, HttpOnly, SameSite=Lax, Path=/, keine Domain,
30 Minuten; Kennung in der DB gehasht. Hostwechsel und fremdes Konto bleiben gesperrt.
`EMAIL_CODE_LOGIN_LIVE` unverändert false; Mailfreigabe B-10a, Absender, Domains,
Hosted-Migrationen und Browserabnahme fehlen. Kein realer Code versandt.

## B-6 · KI, Uploads und Kosten

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Meshy POST: Anmeldung, Task-Eigentum, Eingaben, Guthaben, Reservierung vor Auftrag | `app/api/meshy/route.ts:221`, `app/api/meshy/route.ts:274` | ja: `tests/meshy-routes.test.mjs` / `unfunded generation cannot consume global AI capacity`; `AI admission limit/missing migration/unknown write blocks Meshy before debit or provider dispatch` | ok für getestete Grenzen; Origin-Härtung F04 | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Meshy Ablehnung, unklarer Start, GET/Poll/Download/Refund | `app/api/meshy/route.ts:245`, `app/api/meshy/route.ts:645`, `db/account.ts:81` | ja: `upstream rejection refunds the unstarted charge and is never retried`; `create/analyze: … remains unconfirmed without a retry, invented task or refund`; `tests/account-wallet.test.mjs` | ok; unbekannter Auftrag erzeugt keine automatische Wiederholung | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| CAPPATEX Bild-POST: Zustimmung, Schalter, Zielgruppe, 1 Token, PNG/R2 | `app/api/cappatex/route.ts:91`, `app/api/cappatex/route.ts:159` | ja: `tests/cappatex-routes.test.mjs`, `tests/cappatex-request-limits.test.mjs`, `tests/ai-request-boundaries.test.mjs` | ok für abgedeckte Kosten-/Speicher-/Dateifälle | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Bildfehler/Abbruch: vorhandene Rückbuchung und unklarer Status | `app/api/cappatex/route.ts:265`, `app/cappatex-design-state.ts:1` | ja: `tests/cappatex-design-state.test.mjs`, `tests/cappatex-routes.test.mjs` | ok für vorhandene Regeln; hier keine neue Refundregel oder CHF-Budgetgarantie | Offline-Test; lokale DB |
| Eigener R2-Bildupload und Druckvorbereitung | `app/api/cappatex/upload/route.ts:13`, `app/api/cappatex/preparations/route.ts:64` | ja: `tests/cappatex-upload.test.mjs`, `tests/cappatex-request-limits.test.mjs`, `tests/cappatex-print-proof.test.mjs` | ok; keine KI-/Tokenkosten; PNG-Bytes, Rechte, Grösse/Pixel, Konto, 10 Uploadversuche/24 h | Offline-Test; lokale DB; Anbieter (R2 nur nachgebildet) |
| Assistent und Designplaner | `app/api/assistant/route.ts:61`, `app/api/design-agent/route.ts:30` | ja: `tests/openai-assistant-access.test.mjs` / `assistant/planner makes no API request without explicit provider cost approval`; `assistant and planner consume the same account and provider allowance` | ok: ohne Freigabe kostenlose Regeln; Live-Hilfe benötigt Guthaben, zieht aber bewusst keinen Token ab | Offline-Test; lokale DB; Anbieter (nur nachgebildet) |
| Gemeinsame Kostenbegrenzung / Notstopp | `db/ai-usage.ts:25` | ja: `tests/ai-usage.test.mjs` / `each zero-valued limit blocks instead of disabling the guard`; `four concurrent SQLite writers and rotating email addresses cannot overspend the shared 100-attempt limit` | ok; zählt Anfragen, nicht CHF | Offline-Test; lokale DB |

Alle vier KI-Dienste reservieren gemeinsam: standardmässig 12/10 Minuten,
30/Konto/UTC-Tag, 100/Anbieter/UTC-Tag. Null sperrt. Auch Betreiber umgehen diese
Grenzen nicht. Upload/Dateiarchivierung benötigen keinen KI-Auftrag; Speicherbetrieb
kann dennoch Hostingkosten verursachen und ist nicht als kostenloser Dienst zugesagt.

**Offline-Nachweis:** `test:run` lädt `tests/helpers/offline-network-guard.mjs`
vor den Tests/Worker-Threads. Unersetztes Fetch, HTTP(S), TCP, TLS und UDP werden
vor einer Verbindung abgelehnt. Eigene Fixtures bleiben nutzbar. Die drei neuen Tests
belegen Sperre und Rücksetzen. Bestehende Anbieter-Fixtures erwarten feste URLs und
liefern synthetische Antworten; R2 wird im Speicher nachgebildet. Der SQLite-Backup-
Unterprozess arbeitet nur mit lokalen Dateien. Kein Browser-Testserver wurde gestartet.
Die Sperre ist kein Betriebssystem-Sandboxversprechen für beliebige künftige Kindprozesse.

## B-7 · Galerien

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Explizite Wahl vor Erstellen, Altbestand privat | `app/gallery-policy.ts:9`, `app/gallery-storage.ts:13`, `app/gallery-storage.ts:56` | ja: `tests/gallery.test.mjs` / `all new paid entry points reject missing, ambiguous and invalid gallery choice before charging`; `historical artwork is imported privately and without inferred consent` | ok; keine voreingestellte öffentliche Zustimmung | Offline-Test; lokale DB |
| Archiv fertig → pending → Betreiberfreigabe | `app/api/creations/[id]/route.ts:20` | ja: `public request stays private until archive completion and operator approval`; `only the creator can request publication and only an operator can approve it` | ok | Offline-Test; lokale DB; Anbieter (Archiv nur nachgebildet) |
| Zurückziehen, Konkurrenz, private Dateien | `app/api/creations/[id]/route.ts:28`, `app/gallery-storage.ts:121` | ja: `withdrawing a published entry immediately closes listing and file access`; `withdrawal wins even when moderation just increased the revision`; `CAPPATEX publishes only the small preview and never its original print file` | ok | Offline-Test; lokale DB |
| Löschen von Werk und zugehörigen Dateien | `app/api/creations/[id]/route.ts:20` | fehlt | Befund F07: Rücknahme vorhanden, Löschprozess nicht implementiert | Code gelesen |

„Standard privat“ bedeutet hier keine Veröffentlichung ohne ausdrückliche Auswahl:
neue Formulare verlangen die Wahl; historische Werke werden privat importiert.
Rücknahme ist keine Dateilöschung. Neuladen/Polling erzeugt keinen neuen bezahlten Task
(`archive retry and repeated polls create no new paid tasks and preserve an archived file`).

## B-8 · Marken, Domains und Recht

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Markenkonfiguration, spätere Domains, `/recht` nicht shared | `app/brand.ts:26`, `app/brand-routing.ts:22`, `proxy.ts:8` | ja: `tests/brand-routing.test.mjs` / `cappatex domain: short paths are rewritten, prefixed paths redirect to one canonical URL`; `tests/c06-brand-pages.test.mjs` | ok; echte Hosts noch leer | Offline-Test; Code gelesen |
| Produkt-, Mail- und gemeinsame Konto-Rechtslinks | `app/legal-links.ts:5`, `app/email-code-delivery.ts:1` | ja: `tests/legal-links.test.mjs` / `checkout and mail legal links keep each brand on shared and separate domains; shared credit keeps AB3D terms` | ok für Routing, keine juristische Abnahme | Offline-Test; Anbieter (Mail nur nachgebildet) |
| Sitemap/Robots je zukünftiger Domain | `app/sitemap.ts:6`, `app/robots.ts:4` | ja: Routing-Quelltest; eigener Hostfilter-Verhaltenstest fehlt | Befund F09: gemeinsame Sitemap, Robots verweist auf AB3D | Code gelesen; Offline-Test (vorhandener Quelltest) |
| Private Vorschau: noindex und vorgeschaltetes Gast-401 | `app/betrieb/page.tsx:9`, `app/recht/layout.tsx:6`, `worker/index.ts:51` | vollständiger aktueller Hosted-Test fehlt | nicht prüfbar; kein globaler privater noindex-Modus im App-Code | Code gelesen; Browser: nicht geprüft |

Einzelne interne Seiten sind noindex, Rechtsseiten ausdrücklich indexierbar.
Die bisher dokumentierte Sites-Gastsperre wurde **nicht** neu getestet und ist
kein Ersatz für eine spätere Abnahme auf den endgültigen Domains. Keine Zielgruppe erweitert.

## B-9 · Sicherung, Restore und Migrationen 0014–0018

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Backup-Inventar, Tabellen/Schema/Objektbytes, Restorevergleich | `scripts/verify-backup.mjs:1` | ja: `tests/backup-verification.test.mjs` / `actual local SQLite restore retains every table, long JSON, wallet, foreign key and exact object bytes` plus drei Negativtests | ok lokal; `hostedRestoreVerified=false`, `sourceCompletenessVerified=false` | Offline-Test; lokale DB |
| 0014 Entwürfe, 0015 Wiederholungs-ID, 0016 Admissions/Guthaben | `drizzle/0014_third_expediter.sql:1`, `drizzle/0015_brief_onslaught.sql:1`, `drizzle/0016_powerful_tenebrous.sql:1` | ja: `tests/production-offers.test.mjs`, `tests/production-orders.test.mjs`, `tests/account-enrollment.test.mjs` / `the zero-bonus migration preserves every legacy account and child row with foreign keys enabled` | ok auf lokalen Neu-/Altbeständen; F08 zur Variante 0016 | Offline-Test; lokale DB |
| 0017 Login/Sitzungen, 0018 Mailcodes | `drizzle/0017_brief_thing.sql:1`, `drizzle/0018_supreme_supreme_intelligence.sql:1` | ja: `tests/customer-auth.test.mjs` / `the generated schema-only auth migration preserves legacy rows and rolls back fully on interruption`; D.4 mit vollständig migrierter Fixture | ok lokal, nicht produktiv | Offline-Test; lokale DB |
| Reihenfolge und erneute Ausführung | `drizzle/meta/_journal.json:1` | ja: neu `tests/migration-replay.test.mjs` / fünf Fälle `0014…0018: a transactional replay is rejected without changing legacy balances or schema` | ok: erneutes SQL wird abgelehnt und lokal zurückgerollt; **nicht selbst idempotent** | Offline-Test; lokale DB |
| Vollständige echte D1/R2-Sicherung, unterstützter Restore/Journalausführung | `docs/NEXT-MANUAL-STEPS.md:1` | fehlt | nicht prüfbar; Produktionsmigration/Bereitstellung bleibt blockiert | Code gelesen (Dokumentationsstand) |

`0016` enthält weiterhin ADD/UPDATE/DROP/RENAME der Guthabenspalte. Die im Auftrag
genannte Variante „ohne Spaltentausch“ ist **nicht implementiert**. Nicht umgeschrieben,
weil Live-Migrationshistorie, Wahl der Variante und Hosting-Atomarität fehlen.
Der wiederholte Lauf scheitert kontrolliert in einer expliziten lokalen Transaktion;
für Produktion braucht es den unterstützten Migrationsjournal-/Transaktionsmechanismus.
Keine Behauptung, dieselben SQL-Dateien seien beliebig oft produktiv ausführbar.

## B-10 · Printify-Fristen

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Datierte private Vorschau-Nachweise und genaue Varianten | `app/cappatex-design-profiles.ts:696` | ja: `tests/cappatex-preview-revalidation.test.mjs` / `the dated recheck renews exactly 34 front and six rear private variants, with no sales grant` | ok für gespeicherte Belege; keine erneute Anbieterbestätigung | Offline-Test; Code gelesen |
| Ablaufgrenzen und abgelaufene Profile | `app/cappatex-design-profiles.ts:724` | ja: `renewal preserves each original verification duration and enforces both time boundaries`; Routenfälle `private catalog reports the product-evidence expiry … its boundary without opening checkout` | ok: abgelaufen ist keine Freigabe | Offline-Test; Anbieter (nur nachgebildet) |

Frühester Ablauf **Poster: 21.12.2026 23:26:10.675 UTC**
(22.12.2026 00:26:10.675 Europe/Zurich). Langarmshirt: 21.12. 23:29:44.482 UTC;
Tanktop: 21.12. 23:56:51.146 UTC; T-Shirt: 22.12. 19:43:51.146 UTC.
Hoodie/Pullover werden durch diese Verlängerung nicht freigegeben.
Das sind private Vorschau-Nachweise, **keine** Verkaufs-/Versand-/Etikettenfreigabe.
Keine Frist verlängert. Neue datierte Anbieterbelege und Betreiberfreigabe bleiben nötig.

## B-11 · Sicherheitsquerschnitt

| Schritt | Code-Stelle (Datei:Zeile) | Offline-Test (vorhanden ja/nein) | Ergebnis | Prüfart |
|---|---|---|---|---|
| Schreibende Routen / CSRF | `app/api/auth/start/route.ts:7`, `app/api/account/route.ts:43`, `app/api/cappatex/checkout/route.ts:42`, `app/api/production-orders/route.ts:72` | ja: Auth-, Konto-, Produktions-, CAPPATEX-, Token-Routentests; zusätzliche interne Diagnose F04 | vorhandene Prüfungen bestätigt; kein pauschales „alle sicher“, F04 bleibt offen | Code gelesen; Offline-Test |
| Webhooks statt Cookie-CSRF: Rohbytes-HMAC, Shop/Topic | `app/api/cappatex/webhooks/shopify/route.ts:21`, `app/api/token-purchases/webhooks/shopify/route.ts:10` | ja: `tests/cappatex-routes.test.mjs`, `tests/token-purchases.test.mjs` | Signaturfälle ok; Zuordnung F01 gesondert | Offline-Test; lokale DB |
| Rechte, fremde Dateien, Uploadgrössen/Typen | `app/api/ab3d/operations/[id]/file/route.ts:1`, `app/api/cappatex/upload/route.ts:13`, `app/gallery-storage.ts:121` | ja: `tests/ab3d-operations.test.mjs`, `tests/cappatex-upload.test.mjs`, `tests/gallery.test.mjs` | geprüfte Besitzer-/Betreibergrenzen ok; gesonderter Worker-Befund F05 | Offline-Test; Anbieter (nur nachgebildet) |
| Worker-Header und Bildpfad | `worker/index.ts:26`, `worker/index.ts:51` | Header im Code; Bildpfad zusätzlich intern ausgeführt | Befund F05/F11; kein vollständiger Hosted-Headernachweis | Code gelesen; Offline-Test (interne Diagnose) |
| Fehlerantworten, unbekannte Ergebnisse, konkurrierende Writes | `app/api/ab3d/operations/[id]/offer/route.ts:22`, `app/customer-auth-runtime.ts:15`, `db/cappatex-fulfillment.ts:6` | ja: `tests/production-offers.test.mjs` / `audit failures atomically roll back both initial and subsequent draft saves, without leaking internal errors`; Auth-/Fulfillment-Negativtests | ok in geprüften Pfaden; kein systemweiter Nachweis aller Frameworkfehler | Offline-Test; lokale DB |
| Secrets / ignorierte lokale Daten | `.gitignore:1`, `SECURITY.md:3` | Git-Dateiliste, Ignore-Prüfung, Musterprüfung ohne Werte, lokaler bekannter-Secret-Abgleich | keine Treffer tatsächlicher lokaler Schlüssel im geprüften Quellenstand; `.env.local`/`outputs` nicht versioniert | Code gelesen; lokale statische Prüfung |

Schreibende Browserpfade gelesen: account; assistant; design-agent; meshy;
production-orders POST/PATCH; operations PATCH/offer PUT; creations POST;
cappatex POST/upload/checkout/preparations; auth start/verify/logout;
token-purchases/checkout. Auth-Callback verwendet State/PKCE/Browserbindung statt
POST-Origin. Signierte Webhooks haben ihren eigenen Vertrauensnachweis.
GET-Polling darf bestehende Resultate archivieren/Fehler erstatten, startet aber
keinen neuen bezahlten Auftrag. Tests für Wiederholung und Einmaligkeit sind vorhanden.

## Befunde und Zuständigkeit

**F01–F05 (P1/P2):** interne Sicherheits-/Bestätigungsprüfung noch nicht bestanden.
Zuständig Codex; genaue Stellen, Offline-Reproduktionen und Gegenmassnahmen nur
in der oben genannten vertraulichen Ergänzung. Öffentliche Beschreibung absichtlich
auf den Freigabestatus begrenzt. Nicht als erledigt markieren und nicht live schalten.

### F06 · P1 · Neue AB3D-Anfrage endet noch vor verbindlichem Auftrag

- Stelle: `app/api/production-orders/route.ts:169`, `db/production-offers.ts:32`.
- Reproduktion: `tests/production-orders.test.mjs` / `inquiries remain isolated from payment and production even for the operator`;
  Anfrage lässt sich nicht per Altstatuspfad bezahlen/produzieren. Kein Vertrag für
  Kundenannahme, verbindlichen Zahlbeleg und QS-Abschluss vorhanden.
- Vorschlag: unveränderliches Angebot mit Annahmeversion, Zahlungsbeleg und separaten
  Betreiberübergängen entwerfen; QS/Versand belegen. Nicht den bestehenden Anfrage-Schutz entfernen.
- Zuständig: Codex; Betreiber für Fertigungs-/Preis-/Zahlungsregeln, Claude für spätere Oberfläche.

### F07 · P2 · Galerie-Rücknahme ersetzt keinen Löschprozess

- Stelle: `app/api/creations/[id]/route.ts:28`, `app/creation-gallery.tsx:68`.
- Reproduktion: Code erlaubt `withdraw`, `choice`, `approve`, `reject`; kein Löschpfad.
  Rücknahmetest besteht, Test zur Löschung fehlt. Keine Datei dafür gelöscht.
- Vorschlag: Lösch-/Aufbewahrungskonzept mit Bestellreferenzen, R2-Dateien und Backupfristen
  festlegen, dann Eigentümerprüfung und wiederholbare Löschabwicklung ergänzen.
- Zuständig: Betreiber für Aufbewahrung; Codex für Backend; Claude für UI.

### F08 · P1 · X-02 ist weiterhin eine offene Migrationsentscheidung

- Stelle: `drizzle/0016_powerful_tenebrous.sql:13`, `docs/MIGRATION-0016-RISIKOARM.md:1`.
- Reproduktion: SQL enthält Spaltentausch; lokale Legacy-/Rollbacktests prüfen genau
  diese Variante, nicht die vorgeschlagene reduzierte Migration.
- Vorschlag: Live-Historie und Schema lesend nachweisen, Variante abstimmen, konsistentes
  Schema/Snapshot/Journal und Null-Token-Inserts prüfen; erst danach Sicherung/Restore/Freigabe.
- Zuständig: Codex, Betreiber/Hosting. Keine produktive oder historische Migration umgeschrieben.

### F09 · P2 · Domainspezifische Indexierung noch nicht fertig

- Stelle: `app/sitemap.ts:6`, `app/robots.ts:4`, `app/recht/layout.tsx:6`.
- Reproduktion: Sitemap listet beide Marken; Robots ist nicht hostabhängig und verlinkt
  AB3D. Interne noindex-Metadaten sind vorhanden, aber kein globaler privater Vorschau-Modus.
- Vorschlag: nach Domainentscheidung hostabhängige Sitemap/Robots und explizite
  Vorschau-Indexierung testen; tatsächliche Sites-401-/Headerprüfung getrennt durchführen.
- Zuständig: Claude/Hosting; Betreiber für Domains/Zugriff. Keine Zugriffssperre ändern.

### F10 · P2 · Einige C-08-Aktionen brauchen einen genaueren Wiederaufnahmeweg

- Stelle: `app/checkout-feedback.ts:26`, `app/checkout-feedback.ts:59`,
  `app/api/cappatex/checkout/route.ts:88`.
- Reproduktion: C-08-Tests bestätigen die aktuelle Zuordnung. `prepared_checkout_required`
  wird „Kontakt“, obwohl der Server die gespeicherte Vorbereitung verlangt;
  `account_changed` wird „Kontakt“, obwohl zuerst das passende Konto/der eigene Stand nötig ist.
  `checkout_failed`/Netzwerk → „retry“ ist bei unklarem bereits angelegtem Cart kein
  Nachweis einer sicheren Wiederholung. Es wird dadurch nicht automatisch bezahlt.
- Vorschlag: vorhandenen CPP-Stand bzw. passende Anmeldung anbieten; gemeinsam mit Codex
  einen bestätigten Checkout-Wiederaufnahmevertrag verwenden. Allgemeine Sperren weiter „Kontakt“;
  `cart_changed`, Preis-/Dateiänderungen weiter „Stand erneut prüfen“.
- Zuständig: Claude für die Aktion/Anzeige, Codex für den Wiederholungsvertrag.
  UI-Dateien nicht verändert.

### F11 · P2 · Header-Abnahme ist unvollständig

- Stelle: `worker/index.ts:51`.
- Reproduktion: nosniff, Referrer-Policy und Permissions-Policy im Worker vorhanden;
  keine globale CSP/frame-ancestors-Konfiguration dort. Hosting kann Header ergänzen,
  wurde in diesem Offlineauftrag nicht getestet. Keine konkrete XSS-Lücke daraus abgeleitet.
- Vorschlag: Rendering-/Modellviewer-kompatible Header policy vorbereiten und echte
  Hosted-Responses getrennt abnehmen; nicht ungeprüft Drittanbieter-/3D-Funktionen blockieren.
- Zuständig: Codex/Claude für Verträglichkeit, Hosting für tatsächliche Antworten.

## Vor Verkaufsfreigabe noch erforderlich

### Code

- F01–F05 intern beheben und echte Sicherheitsregressionen ergänzen; grüne CI allein genügt nicht.
- X-06-Auftragskette mit getrennten Zahlungs-/Produktionsbelegen; F07-Löschprozess und
  F10-Wiederaufnahmevertrag; F09/F11 nach bestätigter Hosting-/Domainkonfiguration.
- X-02 konsistent abschliessen, ohne angewendete Migrationen umzuschreiben.
- Login-UI/Logout erst nach Backend-, Mail-, Hosting- und Betreiberabnahme umschalten.
- Vollständige Browserprüfung des endgültigen Integrationsstands einschliesslich schmaler
  Ansichten, Rücknavigation und Sitzungswechsel; bisher nur Komponenten/Offline-Datenpfade geprüft.

### Betreiber

- Vollständige D1- und R2-Sicherung mit Kennung/Zeitpunkt und unterstütztem getesteten Restoreweg.
- Entscheidung/Freigabe zur Migration, später separate Bereitstellungsfreigabe; jetzt keine Ausführung.
- Reale Betreiber-/Rechtsangaben, bestätigte Preise, Versand-/Retouren- und Aufbewahrungsregeln.
- Mail-Anbieter, eigene verifizierbare Absender je Marke, Domains und Datenschutz freigeben.
- Später gesonderte Freigaben für kostenpflichtige End-to-End-Tests; keine davon hier erteilt.

### Anbieter / externe Nachweise

- Shopify: aktuelle Kollektionen/Varianten, Cartpreise, Checkout und Versand CH/LI,
  Zustellung signierter Webhooks durch die tatsächliche Hosting-Zugriffssperre.
- Printify: aktuelle Varianten/Druckseiten/Fotogeometrie/Etiketten/Versand und frühester
  Belegablauf 21.12.; nativen Doppelimport ausschliessen, manuelle Produktion tatsächlich bestätigen.
- Tokenpakete: reale digitale Shopify-IDs/Preise/Steuern und Belege; keine Beispielbindungen einsetzen.
- Hosting: vollständiger Export, unterstützter Restore, Migrationsjournal/Atomarität,
  Gästezugang/Login und Schutz der Plattformidentitätsheader.
- Mail: tatsächliche Zustellung und Absenderprüfung. Kein Versand in dieser Prüfung.

Keine dieser offenen Voraussetzungen wurde durch Eintragen eines Konfigurationswerts
oder durch die simulierten Anbieterantworten als live erfüllt erklärt.

## Nachtrag 07.12.2026 · Backend-Absicherung

Dieser Nachtrag ersetzt keine historische Abnahme. Ausgangspunkt `e78c45d`,
weiterhin Integrationsbranch / PR #11 (Entwurf), kein Merge nach main.
F01/F02/F04/F05 sind implementiert und offline geprüft, F03 teilweise.
Öffentliche Angaben zu diesen Befunden bleiben auf Status, Commits und Prüfnachweise
beschränkt; vertrauliche Diagnoseunterlagen bleiben im ignorierten `outputs/`.

| Befund | Status | Commit | Dauerhafter Test | Prüfart |
| --- | --- | --- | --- | --- |
| F01 | offline erledigt | `c8adc25` | `tests/shopify-order-session.test.mjs` | tatsächlicher Import und signierter Webhook, lokale SQLite-Transaktionen; Anbieter simuliert |
| F02 | offline erledigt | `1e7875b` | `tests/shopify-checkout-input.test.mjs` | tatsächliche Route, SQLite und simulierter Storefront |
| F03 | teilweise; keine vollständige Freigabe | `1e7875b` | `tests/shopify-checkout-input.test.mjs` | Bestätigungsfälle offline; vollständiger Cart-/Wiederaufnahmevertrag offen |
| F04 | offline erledigt | `1e7875b` | `tests/ai-request-boundaries.test.mjs`, `tests/shopify-checkout-input.test.mjs` | tatsächliche Routen mit lokalen Fixtures |
| F05 | offline erledigt | `10bc071` | `tests/worker-images.test.mjs` | tatsächlicher Worker und installierter Vinext-Optimizer; ASSETS/IMAGES simuliert |

### Abschliessende Prüfung

- Node **24.22.3**, gepinntes pnpm **11.9.0**, vorhandenes Lockfile; keine neuen Abhängigkeiten.
- `pnpm dlx pnpm@11.9.0 check`: TypeScript, ESLint und Produktionsbuild erfolgreich;
  **1127/1127 Tests, 0 fehlgeschlagen, 0 übersprungen**. Gegenüber 1061 sind 66 Tests hinzugekommen.
- Ein erster kompletter Lauf hatte 1123/1124 erfolgreiche Tests: eine vorhandene
  D1-Testnachbildung meldete erfolgreiche Speicherung ohne das reale `success`-Feld.
  Fixture in `tests/cappatex-request-limits.test.mjs` korrigiert; keine Assertion entfernt
  oder abgeschwächt. Nach weiteren Regressionen vollständigen Check erneut ausgeführt.
- Je vollständigem Check ein Build; zwei komplette Check-Läufe in diesem Arbeitsschritt.
  Bestehende Chunk-Grössenwarnung des Builds bleibt, kein Buildfehler.
- Netzwerk-Guard aktiv; keine echte Generierung, Mail, Zahlung, Bestellung oder Produktion.
- Lokale Secretprüfung gegen vorhandene Secretwerte ohne Werteausgabe: 0 Treffer.
  `git diff --check` erfolgreich; Umgebungsdateien und vertrauliche Diagnoseprogramme nicht versioniert.
- Browser **nicht geprüft**: gespeicherte lokale Zugriffssperre unverändert.
  Hosting und externe Anbieter **nicht verifiziert**. ASSETS-Bindung vor Bereitstellung
  tatsächlich prüfen; ohne Bindung bleibt die Bildauslieferung gesperrt.
- Keine UI-, Migration-, Schlüssel-, Guthaben- oder Gate-Änderung. Keine Produktionsmigration
  oder Bereitstellung. Bestehende Versand-Schätzwerte sind weiterhin keine genehmigten Tarife.

### Einordnung des neu eingegangenen Claude-Auftrags

Beim letzten Fetch wurde `eb68e36` sichtbar (gegenüber `c407a5f` nur Auftrag/Übergabe).
`docs/CODEX-AUFTRAG-2026-12-07.md` dort vollständig gelesen. Diese Commits sind noch
nicht im hier geprüften Integrationsstand enthalten. Keine Übernahme einer fremden
Browser- oder CI-Aussage als eigene Abnahme.

| Neuer Auftrag | Stand dieses Nachtrags | Noch erforderlich |
| --- | --- | --- |
| A: Integration | offen | neuen Claude-Kopf zusammenführen, Übergaben beider Seiten erhalten, gesamten Kopf prüfen |
| B-1: F01–F05 | teilweise | obige Fixes; F03 abschliessen, Backend-PR-Zuordnung beim nächsten Integrationsschritt abstimmen |
| B-2: Wiederaufnahme | offen | serverseitiger Vertrag und anschliessend Claude-Zuordnung; keine neuen Wiederholungen freigeben |
| B-3: CSP | offen | Report-Only-Konzept und getrennte Browser-/Hostingprüfung |
| B-4: Migration 0016 | offen | lokale Alternativen und Betreiberentscheidung; keine angewendete Migration verändern |
| B-5: Fertigung | offen | Vertrag nach internem Angebotsentwurf, weiterhin keine automatische Freigabe |
| B-6: Galerie-Löschen | offen | Aufbewahrungs-/Löschentscheidung und danach koordinierte Umsetzung |
| B-7: Printify | offen | lesende Erneuerungsprüfung vorbereiten; keine Nachweise oder Fristen verlängert |

Historische Diagnoseprogramme sind keine dauerhaften positiven Regressionstests und
werden nicht durch Abschwächen ihrer Aussagen auf grün gesetzt. Die oben genannten
Tests prüfen das erwartete sichere Verhalten. Exact-Head-CI und abschliessender SHA
werden im Kommentar zu PR #11 nach dem Push dokumentiert.

### Abschluss des neuen Auftrags 07.12.2026

Auftrag aus PR9 `eb68e36` vollständig gelesen. Teil A hat ausdrücklich `c407a5f`
integriert, nicht einen erfundenen neueren Frontendstand. Teil B wurde danach auf
`codex/backend-launch-2026-12` umgesetzt, Kopf `09942d6981f4df63da8770bf29d1bc7e192deddf`,
und per Merge `4603cc5` in PR11 übernommen. Beide Übergabeseiten bleiben erhalten.
Backend-Konflikte stammen teilweise aus den bereits vorher übernommenen Fixes;
der vollständig geprüfte neue Backendstand ersetzt dort den alten Stand.
Die vorherige Tabelle „Neuer Auftrag“ ist damit historisch, aktueller Status folgt:

| Auftrag | Stand | Commit / Nachweis | Prüfart |
| --- | --- | --- | --- |
| A | erledigt | Merge `517657e289c2f3dd44345937558f8043dc84cd06`, [CI](https://github.com/ermisalper/ab3d/actions/runs/47825972659) | lokales pnpm check und exakte GitHub-Kopfprüfung,1148Tests |
| B-1 F01–F05 | offline erledigt; keine Live-Freigabe | `21d1713`, `231be2c`, `f44bc59`, `5172f16`; positive Regressionen in bestehenden Backendtests | tatsächliche Handler/Worker, SQLite, simulierte Anbieter; vertrauliche Details nur lokal |
| B-2 F10 | Server implementiert; UI-Anschluss offen | `5172f16`, D.2 der Übergabe; Checkout-Routen und `app/checkout-pending.ts:2` | Routen-/DB-Tests, kein echter Shopify-Cart |
| B-3 F11 | Report-Only implementiert; Durchsetzung nicht freigegeben | `01b61af`, `worker/index.ts:78`, `tests/worker-images.test.mjs` | echter Worker mit nachgebildetem App-Handler; keine Browser-/Hosted-Prüfung |
| B-4 F08/X-02 | Entscheidungsvorlage fertig; Ausführung blockiert | `bf9be5c`, `scripts/migration-0016-candidate.mjs:4`, `docs/MIGRATION-0016-RISIKOARM.md` | echte SQLite-Altbestände, Null-Token-Inserts, Rollback, Replay und Metadatenkonsistenz |
| B-5 F06 | Konzept/API-Vertrag fertig, keine Implementierung oder Migration beansprucht | `bc0e534`, Übergabe X-06 | bestehende Routen/Angebote gelesen; noch keine Tests für nur vorgeschlagene APIs |
| B-6 F07 | drei Entscheidungsoptionen vorbereitet, nichts gelöscht | `bc0e534`, Übergabe X-06 / B-6 | bestehende Galerie-/Dateigrenzen und Auftragsreferenzen berücksichtigt; kein Löschlauf |
| B-7 | nur lesende Prüfliste fertig, Ausführung wartet auf B-03 | `bc0e534`, `docs/PRINTIFY-REVALIDIERUNG-2026-12.md:1` | Profile und vorhandenen Auditor gelesen; tatsächliche Registerwerte offline abgeglichen, Anbieter nicht gelesen |

#### Wiederaufnahme und verbleibender UI-Vertrag

`app/api/shopify/checkout/route.ts:75` verlangt eine UUIDv4-requestId;
`app/api/cappatex/checkout/route.ts:109` behandelt einen bereits begonnenen
gespeicherten Stand vorsorglich als Pending. Dieselbe ID/Präparation erzeugt
keinen zweiten Shopify-Aufruf. Unklare oder alte Versuche werden nicht automatisch
entsperrt, bezahlt, erstattet oder nochmals erzeugt. Antwort409 trägt weiterhin
`code="checkout_failed"`, zusätzlich `state="checkout_pending", retryable=false`.
Das ist eine dokumentierte Erweiterung des Frontendvertrags, keine UI-Abnahme.

**Claude muss noch anschliessen:**

- `app/shop-experience.tsx:211`: requestId einmal je bewusst begonnenem Versuch
  erzeugen und bei Reload/Timeout/Doppelklick behalten; Kontowechsel und gesperrten
  Speicher berücksichtigen. Keine automatische neue ID zur Fehlerbehebung.
- `app/checkout-feedback.ts:27` und `:51`: Pending muss Kontakt/Abgleich anbieten;
  „erneut versuchen“ ist für diesen Zustand nicht der richtige nächste Schritt.
- `app/cappatex/vorbereitung/[id]/review.tsx:89`: zusätzliche Pending-Felder aus
  der Antwort erhalten und entsprechend anzeigen. API-Erfolg nicht aus einem
  Fehlercode oder aus vorher angezeigter Kaufbereitschaft ableiten.

**Folge:** Ohne diese Frontendänderung wird AB3D vor dem Anbieteraufruf mit400
abgewiesen. CAPPATEX kann einen ersten bestätigten vorbereiteten Checkout erzeugen,
aber die Anzeige nach Wiederholung braucht Claudes Anpassung. Kein fertiger
Verkaufsprozess behauptet. Historischer CAPPATEX-Einseitenvertrag bleibt separat;
vorbereitete Produkte erzwingen bereits den gespeicherten Stand. Keine Freigabe neuer Produkte.

#### Tatsächliche Tests und Grenzen

- Teil A1148Tests = erwartete1082 +66 bereits zuvor ergänzte Regressionen.
- Backend abschliessend **1102/1102**, gemeinsame Integration **1175/1175**,
  jeweils0 übersprungen; TypeScript, ESLint und Produktionsbuild erfolgreich.
  Die Integration enthält73 zusätzliche Frontend-/Integrationsprüfungen gegenüber
  dem reinen Backendbranch. Gegenüber Teil A kamen27 Tests hinzu.
- Node24.22.3 und pnpm11.9.0, vorhandenes Lockfile; kein Paketupdate.
  Jede vollständige Prüfung baut genau einmal. Gezielte Zusatzprüfungen ohne Build.
- 15 neue gezielte Regressionen gegen den unveränderten Ausgangscode `3f78aa5`
  geprüft: **15 erwartete Fehler**; danach ursprüngliche Arbeitsdateien wiederhergestellt
  und die positiven Tests grün. Keine Assertions zur Umgehung abgeschwächt.
- Vorherige Diagnoseprogramme privat archiviert; aktive lokale Programme an den
  neuen Vertrag und die sichere Erwartung angepasst (u.a. bestätigter positiver
  Kontrollfall), beide mit Exit0. Keine Veröffentlichung dieser Programme.
- Gezielte Tests umfassen Front/Back/beide Seiten, Parallelität, Neuladen,
  Zeitablauf, fremdes Konto, historische Snapshots, Anbieter-202, Preise/Mengen,
  unbestätigte Speicherantworten und unveränderte Guthaben.
- 0016-Varianten im Speicher: keine SQL-/Schema-/Snapshot-/Journaldatei im
  produktiven `drizzle/` oder `db/schema.ts` geändert. Keine neue Produktionsmigration.
- B-5/B-6 sind ausdrücklich Entwürfe, keine getesteten zukünftigen Endpunkte.
  CSP-Beobachtung ist keine durchgesetzte Schutzgarantie; Quellen/Viewer/Embedding
  muss Claude im Browser und später auf den tatsächlichen Hosts abnehmen.
- Browser nicht geprüft, bestehende Sperre nicht umgangen. Keine echte Mail, KI,
  Zahlung, Bestellung, Produktion oder Anbieterkonfiguration. Kein Deployment,
  kein Merge nach main, keine Auth-/Schlüssel-/Guthaben-/Gate-Änderung.
- Abschliessende Diff-/Secretprüfung ohne Werteausgabe; vertrauliche Outputs und
  .env-Dateien ignoriert. Finale Exact-Head-CI mit SHA/Link im PR11-Kommentar.

Weiterhin vom Betreiber abhängig: vollständiges D1/R2-Backup mit unterstütztem
Restore, Migrationshistorie/Variante, Mail-/Hosting-/Domain-/Rechts-/Preis-/Versand-
Entscheidungen, Lösch-/Aufbewahrungsregeln und bestätigter Printify-Lesezugang.
Printify-Frist nicht verlängert. Keine dieser Bedingungen durch grüne Tests ersetzt.

## Nachtrag 08.12.2026 – Integration und verbleibende Startvorbereitung

**Aktueller Auftrag:** `CODEX-AUFTRAG-2026-12-08.md` vollständig gelesen, PR9 exakt
`3267229`, kein neuer UI-Auftrag für Codex. Teil A per Merge `56f9a93`, Vertragstest
`e17d5f6`; Teil B auf Backendbranch bis `2755710fd54db166d25c6b053d25f5adbaf2f527`,
über `6f6b728` und `d9a5e26` integriert. Testpräzisierung `3f7d78c` prüft zusätzlich
den gespeicherten Zustimmungsstand und genau eine Reservierung. Die Übergabe enthält
alle PR9-Zeilen sowie die neuen Backend-Ergänzungen, keine Seite wurde verworfen.
PR #11 bleibt Entwurf. Kein Merge nach main, keine Bereitstellung.

| Punkt | Stand und konkrete Umsetzung | Commit / Datei:Zeile | Test vorhanden / Prüfart |
| --- | --- | --- | --- |
| A | erledigt: PR9 nachgezogen; echte Oberfläche und Route gemeinsam geprüft | `56f9a93`, `e17d5f6`, `3f7d78c`; `tests/checkout-ui-route-contract.test.mjs:87` | ja, montiertes unverändertes ShopExperience, echte POST-Route, lokale SQLite; Shopify nur nachgebildet. Erster Aufruf200, gleicher Versuch409, genau ein Cart-Aufruf |
| B-1 | teilweise: Betreiber-GET fertig; schreibende Auflösung ausdrücklich noch Entwurf | `032e33a`, `2755710`; `app/api/checkout-reservations/route.ts:6`, `db/checkout-reservations.ts:45`; Vertrag `460b464` | ja, 6 Tests `tests/checkout-reservations.test.mjs`: beide Marken, Rollen, Maskierung, Pagination, bestehende Zuordnungen, ungültige/fehlende Daten, keine Writes; echte lokale DB, keine Shopify-Abfrage |
| B-2 F03 | offline erledigt; früherer Zwischenstatus berichtigt, keine Live-Freigabe | `f44bc59`, `5172f16`, zusätzlich Vertragstest `e17d5f6`/`3f7d78c` | ja, bestehende `tests/shopify-checkout-input.test.mjs`, `tests/cappatex-routes.test.mjs`, neuer Vertragstest. Tatsächliche Routen/DB und simulierte Anbieter; vertrauliche Details nur in outputs |
| B-3 | Antworten und spätere CSP-Abnahme dokumentiert; UI-Korrekturen durch Claude offen | `460b464`; `docs/CHATGPT-CODEX-HANDOFF.md:81`, `worker/index.ts:78` unverändert | Code gelesen, vorhandener Report-Only-Workertest erneut bestanden; keine neue Browser-/Hosted-Prüfung. Favicon relativ empfohlen, CSP nicht umgeschaltet |
| B-4 | teilweise: einfache Anleitung fertig, vorhandenen Integritätsprüfer erneut getestet; vollständiges Produktionsbackup/Restore weiterhin offen | `460b464`; `docs/NEXT-MANUAL-STEPS.md:55`, `scripts/verify-backup.mjs` | ja, 4 bestehende Tests `tests/backup-verification.test.mjs`, synthetischer Export und echte lokale SQLite-Rückspielung/Objektbytes; kein D1-/R2-Produktionszugriff |
| B-5 | vorbereitet: fester lesender Auditor und gemeinsame, unbestätigte Versandquelle; Live-Ausführung wartet auf B-04 | `e9aa838`; `scripts/audit-shopify-readiness.mjs:17`, `:52`, `app/shop-shipping-estimate.ts:2`, `app/api/shopify/catalog/route.ts:17`, `app/api/shopify/checkout/route.ts:107` | ja, 4 Auditor- und 2 Versandtests; tatsächliche Katalogroute, simulierte Storefront. Kein Checkout, keine Anbieteränderung. Admin-Märkte/Versand bleiben ausdrücklich ungeprüft |
| B-6 | offen/blockiert durch fehlende neue B-03-Bestätigung; Frist unverändert | `460b464`; `docs/NEXT-MANUAL-STEPS.md:20`, `docs/PRINTIFY-REVALIDIERUNG-2026-12.md` | vorhandene Prüfliste/Register gelesen; keine neue Printify-Abfrage und kein neuer Nachweis. Bei fehlendem Zugang am14.12. ausdrücklicher Terminblocker, Ablauf21.12.23:26UTC |
| B-7 | erledigt: verständliche Betreiberliste mit Empfehlungen und Planungsterminen | `460b464`; `docs/NEXT-MANUAL-STEPS.md:20` | Dokumentationsprüfung; 0016/F06/F07/B-01/B-03/B-04/B-09 nicht eigenmächtig entschieden |
| B-8 | erledigt im angeforderten Umfang: reine unverbundene Zustandslogik | `b2fac6c`; `app/production-lifecycle-proposal.ts:30` | ja, 4 Tests `tests/production-lifecycle-proposal.test.mjs`: bestätigte Übergänge, fehlende Belege, Versionskonflikt, Akteure, QS/Nacharbeit; keine Route/DB/Migration |

### Tests und Nachweisgrenzen

- **Teil A:** 1181/1181 statt erwarteter1180 = ein neuer Vertragstest, null
  übersprungen. Lokales `pnpm check` grün. GitHub-CI auf genau
  `e17d5f68cb13a98407b284316bdcb3cd4c37fe5f`:
  [Lauf48138528529](https://github.com/ermisalper/ab3d/actions/runs/48138528529),
  Job147733475476; Checkout-SHA und1181/1181 im Joblog bestätigt.
- **Backend:** vollständiges `pnpm check` auf `460b464`:1118/1118, TypeScript,
  ESLint und Produktionsbuild erfolgreich; nachfolgend `2755710` ergänzt innerhalb
  derselben6 Betreiber-Tests die unbestätigte Leseantwort (6/6 gezielt erneut grün).
- **Gemeinsamer Stand:** vollständiges `pnpm check` auf `d9a5e26`:1197/1197,
  null Fehler/übersprungen. 1181 +16 neue Backendtests =1197. TypeScript und Build
  erfolgreich; zwei unbenutzte Testvariablen wurden danach durch sinnvolle zusätzliche
  Vertragsassertionen in `3f7d78c` verwendet. Gezielter Test erneut grün, ESLint
  danach ohne Fehler oder Warnungen. Keine Prüfassertion abgeschwächt.
- Node24.22.3, pnpm11.9.0, unverändertes Lockfile. Keine neue Abhängigkeit.
  Vorhandene Buildwarnung zu Bundlegrösse nicht durch geänderte Warnschwelle versteckt.
- Abschliessende GitHub-CI muss den **exakten Berichtskopf** prüfen; SHA, Ergebnis,
  Lauf-/Joblink und Testzahl werden im PR11-Abschlusskommentar festgehalten. Der
  ältere Teil-A-Lauf ist kein Ersatznachweis für den erweiterten Kopf.
- Neue Route nur lesend, Betreiberrolle wie bestehende Verwaltung. Kundenzugriff
  abgewiesen, keine ausgegebenen Roh-E-Mails, Motive, Adressen, Speicherkeys oder
  privaten Cart-Keys. Unlesbare Zusammenfassung wird null, unbestätigte DB-Antwort503.
  Lesender Status ist keine Feststellung „bezahlt“ oder „freigegeben“.
- B-1-Schreibvertrag braucht erst abgestimmte Audit-Datenhaltung; keine Migration
  erzeugt. B-8 ist nicht angebunden und beweist keine fertige Angebots-/Zahlungsstrecke.
- **Im Browser geprüft:** in diesem Auftrag nichts. Claudes separater lokaler CSP-
  Befund ist in der Übergabe als fremder Prüfbeleg benannt; bestehende Zugriffssperre
  nicht umgangen. DOM-Komponententest ist kein Sichttest.
- **Extern verifiziert:** GitHub-Branches/Commits und Teil-A-CI; zusätzliche exakte
  Schluss-CI siehe PR11. Shopify-/Printify-/Mail-/Hosting-Funktionsabnahme **nicht**
  erfolgt. Offizielle Storefront-Dokumentation für die Länderliste gelesen;
  Dokumentation ist kein Nachweis einer tatsächlich funktionierenden Verbindung.
- Vollständige Sicherung/Restore, Produktionsmigrationen0014–0018, echte Anbieter-
  und Checkout-/Versandabnahme, bestätigte Geschäftsregeln und neue UI-Anschlüsse
  bleiben offen. EMAIL_CODE_LOGIN_LIVE=false, CSP nur Report-Only; Verkaufs-,
  Tokenkauf- und Produktionssperren unverändert. Keine Mail, KI, Zahlung oder Order.
- Diff-/Secretprüfung ohne Werteausgabe; keine Secrets gefunden. Ignorierte lokale
  Diagnosen/Exports und `.env.local` nicht hochgeladen, keine Kundendaten verwendet.

### Konkrete Übergabe an Claude

Alle neuen technischen Verträge in C/D.2/D.3 der Übergabe; Datei-/Zeilenbezug dort.
Bitte bestehende Betreiberseiten mit der GET-Übersicht ergänzen, unbekannte Details
als offen anzeigen. Versandanzeige aus `shippingEstimates.ab3d` beziehen, weiterhin
unbestätigt markieren. Speicher-/Tab-Verhalten und relative Icons gemäss den drei
Serverantworten abstimmen. Den zukünftigen `checkout_resolved`-Vertrag noch nicht
als verfügbare Backendfunktion behandeln. Keine Startfreigabe aus diesem Bericht.

## Nachtrag 08.12.2026 – Prüfung Gesamtstand

Geprüft am 09.12.2026. Angeforderter Snapshot `c85f47b3692f183695dd6b0be3b71577cd2601b5`.
Der bei Abruf aktuelle PR9-Kopf `ecc5bbe` enthält vier weitere Commits. Diese sind
von der Prüfung nicht erfasst. Der Integrationsbranch von PR11 steht weiter auf
`85de1e05e2b7dce361a7b4f7b7645c4ba2c21ba7`. Die vorbereiteten Folgeschritte liegen
auf `codex/overall-review-2026-12` und setzen diesen Snapshot als Ausgangspunkt voraus.

| Punkt aus Claudes Prüfbericht, Abschnitt 4 | Ergebnis | Nachweis und Fundstelle |
| --- | --- | --- |
| 1. Stand und Vorfahren | **OK** für den vorgegebenen Snapshot | `git merge-base --is-ancestor 85de1e0 c85f47b` erfolgreich. PR10 `2755710`, Basis `ad095d0` und `main` `f64d13a` sind ebenfalls enthalten. Neben neueren PR9- und Dependabot-Commits kein weiterer benötigter veröffentlichter Projektstand festgestellt. Andere nicht gepushte Arbeitsstände bleiben unbekannt. `docs/PRUEFBERICHT-CLAUDE-2026-12-08.md:9`. |
| 2. Vollständige Suite | **Nicht OK** im üblichen Windows-Checkout | Node24.22.3/pnpm11.9.0. TypeScript, ESLint, Build: bestanden. 1208/1209 Tests, null übersprungen. `tests/f11-favicon-csp.test.mjs:34` vergleicht die exakten SVG-Bytes. `public/cappatex/favicon.svg:1` liegt im Git-Index mit LF, beim vorhandenen `core.autocrlf=true` im Arbeitsordner mit CRLF. Mit isoliertem LF-Checkout **1209/1209 lokal**, auch GitHub-CI auf exakt `c85f47b` 1209/1209, jeweils null übersprungen. Die portable Repository-Korrektur bleibt offen. |
| 3. Oberfläche/Server | **Nicht OK** ohne Vorbehalt | Checkout und Panel erfüllen den heutigen Request-/Response-Vertrag (`app/shop-experience.tsx:239`, `app/api/shopify/checkout/route.ts:76,105`, `app/checkout-reservations-panel.tsx:46,81`, `app/api/checkout-reservations/route.ts:6`). Aktuelle Grenzen für sichere Wiederaufnahme bei Speicherverlust, älteren Versuchen und parallelen Tabs in `app/checkout-attempt.ts:74,97`. Logout `{}` funktioniert (`app/api/auth/logout/route.ts:3`, `app/customer-auth-runtime.ts:105`); Client akzeptiert daneben beliebige 2xx (`app/login/auth-client.ts:78`) und bietet keinen zweiten Logout bei gemischter Sitzung. Wünsche an Claude stehen in C der Übergabe. |
| 4. Sicherheit und Sperren | **OK** im geprüften Diff | Keine Änderung an Auth-Backend, Migrationen, Gates oder Worker beim Wechsel von `85de1e0` auf `c85f47b`. `app/sign-in-link.ts:10` bleibt false, `worker/index.ts:78` Report-Only, `img-src` erlaubt `data:` für `app/brand-icons.ts:16`. Quellscan ohne Treffer für bekannte lokale Secrets, kein Geheimniswert ausgegeben. Prüfung betrifft den Review-Stand, keine Live-Headerabnahme. |
| 5. Anpassungen der Tests | **OK** | `tests/c06-account.test.mjs:21` ersetzt die Quellprüfung sinnvoll durch den Komponentenvertrag, beide Wege werden in `tests/x07-customer-session-ui.test.mjs` geprüft. Iconprüfung (`tests/brand-separation.test.mjs:30`) plus tatsächlicher Metadaten-/Policy-Test (`tests/f11-favicon-csp.test.mjs:30`). F10-Prüfungen decken das geänderte Speichermodell, fehlende Persistenz und Wiederaufnahme ab (`tests/f10-checkout-resume.test.mjs:17,146`). Keine übersprungenen Tests, kein ersatzlos entferntes Szenario im betrachteten Diff. |
| 6. Übergabe | **OK** | Diff `85de1e0..c85f47b`: Ergänzungen und aktualisierte historische Zeilen. Codex-Abschnitte und Verträge blieben erhalten. Die Aussage „keine Doppelzahlung möglich“ wurde ausdrücklich korrigiert. `docs/CHATGPT-CODEX-HANDOFF.md:432` (in dieser erweiterten Übergabe). |
| 7. Shopify-Befunde | **Nicht OK für eine unabhängige Bestätigung** | Gespeicherte Browserberechtigung blockiert `accounts.shopify.com`. Kein unabhängiger neuer Admin-Beleg. Abgleich der fünf Aussagen mit dem Repo siehe unten. Quelle Claude am08.12.: `docs/PRUEFBERICHT-CLAUDE-2026-12-08.md:80`, `docs/SHOP-START-SCHRITTE-2026-12.md:46,99`. |
| 8. Nach `main` geeignet | **Nicht OK, derzeit nein** | Reproduzierbarer Windows-Testfehler und offene Punkte im Checkout-/Abmeldevertrag. Vor einer Freigabe auch den tatsächlich zu mergenden Kopf und dessen CI prüfen. `tests/f11-favicon-csp.test.mjs:34`, `app/checkout-attempt.ts:74,97`, `app/login/auth-client.ts:78`. Bereitstellung separat durch B-01 blockiert. |

CI zum geprüften Kopf: [Lauf 48164594057](https://github.com/ermisalper/ab3d/actions/runs/48164594057/job/147825920418).
Der Joblog belegt den vollständigen Checkout-SHA und die Testzähler. PR11 behält
seinen früheren Kopf. Die angeforderten Bedingungen für den Fast-Forward und die
darauf folgende Änderung in `CLAUDE.md` liegen damit noch nicht vor.

### Shopify und Printify, Belegstatus

| Beobachtung aus Claudes Admin-Lesung am 08.12. | Unabhängiger Stand und Behandlung |
| --- | --- |
| Tarif Paused, `checkoutApiSupported:false` | Aktueller Shopwert wegen Browserberechtigung ungeprüft. Shopifys allgemeine Dokumentation bestätigt, dass bei Pause and Build der Checkout deaktiviert ist. B-06 bleibt offen. [Shopify: Store pausieren](https://help.shopify.com/en/manual/your-account/pause-deactivate-store). |
| King Hoodie 26 statt 10 | Repository bestätigt zehn **ausgewählte** Varianten (`docs/CAPPATEX-CATALOG-EXPANSION.md:17,46`). Das ist kein Beleg für die Shopify-Gesamtzahl. Zusätzliche Varianten benötigen echte SKU-/Druckflächen-/Preis-/Versandnachweise. |
| Pilot Gildan 64000 ohne native Printify-Verknüpfung, Preis 0.00 | `app/cappatex-design-profiles.ts:56` enthält eine eigene Printify-/Shopify-Zuordnung. Sie bestätigt weder native App-Verknüpfung noch den Shopify-Preis. Vendor allein beweist keine App-Verknüpfung. Live-Abgleich ausstehend. Keine Freigabe zum Preis 0.00. |
| Versandlücke bei CHF 80.00 | `app/shop-shipping-estimate.ts:2,7` zeigt den unbestätigten Richtwert ab 80.00 kostenlos. Wenn die Admin-Intervalle exakt wie berichtet lauten, entsteht die Lücke. Grenzinklusion bei exakt CHF 80.00 im tatsächlichen Shopify-Profil prüfen. |
| Kein AB3D-Versand nach LI | Gemeldeter Entwurfsmarkt und Tariflücke sind in diesem Chat nicht unabhängig bestätigt. Printify-Länderverfügbarkeit ist kein Nachweis für Shopify-AB3D-Versand. |

Diese Angaben sind Abnahmeaufgaben und bleiben ausserhalb produktiver Freigabelisten.
Printify-Revalidierung wartet auf B-03. Früheste bestehende Ablauffrist:
21.12.2026, 23:26 UTC. Sortimentsvorschläge und spätere Reihenfolge Printify → Shopify-
Entwurf stehen in `CAPPATEX-SORTIMENT-VORSCHLAG-2026-12.md`.

### Auftrag 08.12.2026 (2), K-1 bis K-8

| Punkt | Stand | Commit/Prüfart |
| --- | --- | --- |
| K-1 | blockiert, PR11 bleibt `85de1e0` | `c85f47b` unabhängig geprüft, Git-Anstammung, lokaler Node24-Lauf und CI-Log |
| K-2 | implementiert, standardmässig aus | `ae2262c`, `app/chatgpt-auth.ts:58`, Offline-Test aktiv/inaktiv, zwei Marken, falsche Herkunft/Rückkehrpfade, Betreiberpfade, fehlende Absenderfreigabe |
| K-3 | HTTP204 bestätigt, separate ChatGPT-Abmeldung empfohlen | `ae2262c`, `tests/customer-auth.test.mjs:526`, echter Client, Route und SQLite; keine Plattform-Sitzung live getestet |
| K-4 | Entscheidungsvorlage fertig, Hostingfreigabe offen | Berichtskommit, `GASTZUGANG-ENTSCHEIDUNG-2026-12.md`; Anbieter-Dokumentation und alle API-Routen gelesen, `ae2262c` 30 lokale Gastaufrufe an echten Handlern ohne Anbieter-/DB-Zugriff getestet |
| K-5 | Absender-/Mailprüfung vorbereitet, Anbieterfreigabe ausstehend | Berichtskommit, `NEXT-MANUAL-STEPS.md:179`; Brevo-Dokumentation und Code gelesen, bestehende Mailtests simuliert |
| K-6 | Einschalt- und Rücknahmeplan vorbereitet, wartet auf B-01 | Berichtskommit, `NEXT-MANUAL-STEPS.md:208`; Code und geplante Verantwortung abgeglichen, keine Ausführung |
| K-7 | Status und Nachweis in PR11 | Berichtskommit und verlinkter CI-Lauf `48164594057` zum geprüften `c85f47b`, Kommentar nennt getrennt den unveränderten PR11-Kopf |
| K-8 | technisches Dateninventar fertig, Fristen/Verträge offen | Berichtskommit, Übergabe D.4; echte Speicherfelder, Gültigkeit, Empfänger und fehlende automatische Löschung im Code geprüft |

Backend-Vorarbeiten `ae2262c`: 39 gezielte Auth-Tests, volle Suite in einem isolierten
Git-Checkout mit LF 1211/1211, null übersprungen. TypeScript, ESLint und Build grün.
Der Unterschied zu 1209 sind zwei zusätzliche Tests, einer davon prüft die 30 Gastaufrufe.
Die deaktivierte Anmeldung, Rollen und bestehende Testgrenzen bleiben erhalten.

B-01 bleibt vor Produktionsmigration und Bereitstellung zwingend. Abschnitt 2 in
`NEXT-MANUAL-STEPS.md` beschreibt den konkreten Sicherungsauftrag an die bestehende
Hosting-Verwaltung samt Nachweis und Restore. Es wurde keine Produktionsdatenbank
gelesen und keine Bereitstellung, Mail, Zahlung, Bestellung, Tarif-, DNS- oder
Anbieteränderung durchgeführt. Kein Browser-Sichttest der Anwendung auf echten Hosts.

## Nachtrag 09.12.2026 – Checkout-Domain, Theme und lokale Vorschau

Arbeitsbranch `codex/shopify-launch-readiness`. Quellcodebasis `main` = `e872a94`.
`fc70eed` enthält den Auftrag von Claude und den zugehörigen Übergabeeintrag.

| Punkt | Stand und Commit | Prüfnachweis |
| --- | --- | --- |
| V-1 | Erledigt auf `e872a94`. Vor dem Wechsel waren Git-Index und Arbeitsbaum sauber. `main` entspricht `origin/main`. | `pnpm check` mit Node 24.22.3 und pnpm 11.9.0. TypeScript, ESLint, Produktionsbuild, **1 222/1 222**, 0 übersprungen. Offline. |
| V-2 / K-9 | Erledigt in `92eada8`. `SHOPIFY_CHECKOUT_DOMAIN` ist in `.env.example` leer und gilt nur für die Weiterleitung. Originale Shopdomain, API und Webhook-Identität bleiben bestehen. | `tests/checkout-domain.test.mjs`, tatsächliche AB3D-/CAPPATEX-/Token-Routen mit SQLite und simuliertem Shopify, Tokenansicht im DOM-Test. Standardhost, neuer exakter Host, fremde und ähnlich klingende Hosts, Port, Zugangsdaten, Fragment und unpassender Pfad geprüft. Normaler und erneut geöffneter Token-Checkout geprüft. TypeScript, ESLint, Build und zuletzt **1 227/1 227**, 0 übersprungen. Die zwei notwendigen Anpassungen älterer Testverträge wurden nach dem Build separat und mit der ganzen Offline-Suite geprüft. |
| V-3 / K-11 | Theme und Anleitung auf `e872a94` gegengelesen. Feststellungen in der Übergabe, keine Theme-Datei geändert. | Bestehende Offline-Tests in `tests/shopify-redirect-theme.test.mjs` erneut grün. Checkout, Bestellstatus und Weitergabe des Warenkorbmerkmals sind im echten Shopify noch nicht abgenommen. |
| V-4 | Vorschau aus `92eada8` am PC gestartet, `http://127.0.0.1:8787`. | Produktionsbuild in ein getrenntes Verzeichnis unter `%LOCALAPPDATA%` kopiert. `wrangler dev --local` mit eigener D1/R2-Ablage. D1 nur mit lokalem Schema initialisiert. Konten, Designs und Checkout-Sessions jeweils 0. `.env`- und Prozessvariablen-Übernahme deaktiviert. Nur die Shopadresse gesetzt. |
| V-5 | Dokumentation geprüft, keine Site angelegt. | Eine neue private Site mit eigenen D1-/R2-Bindings und ohne Produktionsdaten oder Secrets ist laut Sites-Dokumentation technisch möglich. Hosting ist bei Plus/Pro grundsätzlich im Abo enthalten. Kontingente gelten weiterhin und der konkrete Tarif sowie mögliche Zusatzkosten wurden nicht kontobezogen geprüft. |

### Lokales Prüfergebnis

- Die geladenen Seiten von `/`, `/studio`, `/kontakt`, `/recht`, `/modelle`,
  `/cappatex`, `/cappatex/designs` und `/cappatex/recht` antworten mit HTTP200.
  `/galerie` aus dem Auftrag antwortet HTTP404. Die öffentliche AB3D-Galerie ist
  laut `app/gallery-routes.ts:4` unter `/modelle`. Die beiden Sprungmarken in
  `/cappatex` zeigen auf Abschnitte der erreichbaren Seite. Scrollverhalten wurde
  nicht im Browser geprüft.
- Lesender Shopify-Storefront-Aufruf ohne Token blieb aus diesem Worker ohne
  verwertbare Antwort. Die beiden Katalog-API-Anfragen lieferten lokal HTTP502.
  Damit sind keine Shopify-Produkte oder -Bilder belegt. Der AB3D-Direktlink öffnet
  kein verifiziertes Produkt. Auf der CAPPATEX-Produktseite für
  `wolf-moon-phone-case` erscheint der Hinweis, dass die Kollektion gerade nicht
  erreichbar ist. Historischer Shopify-Tarifstatus ist dadurch weder bestätigt
  noch widerlegt. Es gab keinen Shopify-Adminzugriff und keine Anbieterschreibaktion.
- `/konto`, `/sammlung`, `/cappatex/gestaltungen`, `/betrieb` und
  `/cappatex/betrieb` leiten als Gast mit HTTP307 zur Plattformanmeldung. Diese
  Anmeldung gibt es im lokalen Worker nicht. Die öffentlichen Galerien haben
  keine Produktionsinhalte. Der Schreibschutz des lokalen Wrappers wurde an einem
  neutralen Testpfad mit HTTP403 geprüft. Checkout und KI-Routen wurden nicht ausgelöst.
- Separate Quellen für V-5 sind die [Sites-Hilfe zu Freigabe, Tarif und Grenzen](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)
  und die [Sites-Dokumentation zu Daten und Identität](https://learn.chatgpt.com/docs/sites/data-and-connections).
  Ein späterer Test braucht eine eigene Projektkennung, privat beschränkten
  Zugriff, frisch bereitgestellte Bindings und vorher bestätigte Kostenbedingungen.
  B-01 bleibt für die bestehende Site erforderlich.

**Live und Browser:** keine Bereitstellung, kein Theme-Upload, keine Domain-/DNS-,
Shopify- oder Printify-Änderung, keine Zahlung oder Bestellung. Die lokalen
HTTP-Prüfungen ersetzen keine Desktop-/Mobile-Sichtprüfung. Quellscan ohne Treffer
für bekannte lokale Secretwerte.

### Weitere Startvorbereitungen · 09.12.2026

- **Printify:** `c278816` ergänzt die vorhandene Leseprüfung um
  `--printify-only` und `--verify-shipping`. Für registrierte Varianten werden CH
  und LI getrennt ausgewiesen. Währung und Beträge für den ersten und weiteren
  Artikel kommen nur aus eindeutig zugeordneten Provider-Zeilen. Fehlende,
  mehrdeutige, unlesbare und Sammelprofile ergeben keinen Freigabebeleg.
  Quelle zum API-Vertrag: [Printify API für Versandprofile](https://developers.printify.com/).
- **Prüfung:** 12/12 gezielte Audit-Tests, inklusive verweigerter Mutationen und
  fehlender Shopify-Aufrufe im Printify-only-Modus. Vollständiges `pnpm check`
  mit Node 24.22.3/pnpm 11.9.0: TypeScript, ESLint und Build grün,
  1 230/1 230 Offline-Tests, 0 übersprungen. Kein Live-Printify- oder Shopify-Abruf.
- **Shopify-Thema:** Lokales ZIP `outputs/ab3d-cappatex-redirect-theme-review.zip`
  mit 20 gegen die Quellen geprüften Dateien, SHA-256
  `7d0db5ca0f37a621324c7a328ed6016948fbf069c98a4c68814fb1ba131d1323`.
  Weiterleitung aus, Zieladressen leer. Unveränderte Quellen, kein Upload.
- **Startvoraussetzungen:** Abschnitt 1 von `NEXT-MANUAL-STEPS.md` nennt die drei
  parallel möglichen Schritte für B-01/B-03/B-04. Der Vorschlag für K-10 hält
  fertige CAPPATEX-Artikel zunächst bei der Ansicht. Preise, Printify-Freigabe
  und der getrennte Fulfillment-Weg sind vor einem späteren Kauf zu bestätigen.
- **Lokal / live:** Vorschau auf8787 weiterhin erreichbar auf dem bisherigen
  geprüften Anwendungsstand. Speicherschutz, Ablaufzeit der Produktbelege und
  Verkaufsfreigaben bleiben unverändert. Kein neuer Anbieterzugriff, kein Merge,
  keine Bereitstellung und keine Aktivierung.

## Nachtrag 10.12.2026 – Gemeinsamer Shopify-Shop

- **Storefront, nur lesend um 20:24 UTC:** `ab3d-3d-produkte` mit 10 Produkten und
  66 Varianten und `cappatex` mit 6 Produkten und 30 Varianten lesbar.
  `cappatex-selbst-gestalten` gibt HTTP 200 mit leerer Kollektionsreferenz zurück.
  Die Lokalisierung listet CH in CHF und führt LI nicht auf. Das belegt weder
  einen Checkout noch Versandtarife.
- **Shopify-Admin, Browser, nur lesend:** CAPPATEX Selbst gestalten ist auf 0
  Vertriebskanälen veröffentlicht und hat vier Produkte im Entwurf. Im
  Admin-Katalog für fertige Artikel stehen daneben mehrere Blanko-Entwürfe.
  Die sechs in der Storefront verfügbaren fertigen Artikel wurden anhand ihrer
  Produkt-IDs mit dem Admin abgeglichen. Tarif «Pause and Build» und neue
  Kundenkonten mit gehostetem Anmeldeziel bestätigt. Kein Kundenlogin ausgelöst.
- **AB3D-Versandprofil, Browser, nur lesend:** CHF 9.00 von CHF 0.00 bis 79.99.
  Die Gratisstufe zeigt als Mindestwert CHF 80.00. Die AB3D-Zone für Liechtenstein
  hat keine Versandoption. Ein Checkout mit genau CHF 80.00 wurde nicht ausgeführt.
- **Printify-App in Shopify, Browser, nur lesend:** Die App ist vorhanden.
  Shopify verlangt eine erneute Genehmigung für Schreibzugriffe auf Seiten,
  Theme, Dateien, Rechtliches und Navigation. Vor diesem Dialog war kein
  Zugriff auf den Printify-Produktbestand oder die Freigaberegel möglich.
  Nach der Anmeldung war der Zugriff wieder möglich. Produktionsfreigabe für
  normale und personalisierte Bestellungen auf `Manual`, sieben Blanko-Produkte
  sichtbar, zehn Pilot-SKUs mit Shopify abgeglichen. Der Printify-API-Leseaudit
  hat den Shop bestätigt. [Teilprüfung und verbleibende Nachweise](PRINTIFY-REVALIDIERUNG-2026-12.md#lesende-teilprüfung-am-10122026).
- **Implementiert:** Zentrale fertig sichtbare CAPPATEX-Kollektion für Startseite,
  Produktdetail und Katalog-API. Im bestätigten Shop bleiben die sechs
  nachgewiesenen Artikel auch mit einer unveröffentlichten Blankokollektion
  sichtbar. Neue Artikel in dieser Auswahl erfordern einen frischen Abgleich.
  Produkte aus einer gelesenen Blankokollektion fallen anhand Produkt-ID und
  Handle heraus. Der Audit unterscheidet unsichtbare und unvollständige Antworten
  und prüft markenübergreifende Produkt-, Varianten- und SKU-Zuordnungen. Die
  vollständige Trennung lässt sich erst mit lesbaren Blankos nachweisen.
- **Geprüft:** Node 24/pnpm 11.9.0, Typprüfung, ESLint, Build und 1’233 Offline-Tests
  bestanden. Der neue Katalogleser liefert gegen die echte Storefront im
  lesenden Aufruf weiterhin sechs fertige Artikel mit 30 Varianten.
- **Offen:** Zum Verkauf müssen bestätigte Blankos mit eindeutigen Printify-SKUs,
  Druckflächen, bestätigten Preisen und CH-/LI-Versand im vorgesehenen Kanal
  lesbar sein. API-Weg für personalisierte Artikel und die native Erfüllung
  fertiger Artikel bleiben getrennt. Kundenlogin, Shopify-Theme, Tarife,
  Zahlungsmodelle, Domains und Produktionsfreigaben werden separat abgenommen.
  Vor dem Sites-Update fehlt weiter B-01 mit vollständigem D1-/R2-Restoretest.

## Nachtrag 11.12.2026 · Blankos, Versand und native Produktverknüpfung

- **Shopify-Admin im Browser:** Blankokollektion vorhanden, 0 Vertriebskanäle,
  vier Entwürfe. CH aktiv, LI Entwurf. Die drei Printify-App-Profile enthalten
  CH und LI. Das allgemeine Profil der zehn Pilotvarianten enthält den CH-Tarif
  und für LI keine Versandoption.
- **Anbieter nur lesend:** 53 Shop-Varianten über SKU abgeglichen, 52 bei
  passender Option verfügbar. Ergänzter Audit auf `f62f5dc` meldet für fünf von
  sechs registrierten Printify-Produkten eine passende native Shopify-ID und
  für den Pilot ein leeres Feld. HTTP- und Versandbelege sind getrennt
  dokumentiert. [Prüfbelege](PRINTIFY-REVALIDIERUNG-2026-12.md#blankokollektion-varianten-und-versand-am-11122026)
- **Offline:** `pnpm check` auf PR #13 mit Node 24.24.0 und pnpm 11.9.0,
  Typprüfung, ESLint, Build, 1243 Tests bestanden, 0 übersprungen. Der
  Regressionstest prüft fehlende, passende, abweichende und unlesbare IDs.
- **Offen:** Aktueller variantenbezogener Printify-Versand, Checkout und
  Importtrennung als eigenständige Abnahmen. Kein Kauf, Druckauftrag,
  Deployment oder Anbieter-Schreibzugriff.

## Nachtrag 11.12.2026 · Gegenprüfung von Claude `c550e96`

- **Offline:** PR #13 `38f7518` und Claude `c550e96` in `1a8a47c` integriert.
  Typprüfung, ESLint, Build und 1273/1273 Tests bestanden. Der separate
  Kontowechsel-Test zeigt nach verweigerter Motivabfrage noch das alte Motiv.
- **Browser mit Testdaten:** 54/54 bei 320, 390 und 1440 px. Wiederholen im
  selben Tab liest den Katalog erneut und erzeugt keine Mutationen beim Server.
  Ein separater Browserlauf bei 390 px bestätigte den Kontowechsel-Befund.
- **Route mit Testdaten:** Acht Zustände geprüft. Der erste Fristablauf
  am 22.12. um 00:26 MEZ entfernt nur das Poster aus der Betreiber-Vorschau.
  Der Kundenkatalog ist im geprüften Stand bereits leer. Der Vertragsvorschlag
  und der konkrete UI-Rückauftrag stehen in Abschnitt C der
  [Übergabe](CHATGPT-CODEX-HANDOFF.md).
- **Status:** Route unverändert, Review lokal. GitHub CI, echter Anbieter und
  Live-Seite wurden für `c550e96` nicht geprüft. Der Kontowechsel-Befund bleibt
  vor Freigabe offen.

## Nachtrag 14.12.2026 · Summary-Release

- **Git:** `dc81676` und der lokale Review-Merge `1a8a47c` wurden auf
  `codex/summary-release-2026-12-25` konfliktfrei in `931be3d` vereint.
  Der Review-Merge enthält Claude `c550e96` und PR #13 `38f7518`.
- **Offline:** `pnpm check` mit Node 24.24.0 und pnpm 11.9.0 bestanden.
  TypeScript, ESLint, ein Build und 1’274 von 1’274 Tests, 0 übersprungen.
  Separater Test mit synthetischem Kontowechsel reproduziert das sichtbare
  alte Motiv in der Wiederaufnahme. Der Befund blockiert den Merge.
- **Browser:** Die zuletzt protokollierte Prüfung mit synthetischen Konten
  bleibt der oben verlinkte Test auf `1a8a47c`. Der Summary-Merge wurde
  für den Zusatztest auf Komponentenebene geprüft.
- **Anbieter, Hosting und CI:** Für diesen Kopf stehen der live gelesene
  Shopify-/Printify-Abgleich, die Checkout-Abnahme, der D1-/R2-Restore
  und GitHub-CI aus. Alles blieb lokal. Die Aufteilung und nächsten Freigaben
  stehen in den [Release-Aufträgen](RELEASE-AUFTRAEGE-2026-12-25.md).

## Nachtrag 14.12.2026 · Katalog, Motiv-Eigentum und Shopify

- **Git und Offline:** Backend `2bffda1` konfliktfrei in Summary-Merge
  `c8ce1c2` integriert. `pnpm check` mit Node 24.24.0 und pnpm 11.9.0
  bestanden. Typen, ESLint, Build und 1’278/1’278 Tests, 0 übersprungen.
  Anbieterfehler, ein gemischter Katalog und gesperrter Checkout sind
  am echten Routenhandler mit Testdaten geprüft. Der neue Eigentumstest
  verweigert dasselbe vorhandene fremde Motiv auf beiden Druckseiten ohne
  Reservierung oder Dateiablage.
- **Lokale Datenbank und Dateispeicher:** Die vier bestehenden Offline-Tests
  des Sicherungsprüfers bestanden, einschliesslich isoliertem SQLite-Restore
  und Vergleich der Objektdateien. Der vollständige Sites-Sicherungs- und
  Restore-Nachweis bleibt offen.
- **Shopify nur lesend, 15:55 UTC:** 10 AB3D-Produkte und 6 fertige
  CAPPATEX-Produkte gelesen. `cappatex-selbst-gestalten` bleibt für die
  Storefront unbestätigt. Länderabfrage: CH in CHF, LI nicht gelistet.
  Der Teilbericht bestätigt keine Admin-Einstellungen, Versandpreise,
  Zahlung oder Kaufbarkeit. Lokaler Audit-Bericht
  `outputs/shopify-readiness-2026-12-14T15-55-52.029Z.json`, SHA-256
  `46e56073cf5a40163ca50dfc60da73471391d137f589bce3660e01309e63ad5d`.
- **Printify:** Der dedizierte Katalog-Lesetoken fehlt in der lokalen
  Konfiguration. Der eigenständige Audit stoppt vor Anbieteraufrufen.
  Druck-, Versand- und Ablaufnachweise bleiben unverändert.
- **Abstimmung:** Claude hat die lokale Umsetzung des Kontowechsel-Fixes
  begonnen. Seine neue Fassung war noch nicht im Summary-Branch. GitHub-CI,
  Merge und private Abnahme bleiben offen. Keine Anbieteränderung,
  Bestellung, Produktionsfreigabe oder Bereitstellung.
- **Nachprüfung des Checkout-Preises:** Auf `8f7ca76` besteht
  `pnpm check` mit 1’279/1’279 Tests, 0 übersprungen. CHF 0.00 und andere
  Währungen lassen sich weiterhin als Katalogdaten normalisieren, öffnen
  aber weder die CAPPATEX-Kaufanzeige noch den Fallback-Checkout. Der
  Test bestätigt bei beiden Preisfällen null Warenkörbe und null gespeicherte
  Checkout-Snapshots. Der separate Kontowechsel-Review bleibt offen.

## Nachtrag 14.12.2026 · Claude-Korrektur und Sites-Sicherungsanfrage

- **Git:** Claude `8c60de0b5c161706f4e65f429df64cc9c7771587` stammt aus dem
  lokal verifizierten Bundle mit Vorfahre `c550e96`. Der Prüf-Merge
  `f6d679f` auf `codex/review-claude-8c60de0` war konfliktfrei. Der
  Release-Branch und `main` erhielten die Frontend-Korrektur noch nicht.
- **Offline:** TypeScript, ESLint, Produktionsbuild und 1’303/1’303 reguläre
  Tests, 0 übersprungen. Der unabhängige Komponententest mit absichtlich
  verzögerter Kontoantwort bestätigt den Wechsel nach Antwort. Vor der
  Antwort bleibt das vorherige Motiv sichtbar. Claude hat den Befund und
  die Anforderung zum vorübergehenden Ausblenden erhalten.
- **Support:** Den deutschsprachigen Support-Chat im OpenAI Help Center
  geöffnet. Der Betreiber kann den Text aus den
  [Betreiberschritten](NEXT-MANUAL-STEPS.md#text-für-den-support) einfügen.
  Keine Anfrage automatisch verschickt. Kein gehosteter Restore,
  kein Deployment und keine Änderung an der Produktions-Site.

## Nachtrag 14.12.2026 · Kontowechsel im gemeinsamen Stand

- **Git:** Das inkrementelle private Bundle `8c60de0..22777af` hatte die
  bestätigte SHA-256-Prüfsumme
  `a93f710cff2301cfe136f41fda255ed8ce33fa49c2fa6a04faf13b7042c1efaa`.
  Konfliktfrei in `c83d794` integriert und
  `codex/summary-release-2026-12-25` per Fast-Forward nachgezogen.
- **Offline:** `pnpm check` auf `c83d794` mit Node 24 und pnpm 11.9.0
  bestanden. TypeScript, ESLint, Build, 1’311/1’311 Tests, 0 übersprungen.
  Zusätzlich 32/32 gezielte Komponententests und der eigene verzögerte
  Regressionstest bestanden. Das Motiv bleibt verborgen, bis Identität
  und gegebenenfalls die Motivberechtigung wieder bestätigt sind.
- **Browser:** 159/159 lokale Prüfungen bei 320, 390 und 1440 px in Chrome,
  mit simulierten Konten und Anwendungs-API-Antworten. Bei ausstehender
  Antwort fielen sichtbare Bilder des alten Kontos und fokussierbare
  Bedienelemente im Arbeitsbereich jeweils auf 0. Bei bestätigtem
  Kontowechsel wurden keine Motive des alten Kontos abgefragt. Bei
  gleichem Konto kamen Motiv und Eingabe ohne Neuladen zurück.
- **Freigabe:** Der Kontowechsel-Befund ist im lokalen Kandidaten erledigt.
  Berk hat die Sicherungsanfrage abgeschickt. Der Support-Nachweis, die
  isolierte Rückspielung und GitHub-CI bleiben offen. Kein Push und keine
  Veröffentlichung.

## Nachtrag 14.12.2026 · Backup-Prüfung nach Sites-Support-Antwort

- **Hosting:** Die vom Betreiber übermittelte Antwort und die offizielle
  Sites-Hilfe bestätigen den fehlenden eingebauten kombinierten D1-/R2-Weg.
  Der erlaubte Lesezugang zu den bestehenden Hosting-Speichern ist offen.
  Die Rückfrage im bestehenden Support-Fall ist vorbereitet. Keine
  Produktionsdaten gelesen und keinen gehosteten Export ausgelöst.
- **Offline:** `pnpm check` bestanden, einschliesslich TypeScript, ESLint,
  Produktionsbuild und 1’312 von 1’312 Tests. Der Sicherungsprüfer testet
  Byte- und Metadatenvergleich auch mit getrennten Objektverzeichnissen.
- **Lokale Rückspielprobe:** Synthetische SQLite-Daten und ein Objekt aus
  einem lokalen R2-Bucket in eine getrennte SQLite-Datei und einen getrennten
  Miniflare-R2-Bucket übertragen. Metadaten erneut aus beiden Buckets gelesen.
  Übereinstimmung bestätigt und anschliessend fehlenden Cache-Header bei
  gleichen Bytes erkannt. Gehostete Sicherung und Restore bleiben offen.

## Nachtrag 14.12.2026 · Koordinierte Abschlussprüfung

- **Codex, Katalog `a2bba00`:** Die Bestellanzeige verlangt einen eindeutigen
  aktuellen Shopify-Versandbeleg für mindestens eine tatsächlich anbietbare
  Menge einer verfügbaren, bepreisten Variante. Die Offline-Route prüft
  fehlende, abgelaufene, doppelte und unpassende Belege und einen zulässigen
  Eintrag. Der konkrete Checkout prüft Warenkorb und Lieferland erneut.
- **Codex, AB3D `3471e90`:** Die Alt-Route für Produktionsstatus begrenzt
  den Request und meldet eine unbestätigte Datenbankantwort neutral. Lokale
  SQLite-Tests prüfen ausbleibende und nach dem Schreiben verlorene
  Antworten sowie die Wiederaufnahme. Neue Anfragen bleiben von Zahlung
  und Fertigung getrennt. Für verbindliche Angebote, Annahme, Anschrift,
  Zahlungsnachweis und separate Produktionsfreigabe stehen die Geschäfts- und
  Betreiberentscheidungen aus Abschnitt D.3 der Übergabe noch aus.
- **Codex, Entwurfsprüfung `d76d135`:** Ein Angebotsentwurf wird erst bestätigt,
  wenn die Datenbank einen übereinstimmenden Audit-Eintrag bestätigt. Der lokale
  Wiederholungs- und Lesetest prüft die gespeicherte Fassung nach einer unklaren
  Antwort. Die CI-Konfiguration (`351d254`) deckt künftig Pushes des Summary-Branches
  und weiterhin Pull Requests ab. GitHub-CI für diesen lokalen Stand steht aus.
- **Codex, Sicherung `7c3c45d`:** Der lokale Prüfer unterscheidet beschädigte
  Textbytes sowie unterschiedliche REAL-Werte mit identischer JSON-Darstellung.
  Die SQLite- und Sicherungstests liefen mit synthetischen Daten. Die native
  Sites-Abfrage bestätigte 21 Tabellen, bereitgestellte Version 65 (`6e36c1d`)
  und gespeicherte Version 68 (`0cd2edd`). Der Export der Live-Daten und die
  isolierte Wiederherstellung beider Bindings stehen aus.
- **Externe Leseprüfung:** Shopify-Tarif «Pause and Build», vier Entwürfe in
  der unveröffentlichten Blankokollektion, CH-Schwelle CHF 80.00 und LI ohne
  Tarif. In Printify stimmen die zehn Pilot-SKUs mit der vorhandenen
  Zuordnung überein. Der Shop sendet Bestellungen manuell in Produktion.
  [Nachweise und offene Versand-/Importprüfung](PRINTIFY-REVALIDIERUNG-2026-12.md#lesende-kontrolle-am-14122026)
- **Webhook-Konfiguration:** Shopify zeigt in der Admin-Übersicht für das
  dort angezeigte Secret keine Abonnements. Sites-Umgebungsrevision 11 führt
  kein `SHOPIFY_WEBHOOK_SECRET`. Die Sites-Schalter für CAPPATEX-Checkout,
  Fulfillment und automatische Produktion stehen auf `false`. Printify steht
  auf manueller Freigabe. Beim Anbieter wurde keine Zustellung ausgelöst.
- **Claude und Codex:** Im Chat «main cloud ab3d» wurden der Entwurfszustand
  während des Kontowechsels, die UI zum Katalogvertrag und der Marken-/Mobilcheck
  beauftragt. Die ersten beiden Commits (`2a936de`, `c24dd14`) wurden nach
  SHA-256-Prüfung des privaten Bundles in `7f4d815` integriert. SHA-256
  `895e133a37d62faf3b8c1fdaabfcf42c0f8c7ff94e8839c1c427ff1c82ac0756`.
  Auf dem gemeinsamen Stand bestanden mit Node 24 und pnpm 11.9.0 Typprüfung,
  ESLint, Produktionsbuild und 1’326 von 1’326 netzgesperrten Tests.

## Nachtrag 22.12.2026 · Lokale Release-Prüfung

- Der erste Chrome-Durchlauf zum Kontowechsel auf `7f4d815` hatte einen
  Navigations-Timeout im Desktop-Szenario «unbestätigt». Der vollständige
  Wiederholungslauf bestand mit 159 von 159 Prüfungen. Katalogvertrag und
  Katalogzustände bestanden mit 129 und 54 Prüfungen. Getestet wurde bei
  320, 390 und 1440 Pixeln mit synthetischen Anbieterantworten.
- Claude meldete die Markenprüfung bis `98d26a1` als abgeschlossen. Seine
  gemeldeten 1’308 Offline-Tests und 644 Browserprüfungen beziehen sich auf
  seinen Cloud-Stand. Im Chat «main cloud ab3d» erhielt er den Folgeauftrag
  für axe, Screenreader-Anleitung, Checkout-Rücksprung und das geführte
  Betreiberverfahren für die Sites-Sicherung.
- Codex hat `ab3d-claude-schritt3-c24dd14-98d26a1.bundle` gegen die
  gemeldete SHA-256 `969a69494b09c2213e0f1182424cfb039fb17dccbb964f013e8690137584d055`
  geprüft. Es enthält den einzelnen Commit `98d26a1` auf `c24dd14`.
  Der konfliktfreie lokale Merge ist `3bf29d4`.
- Auf `3bf29d4` bestanden mit Node 24 und pnpm 11.9.0 Typprüfung, ESLint,
  Produktionsbuild und 1’332 von 1’332 Offline-Tests. Im lokalen Chrome
  bestanden 68 von 68 Markenprüfungen bei 320, 360, 390 und 1440 Pixeln.
  Geprüft sind unter anderem Tastaturfokus im Menü, Hinweise auf neue Tabs,
  die Produktvorschau und die vorbereitete Statuszeile der AB3D-Anfrage.
  Der Galerieabruf `/api/creations` fiel im Browser-Stub auf HTTP 404;
  er ist nicht Bestandteil dieser Markenabnahme. Echte Domains und ein
  echter Screenreader waren nicht Bestandteil der Prüfung.

## Nachtrag 22.12.2026 · Unabhängige Endabnahme von `1eaf27e`

- Bundle anhand von Kopf `1eaf27e168bf0b9a68c868d0ac071b768270ba9d`,
  Baum `ca11ae5fdef44ad3d10d7a1e8c200b123d79125e` und SHA-256
  `68778d8f06116ba7f169f5e106db0d78721c8aeb7c4ffd4534b72a88355a7dc7`
  bestätigt. Lokaler Merge `411c727` auf `codex/summary-release-2026-12-25`.
  Den Dokumentkonflikt mit beiden datierten Belegen aufgelöst. Die vom
  Betreiber angehängte Pilotliste hat denselben Git-Inhalt wie die Fassung im
  Bundle. GitHub-Push und Bereitstellung stehen separat zur Freigabe.
- `pnpm check` mit Node 24.24.0 und pnpm 11.9.0 bestand Typprüfung, ESLint,
  Build und 1’336 von 1’336 Offline-Tests. 95 gezielte Prüfungen zu Sicherung,
  Migration, Checkout-Wiederaufnahme und Tokenkäufen bestanden ebenfalls.
  Die unabhängige Hängeprobe einer synthetischen Storefront brach nach 5’005 ms
  ab. Der zweite Seitenabruf löste keinen weiteren Providerzugriff aus.
- In der lokalen Vorschau mit geschlossenem AB3D-Verkauf liefert die
  Checkout-Route HTTP 503 mit `checkout_disabled`. Startseiten und Studio
  sind erreichbar. Die Vorschau nutzt isolierte D1-/R2-Test-Bindings
  und eine absichtlich ungültige Shopify-Domain.
- Im lokalen Chrome bestanden 159 Kontowechsel-Prüfungen und 147 Prüfungen
  für Bedienung und Barrierefreiheit. 52 axe-Scans lieferten keinen Befund.
  Schreibanfragen des Browsers waren synthetisch abgefangen. Der
  Galerieabruf `/api/creations` blieb ausserhalb der abgebildeten Antworten.
  Screenreader, echte Domains und gehosteter Restore bleiben offen.

### Ergänzende Freigabeprüfung auf demselben Anwendungscode

- Chrome bei 320, 390 und 1440 px: zusätzlich 123 AB3D-, 68 Marken-,
  129 Katalogvertrags-, 54 Katalogzustands- und 111 Platzierungsprüfungen
  bestanden. Zusammen mit den vorigen Läufen sind das 791 Einzelprüfungen.
  Die Platzierungsprüfung verglich die Vorschau mit Druckdateien aus Testdaten.
  API-Antworten und Konten waren synthetisch. Keine externe Browseranfrage
  ausgeführt. Der reale NVDA-Durchgang bleibt offen.
- 203 gezielte, netzwerkgesperrte Prüfungen bestanden. Darunter isolierte
  Rückspielung, R2-Metadaten, Migrationen, Angebotsentwürfe, Checkout-Sperren,
  Variante und Versand, doppelte Zahlungsereignisse und Fulfillment.
  Ein wiederholtes Zahlungsereignis kann keinen zweiten Printify-Entwurf und
  keine zweite Tokengutschrift erzeugen. Physische und digitale Bestellungen
  bleiben getrennt. AB3D-Angebotsannahme, Zahlung, Dateifreigabe, QS und Versand
  sind weiterhin offen (X-06).
- Die gespeicherte [Shopify-Leseprüfung vom 22.12. um 17:42 UTC](evidence/cappatex-shopify-admin-2026-12-22.json)
  wurde Zeile für Zeile mit dem aktuellen Register abgeglichen: 75 von 75 IDs,
  SKUs und Optionen stimmen. Sieben Produkte sind Entwürfe. Vier stehen in
  der Blankokollektion ohne veröffentlichten Kanal. Der Pilot hat CHF 0.00
  und Bestand 0. Der CH-Tarif im allgemeinen Profil beträgt CHF 9.00 und
  ab CHF 80.00 CHF 0.00. LI ist ein Entwurfsmarkt ohne Tarif. Diese
  Momentaufnahme belegt weder einen aktiven Checkout noch einen für die
  Pilotvariante freigegebenen Versand. Die Webhook-Zahl 0 betrifft die lesende
  App. Keine neue Admin-Abfrage.
- Mit vorgestellter Uhr hat die tatsächliche Katalogroute beim Ablauf
  des letzten Profils am 22.12. um 19:43:51.146 UTC für Gäste und Betreiber
  null wählbare Blankos und geschlossenen Checkout geliefert. Die
  Betreiberantwort markiert sechs Profile als abgelaufen. Verkauf und Versand
  haben weiterhin leere Freigaberegister. Für Printify fehlen der separate
  Lesezugang und ein neuer Beleg für Bestand, Druckflächen, Fotos, Etiketten,
  Versand und Importtrennung.
- Die [offizielle Sites-Hilfe](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites#review-versions-and-saved-data)
  bestätigt den begrenzten Umfang der Versionsrückspielung und das Fehlen eines
  integrierten gemeinsamen D1-/R2-Backups mit Rückspielung in eine Test-Site.
  Der erlaubte Zugriff für den ersten vollständigen Export der bestehenden
  Site und ein gehosteter Probe-Restore sind weiterhin unbelegt.
- Beide Impressumsansichten verwenden den bestätigten Geschäftskontakt. Name
  oder Rechtsform des Betreibers und vollständige freigegebene Adresse fehlen.
  Steuer- und Rückgaberegeln, echte Hosts und signierte Zustellung an beide
  `orders/paid`-Ziele bleiben offen.

**Freigabeentscheid:** Lokaler Prüfstand angenommen. Push, Merge nach `main`,
Produktionsmigration, Bereitstellung und Verkauf bleiben gesperrt. Nächster
Betreiberschritt ist die Antwort zur lesenden D1-/R2-Sicherung vor einem
Update. Separat folgen Printify-Lesezugang und Entscheidungen für den
Startumfang laut [Betreiberschritten](NEXT-MANUAL-STEPS.md).

## Nachtrag 27.12.2026 · Schweizer CAPPATEX-Pilot

**Externe Leseprüfung.** [Printify](PRINTIFY-REVALIDIERUNG-2026-12.md#pilotprüfung-am-27122026--1847-utc)
bestätigt die zehn Gildan-Varianten mit Frontdruck, zwei Referenzbilder
und den CH-Anbietertarif. Die Nackenebene bleibt ungeklärt. Der
[Shopify-Beleg](evidence/cappatex-shopify-admin-2026-12-22.json) ist
vom 22.12. Die Anmeldeseite war durch die gespeicherte Browserberechtigung
blockiert. Der aktuelle Admin- und Storefront-Abgleich steht aus.

**Lokal auf `3b9de27`.** Node 24.24.0, pnpm 11.9.0, `pnpm check`.
Typprüfung, ESLint, Build und 1’342 Offline-Tests bestanden, 0 übersprungen.
Die neuen Fälle verwenden simulierte Antworten und lokale Daten.

- [Verkaufskatalog](../app/cappatex-verified-catalog.ts#L52) und
  [Vorlagenprüfung](../app/printify-catalog.ts#L30) halten fehlende,
  mehrdeutige und zusätzlich bedruckte Flächen sowie native Verknüpfungen
  zurück. [Tests](../tests/cappatex-catalog-options.test.mjs#L83)
- [Zahlungswebhook](../app/api/cappatex/webhooks/shopify/route.ts#L155)
  prüft vor dem ersten Upload den ganzen Warenkorb. Ein Etikett beim
  zweiten Artikel verhindert beide Uploads. Ein erneut zugestelltes
  Ereignis löst keinen zweiten Versuch aus. Eine erst beim Entwurf
  gemeldete Verknüpfung stoppt den Auftrag. [Tests](../tests/cappatex-routes.test.mjs#L1549)
- [Versand](../app/cappatex-shipping.ts#L62) sperrt LI für den
  Gildan-Pilot auch in gemischten Warenkörben. [Test](../tests/cappatex-shipping.test.mjs#L88)

**Entscheid.** Der Pilot bleibt gesperrt. Die [Startcheckliste](CAPPATEX-START-2026-12-26.md)
führt die ausstehenden Nachweise. Die aktualisierte Fassung wurde offline
geprüft. Keine Produktionsänderung, kein Push und keine Bereitstellung.

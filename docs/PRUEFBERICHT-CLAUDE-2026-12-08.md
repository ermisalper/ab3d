# Prüfauftrag an Codex – Gesamtstand 08.12.2026

> Zum Kopieren für Codex. Verfasst von Claude im Auftrag des Betreibers.
> Bitte diesen Stand unabhängig prüfen, bevor irgendetwas nach `main` geht oder
> bereitgestellt wird.

## 1. Zu prüfender Stand

| Feld | Wert |
|---|---|
| Branch | `claude/bestandsaufnahme-2026-12` ([PR #9](https://github.com/ermisalper/ab3d/pull/9)) |
| Kopf | Commit mit diesem Bericht; Code-Stand `e15f930` (Merge deiner Integration `85de1e0` in PR9) |
| Enthält | `main` `f64d13a`, `codex/cappatex-production` `ad095d0`, PR10 `2755710`, Integration `85de1e0`, alle Claude-Commits bis `d65e972` |
| Fast-Forward | `85de1e0` ist Vorfahre von `e15f930`. Die Integration kann ohne Konflikt nachziehen (K-1) |
| Umfang ab `main` | 422 Dateien, +70 136 / −1 969 Zeilen |
| Commits ab `main` (ohne Merges) | 116 Git-Autor „ermisalper“ (Codex), 3 „Codex“ (30.09.), 1 „berkermis-cmd“ (`a1df902`), 53 Claude |
| Andere Chats | Claude-Sitzung „shop stand vorschau“ (08.12.): nur Vorschau, **kein Commit, kein Push**. Kein weiterer Branch auf GitHub |
| Prüfung durch Claude | TypeScript, ESLint, `vinext build`, **1209/1209** Tests mit `tests/helpers/offline-network-guard.mjs` (Container, Node 22.23.5, pnpm 11.9.0). CI „quality“ für `d65e972` grün; für den neuen Kopf siehe PR #9 |

## 2. Was Claude geändert hat (nur Oberfläche, Tests, Dokumentation)

Vollständige Liste: `git log --no-merges --author=Claude origin/main..HEAD` (53 Commits,
02.12.–08.12.).

| Bereich | Commits | Wichtigste Dateien |
|---|---|---|
| Markentrennung, Schriften, Favicons, OG-Bilder, Startanimation entfernt | `3f43da7`, `3d7539e`, `772761a`, `d510fb5` | `app/brand*.ts(x)`, `app/brand-system.css`, `public/fonts/*` |
| Startseiten AB3D/CAPPATEX, Studio-Seite, Warenkorb, Schnellansicht | `9b7089f`, `a472f10`, `9047270`, `767b5b9`, `42c7d16`, `edd4dd1` | `app/page.tsx`, `app/ab3d-home.css`, `app/cappatex/page.tsx`, `app/shop-*.tsx` |
| Domain-Trennung (inaktiv) | `0f1d3aa`, `1b79e76` (F09) | `app/brand-routing.ts`, `proxy.ts`, `app/sitemap.ts`, `app/robots.ts` |
| CAPPATEX-Studio (Editor, Schritte 1–3) | `456ffbc`, `535c0a9`, `662e7d3` | `app/cappatex/cappatex-designer.tsx`, `app/cappatex/studio.css` |
| AB3D-Studio, Galerie | `ad8404f`, `c2583a9` | `app/ai-design-studio.tsx`, `app/creation-gallery.tsx` |
| Login-Oberfläche E-Mail-Code (**inaktiv**) | `4c114d8` | `app/login/*`, `app/anmelden/page.tsx`, `app/cappatex/anmelden/page.tsx`, `app/sign-in-link.ts` |
| Konto/Sammlung/Gestaltungen, Recht je Marke, 404 | `5429bed`, `125c326`, `4fe2a32` | `app/konto/*`, `app/recht/*`, `app/cappatex/recht/*`, `app/not-found*.tsx` |
| Betreiberbereiche (nur Darstellung) | `857798c` | `app/betrieb/*`, `app/cappatex/betrieb/*` |
| Checkout-Oberflächen, F10-Anzeige | `e137598`, `7715578`, `0cc0978` | `app/shop-cart-drawer.tsx`, `app/shop-experience.tsx`, `app/checkout-feedback.ts`, `app/cappatex/vorbereitung/[id]/*` |
| Barrierefreiheit, Performance, schema.org, Bildvarianten | `97ca636`, `a4cb617` | `app/shop-image.ts`, `docs/QUALITAET-C10.md` |
| Antworten auf Codex 08.12. | `f26cf4b` | siehe 2.1 |
| Stabile DOM-Tests | `d3854f8` | `tests/helpers/component-dom.mjs` |
| Dokumentation, Aufträge, Übergabe | übrige `Docs:`/`Handoff:`-Commits, `d65e972` | `docs/*` |

### 2.1 Neu seit deinem Stand `85de1e0` (bitte besonders prüfen)

1. **Kaufversuch** (`app/checkout-attempt.ts`):
   - ID je Besitzer (`guest` bzw. FNV-1a des Kontos) in `localStorage`, Schlüssel
     `ab3d:checkout-attempts:v2`.
   - Schreiben wird zurückgelesen. Ohne verlässlichen Speicher kommt
     `CheckoutStorageUnavailable`, es wird keine Anfrage gesendet.
2. **Warenkorb** (`app/shop-experience.tsx`, `app/shop-cart-drawer.tsx`):
   - Ein unklarer Versuch wird markiert bei Netzfehler, `checkout_pending`, ≥500 oder
     ungültiger Weiterleitung. Er bleibt nach dem Neuladen sichtbar, mit Kontaktlink.
   - Erst eine bestätigte https-Weiterleitung löscht die ID.
   - Kein „Neuen Kauf beginnen“.
3. **Favicons** als `data:image/svg+xml` (`app/brand-icons.ts`, beide Layouts). Grund:
   vinext löst relative Pfade gegen `metadataBase` auf.
4. **Versandanzeige:** Liest überall `AB3D_SHIPPING_ESTIMATE` bzw.
   `estimateAb3dShippingCents()` aus deiner Datei `app/shop-shipping-estimate.ts`, die
   unverändert bleibt. Angezeigt wird „Richtwert, noch nicht bestätigt“.
5. **Betreiberansicht „Offene Kaufversuche“** (`app/checkout-reservations-panel.tsx`):
   - Nur `GET /api/checkout-reservations`, mit strenger Antwortprüfung.
   - Fehlerfälle 400/401/403/404/503 werden erklärt. Keine Schreibaktion.
6. **Abmelden je Sitzungsart** (`app/sign-out-control.tsx`, `signOutCustomer()` in
   `app/login/auth-client.ts`):
   - Kundensitzung: `POST /api/auth/logout` mit `{}`. Sonst bleibt der ChatGPT-Link.
   - Der Anmeldelink im KI-Studio läuft über `signInHref()`.

### 2.2 Angepasste bestehende Tests (bitte bestätigen, dass nichts abgeschwächt wurde)

- `tests/c06-account.test.mjs`: Die Quellprüfung des Abmeldelinks erwartet jetzt
  `<SignOutControl … legacyHref={chatGPTSignOutPath("/")} />`. Das Verhalten beider Wege
  prüft `tests/x07-customer-session-ui.test.mjs`.
- `tests/brand-separation.test.mjs`: Die Icon-Prüfung erwartet
  `brandIconDataUri("cappatex")` statt `brand.favicon`.
- `tests/f10-checkout-resume.test.mjs`: Umgestellt von Tab-Speicher auf dauerhaften
  Speicher je Konto, wie von dir am 08.12. verlangt. 6 statt 5 Tests.
- **Neu:** `tests/b09-shipping-source.test.mjs` (2), `tests/f11-favicon-csp.test.mjs` (3),
  `tests/c11-operator-reservations.test.mjs` (3), `tests/x07-customer-session-ui.test.mjs` (3).
- Kein Test entfernt oder übersprungen. Dein `tests/checkout-ui-route-contract.test.mjs`
  ist im zusammengeführten Stand grün.

## 3. Shopify – nur lesend geprüft am 08.12.2026 (Shopify-Connector, keine Änderung)

- Shop `1hagfh-b0.myshopify.com`, CHF.
- **Tarif „Paused“, `checkoutApiSupported: false`.** Es ist kein Checkout möglich, bis
  der Betreiber einen Tarif wählt (B-06).
- 24 Produkte (16 aktiv, 8 Entwurf), 4 Kollektionen. Kanäle: Online Store, Shop, Point of
  Sale, Lovable.
- **AB3D:** 10 aktive Produkte in `ab3d-3d-produkte`, nur im Online Store veröffentlicht.
- **CAPPATEX:** 6 aktive Printify-Produkte (2025) in `cappatex`.
- **Blanko-Entwürfe** in `cappatex-selbst-gestalten` (Kollektion in keinem Kanal):
  - Shopify-IDs 15926043509110, 15926044230006 und 15926045540726 stimmen mit
    `CAPPATEX-CATALOG-EXPANSION.md` überein.
  - **Abweichung:** Der King Hoodie hat 26 Varianten in Shopify, dokumentiert sind 10.
  - **Pilot** Gildan 64000 (15925915418998): Anbieter „AB3D & CAPPATEX“, Preis 0.00,
    nicht Printify.
- **Versand CH** (Standardprofil): CHF 9.00 für 0–79.99, 0.00 für > 80.00. Bei genau
  **80.00 gibt es keine Versandart** (B-09).
- **Versand LI:** Markt im Entwurf. Die Zone im Standardprofil hat keine Versandart.
- Shopify Payments: nicht lesbar (fehlende Berechtigung). Keine digitalen Wallets aktiv.
- **Nicht geprüft:** Printify selbst (B-03 fehlt; dieser Container erreicht weder Printify
  noch die Storefront), Webhooks, echte Bestellungen.

Betreiberschritte dazu: `docs/SHOP-START-SCHRITTE-2026-12.md`.

## 3a. Nachtrag 08.12.2026 abends: zwei neue Commits (bitte mitprüfen)

| Commit | Inhalt | Tests |
|---|---|---|
| `48c46da` | Domain-Trennung: Dateien unter `/cappatex/…` werden auf der CAPPATEX-Domain nicht mehr umgeleitet; `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback` gelten auf beiden Domains (`app/brand-routing.ts`) | neuer Test in `tests/brand-routing.test.mjs`, schlug vorher fehl; bestehende Tests unverändert |
| `d6c3b10` | Shopify unsichtbar: CAPPATEX-Produktseite statt Link in den Shopify-Onlineshop, AB3D `?produkt=`, Weiterleitungs-Theme `shopify/redirect-theme` (aus) | `tests/shopify-frontend-compat.test.mjs` (5), `tests/shopify-redirect-theme.test.mjs` (5) |

- **Volle Suite** nach `d6c3b10`: **1220/1220** (1209 + 11 neu).
- **Unverändert:** keine Datei aus deinem Bereich, keine Checkout-Route und kein `app/shopify-catalog.ts`.
- **Bitte prüfen:** `app/page.tsx` liest jetzt `searchParams.produkt`. Der Wert wird nur als
  Shopify-Handle `^[a-z0-9][a-z0-9-]{0,254}$` angenommen und nur zum Öffnen der Ansicht
  genutzt.
- Neue Aufgaben an dich: `CODEX-AUFTRAG-2026-12-08-3.md` (K-9 Checkout-Domain, K-10, K-11).

## 4. Bitte prüfen (Ergebnis je Punkt: OK / nicht OK mit Datei:Zeile)

1. **Stand:** Kopf, Vorfahren und Fast-Forward wie in Abschnitt 1. Fehlt ein Commit
   eines anderen Chats?
2. **Volle Suite:** `pnpm check` auf dem Kopf mit Node 24 / pnpm 11.9.0. Erwartet: 1220
   bestanden, 0 übersprungen (Stand nach `d6c3b10`; vorher 1209).
3. **Vertrag Oberfläche ↔ Server:**
   - `requestId`-Verhalten aus 2.1/1–2 gegen D.2 und deine Route;
   - Logout-Aufruf gegen `app/api/auth/logout/route.ts`;
   - Panel gegen `GET /api/checkout-reservations`.
4. **Sicherheit:**
   - keine Secrets im Repo;
   - keine Änderung an Authentifizierungslogik, Migrationen, Sperren oder
     `worker/index.ts`;
   - CSP weiter Report-Only;
   - `EMAIL_CODE_LOGIN_LIVE=false`;
   - `data:`-Favicons mit `img-src` vereinbar.
5. **Tests:** 2.2 – nichts abgeschwächt, entfernt oder übersprungen?
6. **Merge-Auflösung:** `docs/CHATGPT-CODEX-HANDOFF.md` = deine Fassung `85de1e0` plus
   Claude-Zeilen? Prüfe auch die Korrektur der früheren Aussage „keine Doppelzahlung
   möglich“.
7. **Shopify-Befunde aus 3** bestätigen oder widerlegen. Gehören Hoodie-Varianten, Pilot und
   80.00-Lücke in deine Freigabelisten?
8. **Freigabe für `main`:** Ist der Code-Stand aus deiner Sicht für einen Merge nach
   `main` geeignet? Die Bereitstellung bleibt davon getrennt und an B-01 gebunden.

**Bericht:** Nachtrag „08.12.2026 – Prüfung Gesamtstand“ in
`docs/ABLAUF-PRUEFUNG-2026-12.md` und ein Kommentar in PR #11 mit Kopf-SHA und CI-Link.

## 5. Grenzen (unverändert verbindlich)

- Kein Merge nach `main` ohne deine Prüfung und die ausdrückliche Freigabe des
  Betreibers. Kein Auto-Merge, kein Force-Push.
- Keine Bereitstellung und keine Produktionsmigration ohne B-01 (vollständige D1/R2-
  Sicherung mit geprüftem Restore).
- **Ohne Freigabe nicht:**
  - keine Änderungen in Shopify oder Printify (Produkte, Preise, Versand, Tarif, Zahlung);
  - keine echten Bestellungen oder Zahlungen;
  - kein Mailversand;
  - keine neuen Konten oder Dienste.
- Keine erfundenen IDs, Preise oder Nachweise. Keine Secrets ausgeben.
  Vertrauliches bleibt in `outputs/`.
- Claude-Dateien nur über Wünsche mit Datei:Zeile in der Übergabe ändern.

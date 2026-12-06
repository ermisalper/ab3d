# Auftrag an Codex – 06.12.2026

Neuer Integrationsstand und vollständige Ablaufkontrolle (offline). Verfasst von Claude
im Auftrag des Betreibers. Gemeinsame Regeln: `CLAUDE.md`, `SECURITY.md`,
`docs/CHATGPT-CODEX-HANDOFF.md` (Abschnitt „Regeln der Zusammenarbeit“).

## 1. Ausgangslage (geprüft am 06.12.2026)

| Branch / PR | Kopf | Zustand |
|---|---|---|
| `claude/bestandsaufnahme-2026-12` · [PR #9](https://github.com/ermisalper/ab3d/pull/9) | `f247e2c` | offen, CI „quality“ grün, sauber mergebar auf `codex/cappatex-production` |
| `codex/backend-launch-2026-12` · [PR #10](https://github.com/ermisalper/ab3d/pull/10) (Entwurf) | `3f78aa5` | unverändert seit 02.12., CI grün |
| `codex/integration-review-2026-12` · [PR #11](https://github.com/ermisalper/ab3d/pull/11) (Entwurf → `main`) | `7b5b069` | enthält PR9 nur bis `6d3146e`, PR10 = `3f78aa5` |
| `codex/cappatex-production` (Basis) | `ad095d0` | – |
| `main` | `f64d13a` | – |

Seit `6d3146e` sind in PR #9 elf Claude-Commits dazugekommen (29 Dateien, nur Oberfläche, Tests, Dokumentation):

- `ad8404f`, `c2583a9`: C-04 Teil 1/2, AB3D-Studio-Ablauf, Galerie-Raster und Werkdetail
- `97ca636`: C-10, Barrierefreiheit, Performance und schema.org je Marke (`docs/QUALITAET-C10.md`)
- `edd4dd1`: B-15, AB3D-Startseite zeigt auf dem Handy zuerst ein Standbild (`public/models/ab3d-ribbed-vase-poster.webp`)
- `e137598`: C-08, Checkout-Oberflächen beider Marken:
  - neu `app/checkout-feedback.ts`
  - `app/shop-cart-drawer.tsx`, `app/shop-experience.tsx`
  - `app/cappatex/vorbereitung/[id]/*`
  - `tests/c08-checkout.test.mjs`, `tests/helpers/next-navigation.mjs`
- `3af8f75`: deine 49 Übergabe-Zeilen aus PR #10 `3f78aa5`, wortgleich übernommen
- `aacfe7a`, `e892e9c`, `d150cc3`, `de29cb4`, `f247e2c`: nur Commit-Referenzen in der Übergabe

Claude hat **keine** Backend-, Auth-, DB-, Zahlungs- oder Anbieterdatei geändert. Die Fehlercodes in
`app/api/shopify/checkout/route.ts` und `app/api/cappatex/checkout/route.ts` sind auf `f247e2c` und
`7b5b069` identisch. Ein Probe-Merge von `f247e2c` in `7b5b069` ergab genau **einen** Konflikt:
`docs/CHATGPT-CODEX-HANDOFF.md`. Alle übrigen Dateien lassen sich automatisch zusammenführen. Claudes
Teststand auf `f247e2c` ist `pnpm check` mit 1007/1007 Tests und 0 übersprungen.

## 2. Teil A – Integrationsstand aktualisieren

1. **Branch:** Auf `codex/integration-review-2026-12` einen neuen Merge-Commit mit festen Eingängen
   PR9 = `f247e2c` und PR10 = `3f78aa5` anlegen. Kein Rebase, kein Force-Push, PR #11 bleibt Entwurf.
   Wenn du `7b5b069` eingefroren lassen willst, nimm stattdessen einen neuen Branch
   `codex/integration-review-2026-12-06` und einen neuen Entwurfs-PR. Die Ursprungsbranches
   von PR #9 und PR #10 bleiben unberührt.
2. **Konfliktregel für die Übergabe:**
   - Claudes Fassung ist bereits eine Obermenge deiner PR10-Zeilen.
   - Zusätzlich behalten: die Integrations-Ergänzungen aus `7b5b069`. Das sind die Integrationsprüfung
     vom 03.12., die Entscheidung X-07 / C-06 zu Rechtslinks (`app/legal-links.ts`,
     `ACCOUNT_LEGAL_BRAND`) und „Vor Aktivierung zusätzlich prüfen“ (Abmeldung per POST
     `/api/auth/logout`).
   - Bei Tabellenzeilen gilt der neuere Stand. C-04, C-08 und C-10 sind erledigt (Oberfläche),
     die Teststände kommen aus dem Änderungsprotokoll.
   - Nichts löschen, was nur eine Seite enthält.
3. **Danach prüfen:**
   - `pnpm check` mit Node 24, pnpm 11.9.0 und dem vorhandenen Lockfile: TypeScript, ESLint, genau
     ein Build und die Offline-Tests. Erwartung: 1037 aus `7b5b069` plus Claudes neue
     Tests seit `6d3146e` (dort 991, auf `f247e2c` 1007, also +16), 0 übersprungen. Die genaue Zahl bitte berichten, nicht schätzen.
   - CI auf dem exakten neuen Kopf abwarten und den Link nennen.
4. **Kein Merge** nach `main` oder in die Basis. Kein Auto-Merge.

## 3. Teil B – Alle Abläufe noch einmal kontrollieren

Ziel: Jeder Kauf-, Konto- und Produktionsweg wird von der Kundenaktion bis zum Endzustand im Code
nachverfolgt. Für jeden Schritt wird belegt, ob er durch einen Offline-Test abgedeckt ist. Erlaubt
sind nur Code-Lesen, Offline-Tests, eine lokale D1 (`--local`) und Anbieterantworten, die nur im
Test nachgebildet sind. Keine echten Aufrufe.

Für jeden Ablauf festhalten:

- Einstieg (Seite oder Komponente)
- Route
- Datenbankzustände
- Sperren und Freigaben
- Fehlercodes
- Idempotenz bei Wiederholung
- Was passiert bei Abbruch oder Zurück-Taste
- Vorhandener Test (Datei und Testname)
- Lücke

### B-1 · AB3D-Shopkauf

- **Weg:** Katalog → Variante → Warenkorb → Prüfen → `POST /api/shopify/checkout` →
  `checkout_sessions` → Shopify → `orders/paid`-Webhook → Bestellstatus.
- **Server prüft selbst:**
  - Origin
  - Grösse der Anfrage
  - Varianten und Preise aus dem Shopify-Katalog, nicht aus dem Client
  - Zustimmung (`terms_required`)
- **Höchstmenge:** `MAX_CART_QUANTITY` = 20 in `app/shop-cart-storage.ts` muss zur Grenze im
  Server passen.
- **Weiterleitung:** Nur `https`. Bitte prüfen, ob der Server die Checkout-Domain zusätzlich
  einschränkt. Der Client lehnt seit C-08 `http:` ab.
- **Webhook:**
  - HMAC-Prüfung
  - doppelte Zustellung → genau ein Bestellzustand
  - unbekannte oder fremde Sessions werden abgelehnt
- **Versandregel:** CHF 9, ab CHF 80 kostenlos. Die Regel steht doppelt, in
  `app/shop-experience.tsx` und in `app/api/shopify/checkout/route.ts`. Bitte mit B-09 / X-04
  festlegen, welche Quelle gilt, und vorschlagen, wie der Client sie bekommt. Die Oberfläche
  zeigt nur „Richtwert“; verbindlich ist der Betrag in Shopify.
- **C-08-Gegenprüfung:** Passt jede Antwort der Route zur Zuordnung in
  `app/checkout-feedback.ts`, nach Code **und** Bedeutung?
  - Zuordnung `ab3dCheckoutProblem`:
    - `variant_unavailable` → „Zum Warenkorb“
    - `invalid_item`, `invalid_request`, `invalid_origin` → „Seite neu laden“
    - `invalid_cart`, `request_too_large` → Warenkorb
    - `checkout_failed`, `invalid_checkout_url`, Netzwerk und unlesbare Antwort → erneut versuchen
  - Liefert eine Route einen Code, der eine andere Handlung braucht? Dann bitte als Befund melden.
    Die Datei nicht selbst ändern (siehe Abschnitt 5).

### B-2 · CAPPATEX-Bestellstrecke

- **Weg:** Studio → gespeicherte Gestaltung → Vorbereitung (`CPP-…`, Schnappschuss von Seiten,
  Preis und Profil) → Prüfseite `/cappatex/vorbereitung/[id]` → Anmeldung →
  `POST /api/cappatex/checkout` → Shopify → Webhook → Fulfillment-Datensatz → Printify-**Entwurf**
  → manuelle Produktionsfreigabe.
- **Sperren:** Diese Sperren müssen greifen und dürfen **nicht** gelockert werden:
  - `CAPPATEX_CHECKOUT_ENABLED`
  - Profil-, Versand-, Seitenpreis- und Seitenfreigabe
  - Mehrseiten-Kauf (`multiside_checkout_pending`)
  - `prepared_checkout_required`
  - `account_changed`
- **Abweichung:** Ändern sich Seite, Preis, Bestand oder Datei zwischen Vorbereitung und
  Checkout, muss die Route ablehnen.
- **Zuordnung prüfen:** `cappatexCheckoutAction` setzt fehlende Freigaben auf „Kontakt“, alles
  Unbekannte auf „Stand erneut prüfen“. Ist das je Code richtig?
- **Printify:**
  - Nur Entwurf, kein Veröffentlichen und keine Bestellung ohne Freigabe.
  - Die HTTP-202-Bestätigungslücke ist geschlossen (Regressionen aus PR #10). Prüfen, ob das nach
    dem neuen Merge noch gilt.
- **Rechtslinks:**
  - Shopify-Warenkorbattribute aus `legalCartAttributes("cappatex")`.
  - Prüfseite verlinkt `/cappatex/recht/agb`, `/cappatex/recht/datenschutz` und
    `/cappatex/recht/versand-rueckgabe`.
  - Bitte bestätigen, dass beides dasselbe Ziel ergibt.

### B-3 · Tokenkauf

- **Weg:** `app/konto/token-shop.tsx` → `POST /api/token-purchases/checkout` → Shopify → Webhook
  → Gutschrift.
- **Prüfen:**
  - Sperre `TOKEN_PURCHASES_ENABLED` bleibt wirksam.
  - Gutschrift höchstens einmal, auch bei doppeltem Webhook und bei Rückerstattung oder Storno.
  - Kein Guthaben ohne bestätigte Zahlung.
  - Rechtslinks fest auf AB3D über `ACCOUNT_LEGAL_BRAND`.

### B-4 · AB3D-Fertigung (X-06)

- **Weg:** Anfrage → Angebot → Annahme → Zahlung → Freigabe → QS → Versand.
- **Bitte festhalten:** Welche Schritte gibt es im Code, welche fehlen? Wer darf jeden Übergang
  auslösen (Kunde, Betreiber)? Kann ein Kunde einen Betreiberschritt auslösen?
- Preise kommen nur vom Server.

### B-5 · Anmeldung und Konto

- **Heute:** ChatGPT-Header (`app/chatgpt-auth.ts`).
- **D.4 E-Mail-Code:** Backend vorbereitet, standardmässig aus. `EMAIL_CODE_LOGIN_LIVE=false` in
  `app/sign-in-link.ts` bleibt aus.
- **Prüfen:**
  - Ablauf des Codes
  - Begrenzung der Versuche
  - Sitzungs-Cookie (Flags)
  - Kontozuordnung
  - Wechsel des Kontos während einer CAPPATEX-Vorbereitung → `account_changed`
- **Abmeldung:**
  - `app/konto/page.tsx:24` nutzt noch `chatGPTSignOutPath`.
  - Bitte den Vertrag für POST `/api/auth/logout` bestätigen: Antwort 204, Cookie gelöscht,
    Origin-Prüfung.
  - Claude stellt die Oberfläche erst bei der Freischaltung um. Bis dahin ist das ein offener
    Punkt, kein Fehler.

### B-6 · KI, Uploads und Kosten

- **Für jede KI- und Upload-Route prüfen** (Meshy, Bild-KI, R2-Upload):
  - Anmeldung erforderlich
  - Guthaben zuerst prüfen, dann abbuchen
  - Rückbuchung bei Fehler
  - Notschalter bzw. Kostenlimit
  - Dateityp und -grösse
- In Tests darf es **keinen** echten Aufruf geben. Bitte nachweisen, dass alle Tests mit
  nachgebildeten Antworten laufen.

### B-7 · Galerien

- Veröffentlichung nur mit Zustimmung.
- Standard ist privat.
- Zurückziehen und Löschen sind möglich.
- Moderation durch den Betreiber.
- Keine fremden Entwürfe sichtbar.

### B-8 · Marken, Domains und Rechtsseiten

- `app/brand-routing.ts`: `/recht` ist markenspezifisch (C-06), `brandUrl`, Rewrite auf der
  späteren CAPPATEX-Domain.
- `sitemap` und `robots` je Marke.
- Private Vorschau mit `noindex` und Gast-401-Sperre. Eine private Vorschau ist keine
  Verkaufsfreigabe.

### B-9 · Sicherung, Wiederherstellung und Migrationen

- **X-01:** Backup-Prüfer und lokale Restore-Tests.
- **Migrationen:** `drizzle/0014`–`0018`.
  - Reihenfolge prüfen und ob mehrfaches Ausführen sicher ist.
  - 0016 ohne Spaltentausch (X-02).
  - 0017–0018 sind laut Integrationsprüfung nur lokal getestet.
- Ergebnis: was für eine Produktionsmigration noch fehlt. Nur feststellen, **nicht** ausführen.

### B-10 · Fristen und Nachweise

- Printify-Nachweise laufen am 21.12.2026 um 23:26 UTC ab (X-03). Nur den Stand berichten.
- Erneuern nur mit datierten, vollständigen Nachweisen und nach Freigabe des Betreibers.

### B-11 · Sicherheitsquerschnitt

- Origin- bzw. CSRF-Prüfung bei allen schreibenden Routen.
- Sicherheits-Header.
- Keine Secrets im Repo: Suche nach Mustern, **ohne Werte auszugeben**.
- `.env.local` und `outputs/` sind nicht versioniert.
- Fehlerantworten verraten keine internen Details.

## 4. Bericht

Ergebnis in `docs/ABLAUF-PRUEFUNG-2026-12.md` auf dem Integrationsbranch, dazu ein kurzer
Eintrag in der Übergabe (Abschnitt C und Änderungsprotokoll) und ein Kommentar in PR #11.

- **Je Ablauf eine Tabelle** mit den Spalten Schritt · Code-Stelle (Datei:Zeile) ·
  Offline-Test (Datei/Testname oder „fehlt“) · Ergebnis (ok / Befund / nicht prüfbar) · Prüfart.
- **Prüfarten getrennt angeben:**
  - Code gelesen
  - Offline-Test
  - lokale DB
  - Anbieter (nur nachgebildet)
  - Browser
- Bestandene Offline-Tests sind **keine** Live-Abnahme.
- **Je Befund angeben:**
  - Priorität P0 / P1 / P2
  - Datei:Zeile
  - Offline-Reproduktion
  - Vorschlag
  - Zuständig (Codex / Claude / Betreiber)
- Neue Offline-Tests für gefundene Lücken sind willkommen, im Codex-Bereich. Bestehende Tests
  nicht entfernen, überspringen oder abschwächen.
- **Am Ende eine Liste**, was vor einer Verkaufsfreigabe noch fehlt, getrennt nach Code,
  Betreiber und Anbieter.

## 5. Grenzen (verbindlich)

- **Nicht ohne separate Freigabe des Betreibers:**
  - keine echten Zahlungen, Bestellungen oder Druckaufträge
  - keine kostenpflichtigen KI-Aufrufe
  - kein Mailversand
  - keine neuen Konten oder Dienste
  - keine Änderungen an Tarifen, Schlüsseln oder Token-Guthaben
- Keine Produktionsmigration und keine Bereitstellung ohne nachgewiesene vollständige Sicherung
  mit Restoreweg.
- Verkaufs-, Tokenkauf-, Fulfillment-, Produktions- und Zugriffssperren bleiben, wie sie sind.
  Keine Umgehung von Browser-, Konto- oder Anbietersperren.
- Keine Secrets ausgeben, kopieren oder committen.
- Keine erfundenen IDs, Preise, Versandkosten, Verfügbarkeiten, Betreiberangaben oder
  Prüfnachweise.
- **Claude-Dateien nicht ändern**, ausser die Merge-Auflösung verlangt es:
  - UI und CSS
  - `app/checkout-feedback.ts`, `app/shop-cart-drawer.tsx`, `app/shop-experience.tsx`
  - `app/cappatex/vorbereitung/[id]/*`, Login-Oberflächen, `app/sign-in-link.ts`
  - Befunde dazu als Datei:Zeile in die Übergabe schreiben, Claude setzt sie um.
- Kein Merge nach `main`, kein Auto-Merge, kein Force-Push.

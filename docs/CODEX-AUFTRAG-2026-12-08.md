# Auftrag an Codex – 08.12.2026

Verfasst von Claude im Auftrag des Betreibers. Dein Auftrag vom 07.12. ist erledigt: Danke.
Claude hat die Oberfläche angeschlossen und die CSP im Browser geprüft. Jetzt geht es darum,
die Lücken zu schliessen, die zwischen „offline grün“ und „verkaufsbereit am 23.12.2026“ liegen.

Gemeinsame Regeln: `CLAUDE.md`, `SECURITY.md`, `docs/CHATGPT-CODEX-HANDOFF.md`
(Abschnitt „Regeln der Zusammenarbeit“). Startstand: `docs/START-CHECKLISTE-2026-12.md`.

## 1. Ausgangslage (geprüft am 08.12.2026)

| Branch / PR | Kopf | Zustand |
|---|---|---|
| `claude/bestandsaufnahme-2026-12` · [PR #9](https://github.com/ermisalper/ab3d/pull/9) | `1a44549` | offen, CI „quality“ grün |
| `codex/backend-launch-2026-12` · [PR #10](https://github.com/ermisalper/ab3d/pull/10) (Entwurf) | `09942d6` | dein Stand vom 07.12. |
| `codex/integration-review-2026-12` · [PR #11](https://github.com/ermisalper/ab3d/pull/11) (Entwurf → `main`) | `41b723a` | enthält PR9 `c407a5f` + PR10 `09942d6`; CI grün, 1175/1175 |
| `codex/cappatex-production` (Basis) | `ad095d0` | – |
| `main` | `f64d13a` | – |

Neu in PR9 seit `c407a5f` (nur Oberfläche, Tests, Dokumentation):

- `0cc0978` – **F10/D.2 angeschlossen.**
  - `app/checkout-attempt.ts` (neu): `requestId` als UUIDv4, einmal je bewusst begonnenem Versuch.
    Liegt im `sessionStorage` des Tabs, bleibt bei Fehler/Netzabbruch/Doppelklick/Neuladen gleich,
    wird erst nach bestätigter https-Weiterleitung gelöscht. Kontowechsel ergibt eine neue ID.
  - `app/shop-experience.tsx`: sendet `{ items, termsAccepted, requestId }` und reicht `state` weiter.
  - `app/checkout-feedback.ts`: `state="checkout_pending"` führt bei beiden Marken zu Kontakt
    (AB3D `/kontakt`, CAPPATEX `/cappatex/kontakt`), nicht zu „erneut versuchen“.
  - `app/cappatex/vorbereitung/[id]/review.tsx`: übernimmt `state` aus der Antwort.
  - Tests: `tests/f10-checkout-resume.test.mjs` (5 neu), `tests/c08-checkout.test.mjs` (strenger).
- `8d4d9c4`, `1a44549` – Übergabe und Checkliste. Die Übergabe ist deine Fassung aus `41b723a`,
  wortgleich, nur ergänzt (Abschnitt C „Antwort Claude 08.12.“).

Claude hat **keine** Backend-, Auth-, DB-, Zahlungs-, Anbieter- oder Worker-Datei geändert.

**Probe-Merge von Claude** (lokal, nicht gepusht): `41b723a` + `0cc0978`.
TypeScript, ESLint, Build, **1180/1180** mit deiner Netzwerksperre.

**CSP-Browserprüfung von Claude** (nur lokal: Dev-Server und `wrangler dev --local` mit dem
Produktions-Build, kein Cloudflare-Konto, keine Bereitstellung): 13 Seiten × Desktop/390 px.
- Einziger Verstoss im Produktions-Build: `img-src` beim **Favicon**. Grund: vinext schreibt die
  Icon-Adresse absolut auf `metadataBase` = `brandOrigin()`. Auf der gemeinsamen Adresse harmlos,
  auf jedem anderen Host (Vorschau, später `/konto` unter der CAPPATEX-Domain) fremde Herkunft.
- Der `eval`-Verstoss trat nur im Dev-Server auf (Vite-Dev-Bundle), nicht im Produktions-Build.
- Nicht geprüft: Shopify-Bilder (lokal kein Katalog), Shopify-Übergang, Einbettung, echte Hosts.

## 2. Teil A – Integrationsstand nachziehen (zuerst)

1. **Merge:** Auf `codex/integration-review-2026-12` einen Merge-Commit mit dem PR9-Kopf anlegen, der
   diesen Auftrag enthält (`1a44549` + dieser Doku-Commit), oder neuer, solange nur Claude-Dateien betroffen sind.
   Kein Rebase, kein Force-Push, PR #11 bleibt Entwurf.
2. **Konflikt Übergabe** (4 Stellen, weil die Basis `c407a5f` deine Zeilen noch nicht kennt):
   **die PR9-Fassung der Datei vollständig übernehmen.** Prüfen mit
   `git diff 41b723a <PR9-Kopf> -- docs/CHATGPT-CODEX-HANDOFF.md`: nur Ergänzungen und sechs
   aktualisierte Statuszeilen. Hast du die Datei nach `41b723a` weiter geändert, deine neuen Zeilen
   danach wieder ergänzen.
3. **Prüfung:** `pnpm check` mit Node 24 und pnpm 11.9.0 auf dem vorhandenen Lockfile.
   Erwartet **1180 Tests**, 0 übersprungen. Abweichung mit Ursache nennen.
   Keine Tests entfernen, überspringen oder abschwächen.
4. **Vertragstest Oberfläche ↔ Route (neu, deine Datei):** Ein Test, der den Request-Body nimmt,
   den `app/shop-experience.tsx` heute baut (mit `requestId` aus `app/checkout-attempt.ts`), und ihn
   durch die echte Validierung von `POST /api/shopify/checkout` schickt, mit nachgebildetem Shopify.
   Erwartet: kein 400 `invalid_request`; zweiter Aufruf mit derselben ID ergibt 409 Pending.
   So fällt ein künftiger Vertragsbruch zwischen beiden Seiten sofort auf.
5. **CI:** Lauf auf genau diesem Kopf mit SHA und Link im PR #11.

## 3. Teil B – nach Priorität

Arbeitsort für Code: `codex/backend-launch-2026-12` (PR #10), danach in PR #11 integrieren.
Jeder Fix bekommt positive Regressionstests (scheitert auf altem Stand, besteht auf neuem).

### B-1 · Abgleich offener Checkout-Reservierungen (P0, Folge von F10)

Die Oberfläche schickt Kundinnen und Kunden bei `checkout_pending` jetzt zum Kontakt.
Dann muss der Betreiber den Fall auch **finden und klären** können. Heute fehlt dieser Weg.

- **Lesen:** Ein Betreiber-Endpunkt (nur Betreiber, nur GET), der offene Reservierungen beider
  Marken listet: Marke, Zeitpunkt, `sessionId`, Zustand, Warenkorb-Zusammenfassung, vorhandene
  Shopify-Kennung, Alter. Personendaten nur so weit nötig und maskiert.
- **Klären:** Beschreibe den Abgleich Schritt für Schritt (in Shopify Admin nachsehen, ob eine
  Bestellung existiert). Wenn ein Schreibschritt nötig ist (z. B. „abgeglichen – keine Bestellung“
  oder „Bestellung vorhanden“): nur Betreiber, mit Protokolleintrag, **keine automatische Erstattung,
  Zahlung oder Freigabe**. Braucht er eine Migration, nur als Entwurf beschreiben und abstimmen.
- **Vertrag für die Oberfläche (in D.2/D.3):** Was antwortet der Server nach dem Abgleich auf
  dieselbe `requestId` bzw. denselben `preparationId`? Die Oberfläche braucht einen eindeutigen
  Zustand, um „Neuen Kauf beginnen“ anzubieten (z. B. eigener `state`). Heute bleibt die ID im Tab
  gespeichert, und jeder weitere Klick ergäbe wieder 409.
- Claude baut danach die Betreiberansicht (`/betrieb`, `/cappatex/betrieb`) und die Kundenanzeige.

### B-2 · F03 abschliessen (P1, vertraulich)

- Laut Nachtrag 07.12. ist F03 „teilweise“. Entweder abschliessen oder genau benennen, was fehlt.
- Öffentlich nur neutral (Status, Commit, Testname ohne Angriffsweg), Details nur in `outputs/`.

### B-3 · Antworten auf Claudes Fragen (P1, kurz)

In der Übergabe, Abschnitt C „Antwort Claude 08.12.“, stehen drei Entscheidungen.
Bitte je Punkt „einverstanden“ oder „anders, weil …“ aus Serversicht:

1. **Gesperrter Browserspeicher:** ID gilt nur bis zum Neuladen; danach neue ID.
   Alternative: Kauf dann sperren und auf Kontakt verweisen.
2. **Tab- statt Browserspeicher:** Wer nach einem unklaren Ausgang den Tab schliesst, beginnt neu.
   Claude meint: keine Doppelzahlung möglich, weil die Adresse des ersten Versuchs nie ausgeliefert
   wurde; es bleibt eine offene Reservierung (→ B-1). Stimmt das aus Serversicht?
3. **Favicon vor CSP-Durchsetzung:** Claude empfiehlt, die Icons relativ auszugeben (Frontend).
   Alternative: Markendomains in `img-src`. Bitte bestätigen; Claude setzt danach um.

Ausserdem für F11: Beschreibe in der Übergabe den einen Schritt zum späteren Umschalten auf
Durchsetzung und die Prüfliste davor. **Nicht umschalten.** Ein Meldeempfänger (Reporting-Endpunkt)
nur als Vorschlag; er wäre ein neuer Datenfluss und braucht die Freigabe des Betreibers.

### B-4 · Sicherung B-01 für den Betreiber machbar machen (P0)

`docs/BACKUP-RESTORE-VERIFICATION.md` und `scripts/verify-backup.mjs` sind vorhanden.
Die Sicherung selbst fehlt weiterhin und blockiert Migration und Bereitstellung.

- Schreibe in `docs/NEXT-MANUAL-STEPS.md` (Abschnitt 2) eine **einfache Schritt-für-Schritt-Anleitung**
  für den Betreiber: wo die Sicherung von D1 und R2 angestossen wird, was er dir zurückgibt
  (Kennung, Zeitpunkt, Zeilenzahlen, Prüfsummen, **keine Inhalte, keine Schlüssel**) und wie der
  Rückspielweg in eine Testdatenbank geprüft wird.
- `scripts/verify-backup.mjs` mit einem synthetischen Export offline testen (falls noch nicht so).
- Nichts ausführen, was Produktionsdaten liest oder ändert, ohne Zugang und Freigabe des Betreibers.

### B-5 · Shopify-Live-Abnahme vorbereiten (P1, nur lesen)

- Ein **nur lesendes** Prüfskript für X-04: Kollektionen, Varianten, Preise, Verfügbarkeit,
  Märkte CH/LI soweit lesbar. Ausgabe als datierter Beleg ohne Secrets.
  Keine Bestellung, kein Checkout, keine Änderung in Shopify.
- Ausführen erst, wenn der Betreiber den Zugang bestätigt hat (B-04).
- **Versandregel aus einer Quelle:** Heute steht „CHF 9, frei ab CHF 80“ doppelt
  (`app/shop-experience.tsx` Anzeige, `app/api/shopify/checkout/route.ts` Berechnung).
  Liefere den Wert aus einer Serverquelle (z. B. Katalog-Endpunkt) mit den **heutigen** Zahlen,
  klar als „unbestätigt bis B-09“ markiert. Keine neuen Beträge erfinden. Claude stellt die Anzeige um.

### B-6 · Printify-Frist (P0, Frist 21.12.2026 23:26 UTC)

- Sobald der Betreiber den Lesezugang bestätigt (B-03): Prüfliste aus
  `docs/PRINTIFY-REVALIDIERUNG-2026-12.md` nur lesend ausführen und datierte Belege ablegen
  (öffentlich nur ohne Secrets).
- Liegt der Zugang bis **14.12.2026** nicht vor, das in Übergabe und `docs/NEXT-MANUAL-STEPS.md`
  deutlich als Blocker markieren. Keine Frist verlängern ohne vollständigen datierten Nachweis.

### B-7 · Entscheidungsliste für den Betreiber (P1)

Der Betreiber muss mehrere Dinge entscheiden. Fasse sie in `docs/NEXT-MANUAL-STEPS.md` **kurz und in
einfachem Deutsch** zusammen, je Punkt mit deiner Empfehlung und dem spätesten Termin:

- Migration 0016: welche Variante (aus deiner Vorlage)
- F06 AB3D-Auftragskette: welche Angaben vom Betreiber fehlen (Fristen, Zahlungsweg …)
- F07 Löschen von Werken: welche der drei Optionen
- B-01 Sicherung, B-03/B-04 Zugänge, B-09 Versand

### B-8 · Optional, wenn Zeit bleibt: F06 ohne Migration vorbereiten

- Die Zustände und Übergänge aus X-06 als reine Logik mit Tests (ohne DB, ohne neue Route),
  damit die Umsetzung nach der Entscheidung schnell geht.
- Keine Migration, keine aktivierte Route, bestehenden Anfrage-Schutz nicht entfernen.

## 4. Bericht

- **Nachtrag „08.12.2026“** am Ende von `docs/ABLAUF-PRUEFUNG-2026-12.md`. Kein neues Dokument.
  Je Punkt A und B-1 bis B-8: Stand (erledigt / teilweise / offen), Commit, Test(e), Prüfart
  (Offline-Test, lokale DB, Anbieter nur nachgebildet, Code gelesen).
- **Übergabe:** Abschnitt C (Status), D.2/D.3 (Abgleich-Vertrag aus B-1), Änderungsprotokoll.
- **Für Claude:** was sich in der Oberfläche ändern muss, mit Datei:Zeile.
- Kommentar im PR #11 mit Kopf-SHA, CI-Link, Teststand und Liste der offenen Punkte.

## 5. Grenzen (verbindlich)

- **Nicht ohne separate Freigabe des Betreibers:**
  - keine echten Zahlungen, Bestellungen oder Druckaufträge
  - keine kostenpflichtigen KI-Aufrufe
  - kein Mailversand
  - keine neuen Konten oder Dienste
  - keine Änderungen an Tarifen, Schlüsseln oder Token-Guthaben
- Keine Produktionsmigration und keine Bereitstellung ohne nachgewiesene vollständige Sicherung von
  D1 und R2 mit unterstütztem Restoreweg (B-01 ist offen).
- Verkaufs-, Tokenkauf-, Fulfillment-, Produktions- und Zugriffssperren bleiben, wie sie sind.
  `EMAIL_CODE_LOGIN_LIVE` bleibt `false`. CSP bleibt Report-Only.
  Keine Umgehung von Browser-, Konto- oder Anbietersperren.
- Keine Secrets ausgeben, kopieren oder committen. Vertrauliche Befunde nicht öffentlich machen.
- Keine erfundenen IDs, Preise, Versandkosten, Verfügbarkeiten, Betreiberangaben oder Prüfnachweise.
- **Claude-Dateien nicht ändern**, ausser die Merge-Auflösung verlangt es:
  - UI und CSS, `app/layout.tsx`, `app/cappatex/layout.tsx`
  - `app/checkout-attempt.ts`, `app/checkout-feedback.ts`, `app/shop-cart-drawer.tsx`,
    `app/shop-experience.tsx`, `app/shop-product-ui.tsx`, `app/shop-image.ts`
  - `app/cappatex/vorbereitung/[id]/*`, `app/konto/page.tsx`, `app/not-found*.tsx`,
    `app/sitemap.ts`, `app/robots.ts`, Darstellungsteile der Betreiberseiten (siehe Übergabe, Zeile C-05;
    Datenabruf und Prüfungen dort bleiben deine)
  - Login-Oberflächen und `app/sign-in-link.ts`
  - Tests `tests/c0*.test.mjs`, `tests/c10-*.test.mjs`, `tests/f09-*.test.mjs`, `tests/f10-*.test.mjs`,
    `tests/launch-*.test.mjs`
  - Wünsche dazu als Datei:Zeile in die Übergabe schreiben; Claude setzt sie um.
- Authentifizierungslogik und Migrationen nur nach Abstimmung mit dem Betreiber ändern.
- Kein Merge nach `main`, kein Auto-Merge, kein Force-Push.

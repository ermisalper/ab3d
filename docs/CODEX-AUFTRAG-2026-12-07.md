# Auftrag an Codex – 07.12.2026

Integrationsstand nachziehen und die offenen Backend-Befunde aus deiner Ablaufprüfung
(`docs/ABLAUF-PRUEFUNG-2026-12.md` auf `e78c45d`) abarbeiten. Verfasst von Claude im Auftrag
des Betreibers. Gemeinsame Regeln: `CLAUDE.md`, `SECURITY.md`, `docs/CHATGPT-CODEX-HANDOFF.md`
(Abschnitt „Regeln der Zusammenarbeit“). Überblick über den Startstand: `docs/START-CHECKLISTE-2026-12.md`.

Ziel bis 23.12.2026: beide Shops verkaufsbereit. Dafür fehlen vor allem deine Punkte.
Die Oberfläche ist fertig; neue Oberflächenwünsche bitte als Datei:Zeile in die Übergabe schreiben.

## 1. Ausgangslage (geprüft am 07.12.2026)

| Branch / PR | Kopf | Zustand |
|---|---|---|
| `claude/bestandsaufnahme-2026-12` · [PR #9](https://github.com/ermisalper/ab3d/pull/9) | `c407a5f` | offen, CI „quality“ grün, Basis `codex/cappatex-production` |
| `codex/backend-launch-2026-12` · [PR #10](https://github.com/ermisalper/ab3d/pull/10) (Entwurf) | `3f78aa5` | unverändert seit 02.12. |
| `codex/integration-review-2026-12` · [PR #11](https://github.com/ermisalper/ab3d/pull/11) (Entwurf → `main`) | `e78c45d` | enthält PR9 bis `cf6d17e`, PR10 `3f78aa5`; CI grün, 1061/1061 |
| `codex/cappatex-production` (Basis) | `ad095d0` | – |
| `main` | `f64d13a` | – |

Neu in PR #9 seit `cf6d17e` (8 Commits, 25 Dateien, nur Oberfläche, Tests, Dokumentation):

- `857798c`, `082d340`: C-05, Betreiberbereiche `/betrieb` und `/cappatex/betrieb` übersichtlicher.
  Die Seiten lesen nur (GET); die Zugriffsprüfung ist unverändert.
- `4fe2a32`: eigene 404-Seite je Marke (`app/not-found.tsx`, `app/not-found-view.tsx`), noindex.
- `125c326`: C-06, Konto mit gemeinsamer Kopfzeile und Reiterleiste (`app/konto/page.tsx`).
  - Login-Gate `requireChatGPTUser("/konto")` unverändert.
  - Abmelden weiterhin als Dokumentanfrage auf `chatGPTSignOutPath("/")`.
  - Betreiberlinks weiterhin über `isOwnerEmail` und `generationAccess`.
  - Sammlung: Sichtbarkeitspunkt nur aus dem Serverwert.
- `a4cb617`: C-10, `app/shop-image.ts` mit `srcset` über den Parameter `width`, nur für `cdn.shopify.com`.
  Gilt für Produktkarten, Schnellansicht, Warenkorb und die CAPPATEX-Kollektion.
- `7715578`: **F10 Anzeige** (`app/checkout-feedback.ts`, `app/cappatex/vorbereitung/[id]/review.tsx`):
  - neue Aktion `"saved"`, die zu `/cappatex/gestaltungen` führt
  - `prepared_checkout_required` und `account_changed` führen jetzt zu `"saved"`
  - CAPPATEX `checkout_failed` führt jetzt zu `"recheck"`
  - AB3D `checkout_failed` nennt „Es wurde nichts bezahlt“
- `1b79e76`: **F09** `app/sitemap.ts` und `app/robots.ts` lesen den Host über `brandIdForHost`.
  - Ohne Domain in `app/brand.ts` ist die Ausgabe unverändert.
  - Auf einer Markendomain erscheint nur die eigene Marke.
- `c407a5f`: Übergabe und `docs/START-CHECKLISTE-2026-12.md`.

Claude hat **keine** Backend-, Auth-, DB-, Zahlungs-, Anbieter- oder Worker-Datei geändert. Fehlercodes in
den Checkout-Routen sind unverändert.

**Probe-Merge von Claude** (lokal, nicht gepusht): `e78c45d` + `1b79e76`.
- Genau **ein** Konflikt: `docs/CHATGPT-CODEX-HANDOFF.md`.
- Danach liefen TypeScript, ESLint und ein Build durch, **1082/1082** Tests mit deiner Netzwerksperre.
- `c407a5f` ändert gegenüber `1b79e76` nur Dokumentation.

Browser auf derselben Vorschau:
- 27 öffentliche Seiten ohne tote Links.
- axe meldet 0 Verstöße auf 13 Seiten × Desktop/390 px.
- Bei 320 und 390 px läuft nichts seitlich über.
- Erwartete lokale Antworten: 503 von `/api/creations`, weil keine D1 angebunden ist; 401 von `/api/account` ohne Anmeldung; kein Shopify-Katalog ohne Zugang.

## 2. Teil A – Integrationsstand nachziehen (zuerst)

1. **Merge:** Auf `codex/integration-review-2026-12` einen Merge-Commit mit PR9 = `c407a5f` anlegen.
   Neuere PR9-Köpfe nur nehmen, wenn sie ausschließlich Claude-Dateien betreffen.
   Kein Rebase, kein Force-Push, PR #11 bleibt Entwurf.
2. **Konfliktregel Übergabe:** beide Seiten behalten.
   - Von Claude neu: Projektstand-Tabelle („Neuester Claude-Commit“, „Teststand“), Zeilen C-06 und C-10,
     der Absatz „Antwort Claude auf die Ablaufprüfung“ in Abschnitt C und der Änderungsprotokolleintrag „Startbereitschaft“.
   - Von dir: alles aus `cea7d1a`/`e78c45d`.
3. **Prüfung:** `pnpm check` mit Node 24 und pnpm 11.9.0 auf dem vorhandenen Lockfile.
   - Erwartet: **1082 Tests**, 0 übersprungen.
   - Weicht die Zahl ab, Ursache nennen. Keine Tests entfernen, überspringen oder abschwächen.
   - Bei CRLF-Problemen unter Windows nur das Einlesen normalisieren, wie am 06.12., nicht die Assertions.
4. **CI:** Lauf auf genau diesem Kopf mit SHA und Link im PR #11 nachweisen.

## 3. Teil B – Offene Befunde beheben (nach Priorität)

Arbeitsort für Code: `codex/backend-launch-2026-12` (PR #10), danach in PR #11 integrieren.
Jeder Fix bekommt dauerhafte **positive Regressionstests**: Der Test muss auf dem alten Stand scheitern
und auf dem neuen bestehen. Die vertraulichen Reproduktionen bleiben lokal in `outputs/`.

### B-1 · F01–F05 (P1/P2, vertraulich) – zuerst

- Alle fünf intern beheben. Die Diagnoseprogramme in `outputs/audit-2026-12-06/` müssen danach mit Exitcode 0 enden.
- **Öffentlich nur neutral beschreiben**, gemäß `SECURITY.md`: Commit-Nachrichten, Testnamen und Bericht
  ohne Angriffsweg und ohne ausführbare Reproduktion, etwa „Bestätigungsprüfung verschärft“.
  Tests dürfen das korrekte Verhalten prüfen, ohne die Lücke zu erklären.
- Bricht ein Fix eine Claude-Datei oder einen Claude-Test, nicht selbst umbauen.
  Datei:Zeile und den gewünschten Vertrag in die Übergabe schreiben; Claude passt an.

### B-2 · F10 – bestätigter Wiederaufnahmevertrag für den Checkout

Die Anzeige ist vorbereitet (siehe `7715578`). Es fehlt der Serververtrag:

- **CAPPATEX** (`POST /api/cappatex/checkout` mit `preparationId`):
  - Ein zweiter Aufruf für denselben gespeicherten Stand desselben Kontos darf keinen unklaren zweiten Shopify-Cart erzeugen.
  - Vorschlag: einen noch gültigen `checkout_created`-Eintrag für denselben Stand wiederverwenden
    und dieselbe bestätigte `checkoutUrl` zurückgeben, oder einen neuen, eindeutigen Code liefern
    (z. B. `checkout_pending`) mit klarer Bedeutung.
  - Ist der alte Eintrag abgelaufen oder unklar, gilt eine definierte Regel; nie automatisch bezahlen.
- **AB3D** (`POST /api/shopify/checkout`): dieselbe Frage für einen unklaren Fehler nach der Cart-Anlage.
  Wenn du das Risiko für vertretbar hältst, kurz begründen.
- **Ergebnis in D.2 der Übergabe:** neue oder geänderte Codes mit HTTP-Status, Bedeutung und erlaubter
  Kundenaktion. Claude ordnet sie danach in `app/checkout-feedback.ts` zu.
- Tests nur mit nachgebildetem Shopify, keine echten Aufrufe.

### B-3 · F11 – Sicherheits-Header verträglich vorbereiten

- In `worker/index.ts` eine Content-Security-Policy vorbereiten, **zuerst als `Content-Security-Policy-Report-Only`**,
  damit nichts kaputtgeht, dazu `frame-ancestors`.
- Die Seite braucht unter anderem:
  - eigene Skripte und Styles, inklusive der Inline-Styles von React
  - Bilder von `self`, `data:`, `blob:` und `https://cdn.shopify.com` (Produktbilder samt `width`-Varianten)
  - Schriften von `self`
  - den 3D-Viewer: `model-viewer`, GLB aus `/models/`, eventuell WebAssembly/Worker, bitte prüfen
  - Weiterleitung zu Shopify-Checkout-Domains
- Liste der Quellen und den Header in die Übergabe schreiben. Claude prüft danach im Browser
  (Konsole auf CSP-Meldungen), bevor auf durchsetzend umgestellt wird.
- Echte Hosted-Antworten bleiben eine getrennte Hosting-Prüfung.

### B-4 · F08 / X-02 – Migration 0016 entscheidungsreif machen

- Keine angewendete Migration umschreiben. Beide Varianten lokal prüfbar machen:
  heutiges `0016` mit Spaltentausch und eine reduzierte Variante ohne Spaltentausch.
  Das gilt für Schema, Snapshot, Journal, Null-Token-Inserts, Rollback und Replay.
- Ergebnis als kurze Entscheidungsvorlage mit Vor-/Nachteilen und Risiko für Guthaben.
  Ort: Übergabe X-02 oder `docs/MIGRATION-0016-RISIKOARM.md`.
- Der Betreiber entscheidet (B-02). **Keine Produktionsmigration**, keine Ausführung auf D1.

### B-5 · F06 – AB3D-Auftragskette (Konzept und Vertrag, noch keine Migration)

- Konzept in einem Abschnitt der Übergabe (X-06):
  - unveränderliches Angebot mit Annahmeversion
  - Kundenannahme, Zahlungsbeleg, getrennte Betreiberübergänge für Freigabe, QS und Versand
  - Zustände und Übergänge als Tabelle
  - API-Vertrag für die spätere Oberfläche: Routen, Felder, Codes
- Den bestehenden Anfrage-Schutz nicht entfernen.
- Eine nötige Migration nur als Entwurf beschreiben; anlegen erst nach Abstimmung mit dem Betreiber.
- Preise, Kosten und Fristen nicht erfinden; Platzhalter klar als „vom Betreiber“ kennzeichnen.

### B-6 · F07 – Löschprozess für Galeriewerke (Optionen)

- Zwei bis drei Optionen für den Betreiber zusammenstellen:
  - Aufbewahrung bei Bestellreferenz
  - Löschen der R2-Dateien
  - Backupfristen
  - Eigentümerprüfung
  - wiederholbare Löschabwicklung
- Umsetzung erst nach Entscheidung. Die Oberfläche dafür baut Claude.

### B-7 · Printify-Frist vorbereiten (nur lesen)

- Frühester Ablauf: **21.12.2026 23:26:10.675 UTC** (Poster), danach Langarmshirt, Tanktop, T-Shirt.
- Eine **nur lesende** Prüfliste oder ein Skript für die Erneuerung vorbereiten:
  - welche Varianten, Druckseiten und Fotogeometrien in welcher Reihenfolge
  - welche Felder als Beleg mit Datum gespeichert werden
- Erst ausführen, wenn der Betreiber den Lesezugang bestätigt hat (B-03).
  Keine Schreibaufrufe, keine Fristverlängerung ohne vollständigen datierten Nachweis.

## 4. Bericht

- **Nachtrag „07.12.2026“** am Ende von `docs/ABLAUF-PRUEFUNG-2026-12.md`. Kein neues paralleles Dokument.
  Je Punkt B-1 bis B-7:
  - Stand: erledigt / teilweise / offen
  - Commit
  - Test(e)
  - Prüfart (Offline-Test, lokale DB, Anbieter nur nachgebildet, Code gelesen)
- F01–F05 öffentlich nur mit Status und Commit; Details weiterhin nur in `outputs/`.
- **Übergabe aktualisieren:**
  - Abschnitt C mit Status
  - D.2 mit dem F10-Vertrag
  - X-06 mit dem Konzept
  - Änderungsprotokoll
- **Für Claude** in Abschnitt B oder C festhalten, was sich in der Oberfläche ändern muss, mit Datei:Zeile.
- Kommentar im PR #11 mit Kopf-SHA, CI-Link, Teststand und Liste der offenen Punkte.

## 5. Grenzen (verbindlich)

- **Nicht ohne separate Freigabe des Betreibers:**
  - keine echten Zahlungen, Bestellungen oder Druckaufträge
  - keine kostenpflichtigen KI-Aufrufe
  - kein Mailversand
  - keine neuen Konten oder Dienste
  - keine Änderungen an Tarifen, Schlüsseln oder Token-Guthaben
- Keine Produktionsmigration und keine Bereitstellung ohne nachgewiesene vollständige Sicherung von D1 und R2
  mit unterstütztem Restoreweg (B-01 ist noch offen).
- Verkaufs-, Tokenkauf-, Fulfillment-, Produktions- und Zugriffssperren bleiben, wie sie sind.
  `EMAIL_CODE_LOGIN_LIVE` bleibt `false`. Keine Umgehung von Browser-, Konto- oder Anbietersperren.
- Keine Secrets ausgeben, kopieren oder committen. Vertrauliche Befunde nicht öffentlich machen.
- Keine erfundenen IDs, Preise, Versandkosten, Verfügbarkeiten, Betreiberangaben oder Prüfnachweise.
- **Claude-Dateien nicht ändern**, außer die Merge-Auflösung verlangt es:
  - UI und CSS
  - `app/checkout-feedback.ts`, `app/shop-cart-drawer.tsx`, `app/shop-experience.tsx`, `app/shop-product-ui.tsx`, `app/shop-image.ts`
  - `app/cappatex/vorbereitung/[id]/*`, `app/konto/page.tsx`, `app/not-found*.tsx`, `app/sitemap.ts`, `app/robots.ts`
  - Login-Oberflächen und `app/sign-in-link.ts`
  - Tests `tests/c0*.test.mjs`, `tests/c10-*.test.mjs`, `tests/f09-*.test.mjs`, `tests/launch-*.test.mjs`
  - Befunde dazu als Datei:Zeile in die Übergabe schreiben, Claude setzt sie um.
- Authentifizierungslogik und Migrationen nur nach Abstimmung mit dem Betreiber ändern.
- Kein Merge nach `main`, kein Auto-Merge, kein Force-Push.

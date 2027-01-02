# CAPPATEX auf eigenem Cloudflare-Konto

Stand 29.12.2026. Berk hat am 29.12.2026 entschieden, den Start auf einem eigenen Cloudflare-Konto **zu planen** (Weg C in
[CAPPATEX-START-ARCHITEKTUR.md](CAPPATEX-START-ARCHITEKTUR.md)). Nicht freigegeben sind Konto, Kosten, Domain, Bereitstellung und
Verkauf. Die bestehende Site und ihre Daten bleiben unangetastet.

## Was schon passt

| Prüfung vom 29.12.2026 | Ergebnis |
| --- | --- |
| Verpacken als Cloudflare Worker (`wrangler deploy --dry-run`, ohne Konto und Upload) | erfolgreich, 978 KiB gepackt, Bindungen `DB` und `BUCKET` erkannt |
| Migrationen `0000` bis `0018` auf einer leeren lokalen Datenbank | 19 von 19 angewendet, 28 Tabellen, keine Fremdschlüsselfehler |
| `pnpm check` | TypeScript, ESLint, Build und 1360 Offline-Tests bestanden |

Das sind lokale Prüfungen. Ein echter Lauf bei Cloudflare steht aus.

## Lokale Abnahme von Codex · 29.12.2026

Der Summary-Branch enthält Claudes `eab486a` und Codex' Checkout `80d9bd8`.
Der Merge `53e5cf2` bestand 1’371 Offline-Tests. Auf `f5277ab` bestanden
Typprüfung, ESLint, Build und 1’375 Offline-Tests ohne übersprungene Tests
mit Node 24.24.0 und pnpm 11.9.0. Die bestehende Sites-Konfiguration,
der Einstieg `worker/index.ts` und die Build-Werkzeuge sind unverändert.

| Nr. | Lokaler Nachweis | Vor einem echten Betrieb noch offen |
| --- | --- | --- |
| 1 | [Anmeldung](../app/chatgpt-auth.ts) und [Worker](../cloudflare/gateway.mjs) lassen im separaten Modus ausschliesslich verifizierte E-Mail-Sitzungen zu. Plattformheader, Shopify-Login, fremde Hosts und ungültige Sitzungen sind getestet. Der Login ist standardmässig aus. | Nr. 6, echte Domain, Absender, Versanddienst, Zustellung, Betreiberzugang und Widerruf am Host. |
| 2 | [Wrangler](../cloudflare/wrangler.jsonc) trennt Test und Produktion. Miniflare bestätigte getrennte DB- und Bucket-Inhalte. | Die zwei Datenbank-IDs sind lokale Platzhalter. Echte Ressourcen, Datenort und Kontorechte erst nach Freigabe festlegen. |
| 3 | Beide Umgebungen sperren Verkauf, KI, Upload, Tokenkauf, Produktion und AB3D. Der separate Worker sperrt auch den Meshy-Pfad. | Jede spätere Aktivierung braucht eine separate Abnahme. |
| 4 | [Lokale Rückspielprobe](../scripts/cloudflare-restore-probe.mjs) mit zwei getrennten Miniflare-Instanzen. Schema, Tabellen, Zeilen, Dateibytes und Metadaten stimmen überein. | Externe Sicherung, Schreibpause, Aufbewahrung, Wiederholungsplan und tatsächlicher Restore in einer isolierten Testumgebung. |
| 5 | [Zugangstests](../tests/cloudflare-standalone.test.mjs) prüfen Seiten, Assets und APIs. Die Testumgebung braucht ein separates Bearer-Secret. Die Produktionsumgebung ist geschlossen. | Vor dem Browsertest den privaten Zugang samt statischen Dateien am echten Host prüfen. |

**Nr. 6, Claude, 29.12.2026.** Umgesetzt und lokal geprüft: Am eigenen Host führt jede Anmeldung zu `/cappatex/anmelden`, die Abmeldung
läuft über `POST /api/auth/logout`. Ist die Anmeldung nicht vollständig eingerichtet, wird keine angeboten und die Seite erklärt es.
**Vor dem Betrieb zwingend:** Der Versand des Anmeldecodes scheitert im Worker an `redirect: "error"`. Einzelheiten und Nachweise in
[Abschnitt C der Übergabe](CHATGPT-CODEX-HANDOFF.md).

**Lokale Wiederholung.** Nach `pnpm check` den Befehl
`node scripts/cloudflare-local-check.mjs` ausführen. Der Lauf nutzt nur
synthetische Daten und lokale Bindings. Er prüft die 19 Migrationen, 28
Anwendungstabellen und die Trennung der Ressourcen. Die Rückspielung
vergleicht 30 Tabellen inklusive Testjournal und SQLite-Sequenz, 23 Zeilen,
zwei Dateien und ihre Metadaten. Der Kontostand 73 und ein Text mit 20’000
Zeichen blieben erhalten. Der lokale Export dient nur der Probe. Es gibt
keinen öffentlichen Backup-Endpunkt und keine produktive Sicherung.

**Testzugang.** Der Worker verlangt HTTPS und im Test einen separaten
`Authorization: Bearer …`-Header. Fehlt das Secret, bleibt der Zugang
geschlossen. Der Worker entfernt die Berechtigung vor der Weitergabe an
die Anwendung. Für einen interaktiven Browsertest braucht es später einen
geschützten Zugang, der die Berechtigung serverseitig setzt. Keine
Zugangsdaten in URLs, Browsercode oder Git. `workers_dev`, Vorschau-URLs
und der öffentliche Zugriff sind aus.

## Ursprünglicher Auftrag und verbleibende Schritte

| Nr. | Aufgabe | Wer |
| --- | --- | --- |
| 1 | **Anmeldung:** Der neue Host kennt nur das eigene Kundenlogin. Die Anmeldung über die ChatGPT-Plattform ist dort vollständig abgeschaltet, in Worker und App, standardmässig gesperrt und mit Tests belegt. Pflicht vor jeder Bereitstellung, auch vor einer privaten. | Codex |
| 2 | Eigene Cloudflare-Konfiguration mit zwei getrennten Umgebungen, Test und Produktion, je eigene Datenbank und Dateiablage. Der heutige Build für ChatGPT Sites bleibt unverändert. | Codex |
| 3 | Alle Schalter für Verkauf, Tokenkauf, KI, Upload und Produktion stehen im neuen Host auf aus. `AB3D_PUBLIC_ENABLED` bleibt `false`. | Codex |
| 4 | Sicherung und Rückspielung, siehe unten | Codex |
| 5 | Zugangsschutz für die Testumgebung, solange nichts öffentlich ist | Codex |
| 6 | Anmeldeseite, Abmeldung und Links ohne ChatGPT-Weg, sobald Nr. 1 steht | Claude |
| 7 | Domain, Cloudflare-Konto, Versanddienst für Anmeldecodes, geheime Schlüssel im Anbieterfenster eintragen | Berk |

Die Reihenfolge bei Nr. 7 ist wichtig: Der Versanddienst braucht eine Absenderadresse mit eigener Domain, Gratisadressen
lehnt der Code ab. **Ohne Domain gibt es also keine Anmeldung per E-Mail-Code.**

## Sicherung

1. **Datenbank:** Time Travel von Cloudflare stellt bis 30 Tage zurück wieder her (Workers Paid). Dazu kommt ein regelmässiger Export
   ausserhalb der Datenbank, damit ein Fehler im Konto nicht alles betrifft.
2. **Dateien:** Kopie der Dateiablage in einen zweiten, getrennten Speicher. Druckdateien werden nie überschrieben.
3. **Gleicher Stand:** Datenbank und Dateien werden in einem Zeitfenster ohne Schreibzugriffe gesichert.
4. **Probe vor den ersten Kundendaten:** mit Testdaten sichern, in der Testumgebung zurückspielen, mit `scripts/verify-backup.mjs`
   Tabellen, Dateien, Metadaten und Prüfsummen vergleichen, Ergebnis mit Datum festhalten.

Ohne bestandene Probe keine Kundendaten und kein Verkauf.

## Datenort

Datenbank und Dateiablage lassen sich beim Anlegen auf die EU festlegen, später nicht mehr. Vorschlag: beide in der EU anlegen.
Die Datenschutzerklärung muss Cloudflare, den Versanddienst und den Ort nennen.

## Kosten

| Posten | Preis | Stand |
| --- | --- | --- |
| Workers Paid | ab 5 US-Dollar pro Monat, 10 Millionen Aufrufe und 5 GB Datenbank enthalten | Suchergebnis vom 29.12.2026 |
| Dateiablage R2 | 10 GB pro Monat enthalten, danach 0.015 US-Dollar pro GB | Suchergebnis vom 29.12.2026 |
| Domain | Wunschdomain `cappatex.ch` (29.12.2026), laut nic.ch am 30.12.2026 nicht registriert | Registrar und Kauf nicht freigegeben |
| Versanddienst | offen | noch nicht abgefragt |

Vor jedem Kauf auf der Anbieterseite prüfen. Quellen: [Workers](https://developers.cloudflare.com/workers/platform/pricing/),
[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Datenort](https://developers.cloudflare.com/d1/configuration/data-location/).

## Reihenfolge

1. Codex führt die beiden Arbeitsstände zusammen und prüft sie.
2. Codex bereitet Nr. 1 bis 5 lokal vor, mit synthetischen Daten und ohne Konto. Claude ergänzt Nr. 6.
3. Berk entscheidet über die Domain und gibt danach Konto und Kosten einzeln frei.
4. Private Testumgebung, Sicherungsprobe, Login-Abnahme.
5. Produktion bleibt gesperrt, bis Druck, Recht, Zahlung und Probebestellung abgenommen sind.

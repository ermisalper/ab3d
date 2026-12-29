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

## Was noch fehlt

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
| Domain, Versanddienst | offen | noch nicht abgefragt |

Vor jedem Kauf auf der Anbieterseite prüfen. Quellen: [Workers](https://developers.cloudflare.com/workers/platform/pricing/),
[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Datenort](https://developers.cloudflare.com/d1/configuration/data-location/).

## Reihenfolge

1. Codex führt die beiden Arbeitsstände zusammen und prüft sie.
2. Codex bereitet Nr. 1 bis 5 lokal vor, mit synthetischen Daten und ohne Konto. Claude ergänzt Nr. 6.
3. Berk entscheidet über die Domain und gibt danach Konto und Kosten einzeln frei.
4. Private Testumgebung, Sicherungsprobe, Login-Abnahme.
5. Produktion bleibt gesperrt, bis Druck, Recht, Zahlung und Probebestellung abgenommen sind.

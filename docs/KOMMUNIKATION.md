# Kommunikation – AB3D Swiss & CAPPATEX

Gilt ab 08.12.2026 für den Betreiber, Claude (alle Sitzungen) und ChatGPT/Codex.
Ziel: Jede Person weiss, wo der Stand steht, wer was macht und wie man sich meldet.
**Keine Secrets, Schlüssel oder Zugangsdaten in Nachrichten oder Dateien.**

## 1. Eine Statusquelle

**`docs/CHATGPT-CODEX-HANDOFF.md`** ist die einzige verbindliche Quelle für den Stand.

- **Abschnitt A** zeigt den Stand.
- **Abschnitt B** enthält die Aufgaben für Claude.
- **Abschnitt C** enthält die Aufgaben für Codex.
- Das **Änderungsprotokoll** am Ende hält jede wesentliche Änderung und jede Betreiberentscheidung fest.

Was nur in einem Chat steht, gilt nicht als vereinbart. Erst mit einem Eintrag im
Repository ist es verbindlich.

Alle anderen Dokumente verweisen auf die Übergabe:

| Zweck | Datei |
|---|---|
| Aufträge an Codex | `docs/CODEX-AUFTRAG-<Datum>[-<Nr>].md` |
| Berichte von Codex | `docs/ABLAUF-PRUEFUNG-2026-12.md` (Nachträge je Auftrag) |
| Prüfaufträge von Claude an Codex | `docs/PRUEFBERICHT-CLAUDE-<Datum>.md` |
| Schritte für den Betreiber | `docs/SHOP-START-SCHRITTE-2026-12.md`, `docs/NEXT-MANUAL-STEPS.md` |
| Überblick Startbereitschaft | `docs/START-CHECKLISTE-2026-12.md` |
| Shopify unsichtbar, Weiterleitungs-Theme | `shopify/README.md` |

## 2. Wer meldet sich wo

| Von → an | Weg | Inhalt |
|---|---|---|
| Betreiber → Claude | Chat mit Claude | Aufträge, Freigaben, Entscheidungen |
| Betreiber → Codex | Chat mit Codex: Text aus der neuesten `CODEX-AUFTRAG-*.md` kopieren | neuer Auftrag |
| Claude → Codex | neue Auftragsdatei + Zeile in Übergabe C, bei Bedarf Kommentar in PR #11 | Aufgaben mit Datei:Zeile, Grenzen, Bericht |
| Codex → Claude | Übergabe C „Codex-Antwort <Datum>“ + Nachtrag in `ABLAUF-PRUEFUNG` | Stand je Punkt, Wünsche an Claude als Datei:Zeile |
| Claude ↔ andere Claude-Sitzungen | Sitzungsnachricht, Inhalt mit Verweis auf diese Datei | Wer arbeitet woran, wer pusht |
| alle → Betreiber | Antwort im Chat | einfache Sprache, Prüfarten getrennt, Entscheidungsfragen am Schluss |

**Branches:**

| Wer | Branch | Pull Request |
|---|---|---|
| Claude | `claude/bestandsaufnahme-2026-12` | PR #9 |
| Codex | `codex/backend-launch-2026-12` | PR #10 |
| Integration | `codex/integration-review-2026-12` | PR #11 → `main`, Entwurf |

Für den Produktstart gilt [der Auftrag vom 10.12.2026](CLAUDE-AUFTRAG-2026-12-10-PRODUKTSTART.md).
Codex arbeitet auf `codex/shopify-shared-catalog` in
[PR #13](https://github.com/ermisalper/ab3d/pull/13). Claude startet einen getrennten
Frontend-PR ab `main` und verlinkt ihn in Abschnitt B der Übergabe.
PR #11 wurde bereits nach `main` übernommen. Die nächste Integrationsprüfung
pinnt erneut beide exakten PR-Köpfe.

- Niemand pusht auf einen fremden Branch.
- Kein Force-Push.
- Kein Merge nach `main` ohne ausdrückliche Freigabe des Betreibers.

## 3. Regeln

1. **Vor der Arbeit:** `git fetch`, die Übergabe lesen und die neuesten Aufträge und Antworten lesen.
2. **Zuständigkeit nach Dateien:** Es gilt die Tabelle „Regeln der Zusammenarbeit“ in der
   Übergabe. Claude ist für Oberfläche, Tests der Oberfläche und Dokumentation zuständig, Codex
   für Server, Daten, Anbieter, Zahlung, Hosting und Sicherheit. Gemischte Dateien nur nach
   Absprache. Nie gleichzeitig dieselbe Datei.
3. **Jede Meldung nennt:**
   - den Commit;
   - was geändert wurde;
   - die Prüfart;
   - was offen ist.
4. **Prüfarten immer getrennt nennen:**
   - Offline-Test;
   - lokale Vorschau;
   - Anbieter nur lesend;
   - Datenbank;
   - Browser;
   - live.

   Bestandene Offline-Tests sind keine Live-Abnahme.
5. **Nach der Arbeit:** Eintrag im Änderungsprotokoll der Übergabe, dann Push.
6. **Freigaben** gibt nur der Betreiber, und jede gilt nur für den genannten Schritt.
   Freigaben für Veröffentlichung, Migration, echte Zahlung oder Bestellung, Kosten, Konten,
   Domains/DNS oder Theme-Veröffentlichung gelten nicht weiter.
7. **Keine Erfindungen:** keine IDs, Preise, Domains, Betreiberangaben oder Prüfnachweise
   ohne Quelle.

## 4. Entscheidungen des Betreibers

Getroffen: Jede Entscheidung steht mit Datum im Änderungsprotokoll der Übergabe.

| Datum | Entscheidung |
|---|---|
| 02.12. | Kundenlogin per E-Mail-Code (X-07) |
| 08.12. | Kundinnen und Kunden ohne ChatGPT-Konto bei beiden Marken (Auftrag 08.12. (2)) |
| 08.12. | **Ein Shopify-Shop und ein Tarif für beide Marken, zwei Domains.** Kundinnen und Kunden sehen nur unsere Frontends, nie den Shopify-Onlineshop (Auftrag 08.12. (3)) |

Offen: Diese Punkte brauchen deine Entscheidung. Niemand handelt vorher.

| Punkt | Worum es geht | Wo beschrieben |
|---|---|---|
| B-01 | Sicherung von Datenbank und Dateien mit Rückspielweg; ohne sie keine Bereitstellung | `NEXT-MANUAL-STEPS.md` |
| B-05 | Domains wählen und kaufen (kostenpflichtig) | `SHOP-START-SCHRITTE-2026-12.md` |
| B-08 | Preise bestätigen | `SHOP-START-SCHRITTE-2026-12.md` |
| K-4 | Website für Gäste öffnen | `CODEX-AUFTRAG-2026-12-08-2.md` |
| K-10 | Fertige CAPPATEX-Artikel überhaupt verkaufen? Sie sind Printify-Produkte und gehen nach Zahlung automatisch in Produktion | `CODEX-AUFTRAG-2026-12-08-3.md` |
| Theme | Weiterleitungs-Theme hochladen und später veröffentlichen | `shopify/README.md` |
| `main` | Geprüften Stand nach `main` übernehmen, nachdem Codex den Prüfbericht bestätigt hat | `PRUEFBERICHT-CLAUDE-2026-12-08.md` |

## 5. Vorlagen

**Statusmeldung** (für Chat, PR-Kommentar oder Übergabe):

```text
Stand <Datum> · <Claude/Codex> · Branch <Name> · Commit <sha>
Erledigt: …
Geprüft: Offline-Tests <x>/<y> · lokal: … · Anbieter nur lesend: … · live: nichts
Offen / blockiert: …
Entscheidung des Betreibers nötig: …
```

**Starttext für einen neuen Claude- oder Codex-Chat.** Der Standard-Branch `main` ist
veraltet. Neue Chats sehen sonst einen alten Stand.

```text
Projekt AB3D Swiss / CAPPATEX, Repository ermisalper/ab3d.
Arbeite auf dem Branch claude/bestandsaufnahme-2026-12 (Claude) bzw. codex/backend-launch-2026-12 (Codex), nicht auf main.
Lies zuerst CLAUDE.md, docs/KOMMUNIKATION.md und docs/CHATGPT-CODEX-HANDOFF.md (Stand, Aufgaben, Änderungsprotokoll).
Halte dich an die Zuständigkeiten und Grenzen dort. Melde dich mit der Statusvorlage aus docs/KOMMUNIKATION.md.
```

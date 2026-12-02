# Migration 0016 – risikoärmere Variante (Konzept)

Stand: 02.12.2026, Ausgangscommit `f504f03` auf `claude/bestandsaufnahme-2026-12`.
Status: **Konzept. Umsetzung, Prüfung und Ausführung übernimmt ChatGPT/Codex (Aufgabe X-02).**
Keine Produktionsmigration ohne nachgewiesene D1-Sicherung, Rückspielweg und Freigabe.

## Ausgangslage (im Repository geprüft)

| Punkt | Befund | Quelle |
| --- | --- | --- |
| Inhalt 0016 | 1) neue Tabelle `ai_usage_admissions` mit 2 Indizes, 2) Spaltentausch `accounts.token_balance` (ADD Kopie DEFAULT 0 → UPDATE → DROP → RENAME) | `drizzle/0016_powerful_tenebrous.sql` |
| Ursprünglicher Default | `token_balance integer DEFAULT 2 NOT NULL` | `drizzle/0000_lucky_ulik.sql`, Snapshots 0000–0015 |
| Aktuelles Drizzle-Schema | `.default(0)` | `db/schema.ts:7`, Snapshot 0016 |
| Kontoerstellung | **Ein einziger** Produktionspfad: `ensureAccount()` setzt `token_balance` **explizit auf 0** (`INSERT … VALUES (?, ?, 0, 'free', 'inactive', …) ON CONFLICT(email) DO UPDATE` ohne Guthabenänderung). Alle Routen (`/api/account`, `/api/meshy`, `/api/cappatex`, `/api/cappatex/upload`, `/api/cappatex/artwork/[id]`, `/api/design-agent`, `/api/assistant`, `/api/shopify/checkout`) rufen diese Funktion auf. Weitere `INSERT INTO accounts` gibt es nur in Tests. | `db/account.ts:33–51`, `grep` über `app/`, `db/`, `worker/` |
| Wurde 0016 produktiv ausgeführt? | Laut Repository-Dokumentation **nein**: „Produktionsmigrationen 0014–0016 blockiert“ (fehlende D1-Sicherung). **Ein direkter Nachweis aus der Produktionsdatenbank liegt mir nicht vor.** | `docs/CLAUDE-HANDOFF.md`, `docs/NEXT-MANUAL-STEPS.md` |
| Vorhandene Tests | Legacy-Datenbank (0000–0015) mit Guthaben, Ledger, Abos, Aufträgen, Designs, Snapshots, Tokenkäufen; prüft Erhalt aller Zeilen, Fremdschlüssel, Rollback bei Abbruch und neuen Default 0 | `tests/account-enrollment.test.mjs` |

**Folgerung:** Der Spaltentausch ist für die Regel „neue Konten starten mit 0 Tokens“ **nicht nötig**,
weil der einzige Erstellungsweg 0 explizit schreibt. Der Tausch bringt aber das grösste Risiko
(DROP/RENAME auf der Tabelle mit allen Guthaben, abhängig von der atomaren Ausführung beim Hosting).

## Empfohlene Variante „0016 ohne Spaltentausch“

1. **Vorab-Nachweis (Pflicht, nur lesend):** In der Produktionsdatenbank die Migrationshistorie
   lesen (Tabelle der angewendeten Migrationen des Hostings bzw. `__drizzle_migrations`/`d1_migrations`)
   und `PRAGMA table_info(accounts)` prüfen. Erwartet: 0014–0016 **nicht** angewendet,
   `token_balance` mit Default `2`. Ergebnis datiert dokumentieren.
   - Falls 0016 doch angewendet wurde: **nichts umschreiben**, stattdessen Stand dokumentieren
     und das Vorgehen neu abstimmen.
2. **SQL:** `0016_powerful_tenebrous.sql` auf die Tabelle `ai_usage_admissions` mit ihren
   beiden Indizes reduzieren. Das ist zulässig, **weil 0016 nachweislich nirgends angewendet wurde**
   (lokale Entwicklungsdatenbanken neu aufsetzen). Alternativ, falls die Historie unverändert
   bleiben soll: 0016 unverändert lassen und **nicht** anwenden, sondern eine neue 0017 nur mit
   `ai_usage_admissions` anlegen – dann muss 0016 aus dem Journal entfernt werden. Empfehlung:
   0016 selbst reduzieren (eine Datei, keine verwaiste Migration).
3. **Drizzle-Schema und Snapshot konsistent halten:**
   - Variante B1 (empfohlen): `tokenBalance: integer("token_balance").notNull()` **ohne** `.default()`.
     Damit muss jeder Insert über Drizzle einen Wert angeben. Snapshot 0016 entsprechend
     (kein Default) erzeugen, damit `drizzle-kit generate` keinen erneuten Spaltentausch vorschlägt.
     Den tatsächlich vorhandenen Datenbank-Default `2` in einem Kommentar in `db/schema.ts` und
     hier dokumentieren (bewusste, dokumentierte Abweichung, kein Wert wird je implizit genutzt).
   - Variante B2: `.default(2)` im Schema, exakt wie die Datenbank. Ehrlich, aber missverständlich
     („Start mit 2 Tokens“); nur mit deutlichem Kommentar.
4. **Absicherung im Code:** `ensureAccount()` bleibt der einzige Erstellungsweg und schreibt 0 explizit.
5. **Kein** UPDATE/DROP/RENAME auf `accounts`. Bestehende Guthaben, `token_ledger` und alle
   abhängigen Tabellen bleiben unberührt.

## Geplante Regressionstests (für X-02)

- Legacy-DB 0000–0015 + reduzierte 0016: alle Tabellen inkl. Guthaben und Historie byte-gleich
  (vorhandenes `tableSnapshots`-Muster wiederverwenden), `foreign_key_check` leer.
- `ensureAccount()` auf Legacy-DB mit Default 2: neues Konto hat **0**; zweiter Aufruf ändert
  ein bestehendes Guthaben (z. B. 73) **nicht**.
- Quellcode-Wächter: Jeder `INSERT INTO accounts` ausserhalb von `tests/` muss `token_balance`
  explizit enthalten (scheitert, wenn jemand einen Insert ohne Wert ergänzt).
- Drizzle-Konsistenz: `drizzle-kit generate` (bzw. Snapshot-Vergleich) erzeugt nach der Änderung
  keine neue Migration.
- Die bestehenden Tests zu Rollback und Spaltentausch werden auf die neue Variante angepasst,
  **nicht** entfernt: Der Rollback-Test prüft künftig die Tabellenerstellung.

## Voraussetzungen vor jeder Produktionsausführung

- Vollständige D1-Sicherung mit Kennung und Zeitpunkt, getesteter Rückspielweg (Betreiber + X-01).
- Reihenfolge 0014 → 0015 → 0016 gemäss Hosting-Mechanismus, atomar je Migration.
- Freigabe durch den Betreiber.

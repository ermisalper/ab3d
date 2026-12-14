# AB3D Swiss / CAPPATEX – Projektübernahme

Für die Fortsetzung zuerst [AGENTS.md](AGENTS.md) und den zum Auftrag passenden
Eintrag in [der gemeinsamen Übergabe](docs/CHATGPT-CODEX-HANDOFF.md) lesen.
`README.md` und `SECURITY.md` beschreiben Aufbau und Sicherheitsregeln.

- Repository: `https://github.com/ermisalper/ab3d.git` (ohne `04`).
- `main` ist der gemeinsame Stand auf GitHub. Den jüngsten Prüfkandidaten
  im aktuellen Auftrag oder im neuesten Eintrag der gemeinsamen Übergabe nachsehen.
- Lokaler Originalordner: `C:\Users\berk1\OneDrive\Desktop\ab3d`.
  Nicht mit dem historischen Ordner „chat gpt codex“ oder einem Hosting-Checkout vermischen.
- Fremde oder ungesicherte Änderungen erhalten; zuerst Git-Status und Remote prüfen.
  Keine parallelen Änderungen derselben Dateien ohne Abstimmung, kein Force-Push,
  kein automatischer Merge nach `main`.
- `pnpm check`: TypeScript, ESLint, genau ein Build und Offline-Tests.
  Node24 und pnpm11.9.0, vorhandenes Lockfile verwenden. Für Offline-Tests sind
  weder Anbieterzugänge noch echte API-Aufrufe erforderlich.
- Keine Secrets ausgeben, kopieren oder committen. `.env.local`, `outputs/`,
  Laufzeitdaten und private Dateien gehören nicht in Git.
- Keine kostenpflichtige KI, echten Zahlungen/Bestellungen, Druckaufträge,
  Tarif-/Zahlungs-/Schlüsseländerungen, externe Nachrichten oder neuen Konten
  ohne separate ausdrückliche Freigabe.
- Keine Produktionsmigration oder Bereitstellung ohne nachgewiesene vollständige
  Datenbanksicherung samt unterstütztem Restoreweg. Ein Git-Commit oder eine
  gespeicherte Site-Version ist kein Datenbank-/Dateibackup.
- Verkaufs-, Tokenkauf-, Fulfillment-, Produktions- und Zugriffssperren erhalten.
  Browser-/Kontosperren niemals umgehen. Eine private Vorschau ist keine Verkaufsfreigabe.
- IDs, Preise, Lieferkosten, Verfügbarkeit, Betreiberangaben und Prüfnachweise
  nicht erfinden. Abgelaufene Profile nicht ohne datierte vollständige Nachweise erneuern.
- UI-, Datenbank-, Anbieter- und Browserprüfungen getrennt berichten. Bestehenden
  Code und bestandene Offline-Tests nicht als Live-Abnahme ausgeben.

Offene Aufgaben stehen in `docs/CHATGPT-CODEX-HANDOFF.md`.
Die Betreiberschritte stehen in `docs/NEXT-MANUAL-STEPS.md`.

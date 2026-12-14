# Arbeitsablage für AB3D Swiss und CAPPATEX

| Ort | Zweck |
| --- | --- |
| `C:\Users\berk1\OneDrive\Desktop\ab3d` | Einziger Arbeitsordner für Codex und Claude. Das Repository ist mit `ermisalper/ab3d` verbunden. |
| `C:\Users\berk1\OneDrive\Desktop\ab3d-sites-live` | Separater Hosting-Quellstand mit eigener Git-Historie. Bei einer Hosting-Prüfung als Referenz verwenden. |
| `%LOCALAPPDATA%\AB3D\Sicherungen` | Zweite Ablage ausserhalb von OneDrive. Jede abgeschlossene Sicherung liegt in einem UTC-Ordner mit zwei Git-Bundles und einem Inventar. |

## Arbeitsstand im neuen Chat finden

In `ab3d` zuerst `git status --short --branch` und `git log -3 --oneline`
lesen. Den aktuellen Auftrag mit dem passenden Eintrag der
[gemeinsamen Übergabe](CHATGPT-CODEX-HANDOFF.md) abgleichen. Für eine Übergabe
genügen Commit, Aufgabenteil, Prüfergebnis und der nächste offene Schritt.
Lange Testprotokolle bleiben verlinkt. Claude und Codex arbeiten auf ihren
jeweiligen Branches und prüfen die bestätigten Commits gemeinsam.

## Einen lokalen Stand sichern

Aus dem AB3D-Ordner mit PowerShell starten:

```powershell
pwsh -NoProfile -File .\scripts\save-local-backup.ps1
```

Das Skript speichert pro Repository eine Git-Sicherung der vorhandenen Referenzen.
Es legt bei Änderungen an versionierten Dateien zwei Patches für die vorgemerkten
Änderungen und den Arbeitsordner ab. Benannte Schlüssel- und Datenbankdateien
werden aus den Patches ausgeschlossen. Neue Dateien ausserhalb von Git meldet
die Ausgabe. Wenn sie zum Quellstand gehören, sichert der nächste Snapshot
sie nach der Aufnahme in Git.

Die Blanko-PNG, die Startcheckliste und die privat übergebenen Claude-Bundles
werden zusätzlich einzeln kopiert, sofern sie in `outputs` vorhanden sind.
Installation, Builds, `.env.local`, Laufzeitdaten und sonstige Testausgaben
bleiben in ihren jeweiligen Ordnern. Jede Kopie erhält einen SHA-256-Wert.
`Inventar.json` wird erst nach der Prüfung geschrieben und markiert einen
abgeschlossenen Sicherungslauf. Frühere Stände werden beim nächsten Lauf erhalten.

Bei Wiederherstellung erst die Prüfsumme mit dem Inventar abgleichen, dann
das passende Bundle in einen **neuen Ordner** klonen. Den im Inventar
genannten Commit prüfen. Falls Patches vorliegen, zuerst den vorgemerkten
Patch und danach die Arbeitsdateien wiederherstellen. Das Inventar nennt
die Quellen und trennt beide Stände.

Die zweite Ablage liegt auf demselben PC und schützt vor versehentlichen
Änderungen im synchronisierten Arbeitsordner. Bei Ausfall des Laufwerks
braucht es eine getrennte Kopie. Das [D1-/R2-Backup der Site](BACKUP-RESTORE-VERIFICATION.md)
hat einen eigenen Sicherungs- und Wiederherstellungsweg.

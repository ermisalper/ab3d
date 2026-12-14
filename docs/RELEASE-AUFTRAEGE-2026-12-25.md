# AB3D Swiss und CAPPATEX bis 25. Dezember 2026

Stand 14. Dezember 2026. Das Ziel ist ein kontrollierter erster Verkaufsstart.
Der vorgeschlagene Umfang ist AB3D mit bestätigten Shopartikeln und dem
bestehenden Anfrageweg sowie CAPPATEX mit dem geprüften T-Shirt-Piloten.
Liechtenstein kommt hinzu, sobald Markt, Versand und Checkout dafür belegt sind.
Ein gemeinsamer Shopify-Shop bleibt im Hintergrund. Zwei Markendomains und
ein ergänzender Kundenlogin brauchen ihre eigene Prüfung.

## Gemeinsamer Stand vom 14. Dezember

- **Summary-Branch:** `codex/summary-release-2026-12-25` ist lokal angelegt.
  Der geprüfte Merge `931be3d` enthält den lokalen Codex-Stand `dc81676`
  (PR #13 `38f7518`) und den privat übernommenen Claude-Stand `c550e96`
  (PR #14 steht auf `d1a9cc4`). Der Merge war konfliktfrei.
- **Offline:** `pnpm check` hat mit Node 24.24.0 und pnpm 11.9.0 die
  Typprüfung, ESLint, einen Build und 1’274 Tests bestanden. Kein Test wurde
  übersprungen. Im separaten Kontowechsel-Test blieb ein altes Motiv sichtbar.
  Das ist ein offener Blocker für den Merge.
- **Browser und Anbieter:** Die jüngste Browserprüfung dieser Funktion mit
  Testdaten lief auf der Vorintegration `1a8a47c`. Anbieter-Nachweise,
  Checkout, Wiederherstellung und GitHub-CI wurden für den Summary-Stand
  noch nicht neu abgenommen. Der Branch bleibt bis zur Push-Freigabe lokal.
- **Abstimmung:** Claude hat die Aufgabenaufteilung und den Kontowechsel-Befund
  im Projektchat erhalten. Die verbindlichen Befunde stehen in der
  [gemeinsamen Übergabe](CHATGPT-CODEX-HANDOFF.md#c-aufgaben-für-chatgptcodex).

## Release-Branch und Termine

- **14.–17. Dezember:** Berk startet Sicherung, Betreiberangaben und Domainwahl.
  Claude korrigiert die Wiederaufnahme nach Kontowechsel. Codex stimmt den
  Katalogvertrag ab und prüft offene Nachweise und Konfigurationsabhängigkeiten.
- **18.–21. Dezember:** Codex gleicht Printify und Shopify erneut ab. Erstes
  vorhandenes Ablaufdatum 22. Dezember, 00:26 Uhr Schweizer Zeit. Berk entscheidet
  Startsortiment, CHF-Preise und Lieferländer. Claude prüft beide Oberflächen.
- **22.–23. Dezember:** Codex führt die bestätigten Stände im Summary-Branch
  zusammen. Beide Agenten prüfen denselben Commit. Berk erhält einen Bericht
  mit den Testergebnissen, Blockern und den Freigaben, die noch fehlen.
- **24.–25. Dezember:** Ohne Konflikte, mit grünen Prüfungen, behobenem
  Kontowechsel-Befund und ausdrücklicher Merge-Freigabe geht der geprüfte Stand
  nach `main`. Auf `main` erneut CI prüfen. Private Abnahme und kontrollierter
  Checkout folgen erst mit den nötigen Hosting- und Testfreigaben. Die öffentliche
  Freigabe ist ein eigener Entscheid. Fehlt ein Verkaufsnachweis, bleibt der
  betroffene Kaufweg gesperrt und der geprüfte Kandidat lokal verfügbar.

## Prompt für Codex

Projekt AB3D Swiss und CAPPATEX, Repository `ermisalper/ab3d`, Originalordner
`C:\Users\berk1\OneDrive\Desktop\ab3d`. Zieltermin 25. Dezember 2026.
Arbeite auf `codex/shopify-shared-catalog` für Backend-Änderungen und führe
bestätigte Stände in `codex/summary-release-2026-12-25` zusammen. Lies zuerst
`CLAUDE.md`, `SECURITY.md`, `docs/KOMMUNIKATION.md`, Abschnitt C der gemeinsamen
Übergabe und `docs/NEXT-MANUAL-STEPS.md`. Prüfe den aktuellen Git-Stand und
erhalte fremde und ungesicherte Änderungen. Der erste Summary-Stand enthält den
lokalen Backend-Kopf `dc81676` und Claudes importierten Kopf `c550e96`.

- [ ] Koordiniere mit Claude die Korrektur des Kontowechsels und den additiven
  Katalogvertrag (`catalogState`, `orderable` je Produkt). Prüfe den neuen
  Claude-Commit mit synthetischen alten und neuen Konten, fehlgeschlagenem
  Kontoabruf, Abmeldung und Wiederholung im selben Tab. Implementiere den
  Serververtrag erst nach Abstimmung, ohne Verkaufs- oder Zugriffssperren
  zu lockern. Halte Vorschau, Produktstatus und tatsächlichen Checkout getrennt.
- [ ] Prüfe zuerst nur lesend die freigegebenen Shopify-Artikel, die Blankos
  im richtigen Printify-Shop und CHF-Preise, Bestand, SKU und Varianten-ID.
  Sichere vor Ablauf den frischen Nachweis für Druckseiten, Auflösung, Fotos,
  Pflichtetiketten und CH-/LI-Versand pro betroffener Variante. Führe Shopify-
  Kundentarife und Printify-Anbieterkosten separat. Sperre Varianten und Länder,
  deren Nachweis fehlt. Verwende keine erfundenen Konfigurationswerte.
- [ ] Prüfe getrennt die AB3D-Bestellung und Betreiberansicht, den eigenständigen
  Kundenlogin, die Konto-/Token-/Design-Erhaltung und CAPPATEX vom bestätigten
  Checkout über signierte Webhooks bis zu genau einem Printify-Entwurf. Halte
  native Importtrennung und manuelle Produktionsfreigabe fest. Lass ungeprüfte
  KI-, Zahlungs-, Token-, Kauf- und Produktionswege gesperrt. Belege den
  Checkout auf einem kanonischen Host und den vorgesehenen Markendomains erst
  nach der zugehörigen Domain- und Hosting-Freigabe. Prüfe Gastzugang und
  E-Mail-Code für beide Marken als eigene Abnahme. Für eine Aktivierung
  braucht es Berks Freigabe für Gastzugang, Mail-Anbieter und Absender sowie
  einen erfolgreichen Zustell- und Kontotest.
- [ ] Prüfe Sicherungskennung, D1- und R2-Umfang, isolierten Restore sowie die
  Produktions-Migrationshistorie. Bereite den geprüften Versionskandidaten vor.
  Keine Produktionsmigration oder Bereitstellung vor vollständigem Nachweis und
  passender Zustimmung. Preise, Tarif, Zahlung, Betreiberangaben, Domains und
  Versandregeln liegen bei Berk. Schicke ihm nur die offenen Entscheidungen
  und den jeweiligen konkreten Prüfbedarf.
- [ ] Integriere auf dem Summary-Branch ausschliesslich bestätigte, genaue
  Backend- und Frontend-Commits. Prüfe Merge-Konflikte, geplante Sperren, Diff
  auf Secrets, dann `pnpm check` mit Node 24 und pnpm 11.9.0. Gib Offline-,
  Browser-, Anbieter-, Hosting- und Checkout-Ergebnisse getrennt an. Lass Claude
  seinen UI-Teil auf dem gemeinsam geprüften Stand gegenprüfen.
- [ ] Vor `main` zeige Berk den exakten Summary-Commit, CI-Status, Testzahlen,
  offenen Punkte und ein klares Freigabeurteil. Push und `main`-Merge erst nach
  seiner Zustimmung. Dann CI und einen kurzen Funktionstest auf dem tatsächlichen
  Main-Stand ausführen. Private Bereitstellung, Testmodus, echte Testbestellung
  mit Betrag, D1-Migration und öffentlicher Start sind getrennte Schritte.

Liefere den Bericht in der bestehenden Übergabe. Keine Kosten, Shop- oder
DNS-Schreibzugriffe, echten Zahlungen, Bestellungen, Änderungen an Secrets,
Mailversände oder Produktionsaufträge ohne die jeweilige explizite Freigabe.
Wenn eine externe Freigabe fehlt, schliesse die unabhängigen Prüfungen ab.

## Prompt für Claude

Projekt AB3D Swiss und CAPPATEX, Repository `ermisalper/ab3d`. Zieltermin
25. Dezember 2026. Arbeite auf deinem Frontend-Branch
`claude/produktstart-ui-2026-12` und nutze deinen letzten lokalen Stand
`c550e96` oder einen belegten Nachfolger. Lies `CLAUDE.md`, `SECURITY.md`,
`docs/KOMMUNIKATION.md` und den Katalog-/Kontowechselbefund in Abschnitt C der
gemeinsamen Übergabe. Codex führt den Summary-Branch
`codex/summary-release-2026-12-25` und arbeitet an Server, Anbietern und Hosting.

- [ ] Zuerst den Kontowechsel beim CAPPATEX-Retry beheben. Sobald die aktuelle
  Identität oder Motivberechtigung neu geprüft wird, alte kontoabhängige Ansicht
  verbergen. Bei einem Wechsel, Logout oder verweigertem Zugriff das alte Motiv
  und Bearbeitungszustände aus der Anzeige entfernen. Entwürfe des früheren
  Kontos unter dessen gespeichertem Schlüssel erhalten. Gleiches Konto,
  anderes Konto mit verweigertem Motiv, Abmeldung und unklare Kontoantwort
  mit echten Anwendungskomponenten und synthetischen Daten testen.
- [ ] Danach die Meldungen für Ausfall mit «Erneut prüfen», leeren Katalog,
  Gestaltung ohne Kauf und gemischten Katalog prüfen. Bei schmalen Ansichten
  reicht pro Fehler eine Meldung mit sinnvoller Aktion. Verwende per Produkt den
  von Codex bestätigten Vertragsstatus, sobald er verfügbar ist. Verkauftarife,
  Variantenfreigaben, API-Routen und Datenbank bleiben Codex-Zuständigkeit.
- [ ] CAPPATEX mit Motiv, Produkt/Farbe/Grösse, bestätigter Vorder-/Rückseite,
  Zusatzfotos, Druckprüfung und Wiederaufnahme testen. Keine Demo-Produkte als
  bestellbar ausgeben. AB3D mit Produkt-Direktlink, Warenkorb, 3D-Studio und
  Anfrageweg testen. Prüfe nach der Backend-Freigabe die Login-Oberfläche und
  Navigation auf beiden Markendomains. Verwende auf beiden Seiten nur vom
  Betreiber bestätigte Angaben für Kontakt und Rechtstexte.
- [ ] Auf 320, 390 und Desktop prüfen, dazu `pnpm check` und die passenden
  Browserläufe mit Testdaten. Gib Codex den exakten Commit, Dateien, Testzahlen,
  einen Hinweis zu API-Bedarf und offene Befunde. Bei einem lokalen Cloud-Commit
  liefere privat ein inkrementelles Bundle oder einen vollständigen Patch.
  Übernimm nach der Integration in Absprache die UI-Gegenprüfung des exakten
  Summary-Kopfs. Die gemeinsame Übergabe bearbeitet Codex, damit es keine
  parallelen Änderungen gibt. Formuliere deinen verbleibenden Auftrag an
  Codex so, dass Berk ihn direkt kopieren kann.

Keine Anbieteränderungen, Zahlung, Bestellung, Produktionsauftrag, Tarif- oder
DNS-Änderung, kein Deployment, kein Push und kein Merge nach `main` ohne die
dafür nötige Freigabe von Berk. Melde Prüfarten und Blocker getrennt.

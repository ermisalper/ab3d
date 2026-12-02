# Übergabe an Claude Code

Stand: 02.12.2026. Beide Marken sind ein gemeinsames bestehendes Quellprojekt.
Dieser Stand bereitet die Weiterentwicklung vor und aktiviert keinen Verkauf.

## Richtiges Projekt und Zugang

- Repository: [ermisalper/ab3d](https://github.com/ermisalper/ab3d).
  `ermisalper04/ab3d` ist nicht das hier geprüfte Projekt.
- Arbeitsbranch: `codex/cappatex-production`. Der letzte Abgleich vor dieser
  Übergabe war `47765f263574696cc1d4b117e5d204caecf3eeff`; dieser Ausgangsstand
  war92Commits vor `main`,0zurück. Diese Übergabe ergänzt neue Commits darauf.
  Den tatsächlichen neuesten SHA nach dem Klonen mit `git log -1` feststellen.
- Lokaler Originalordner: `C:\Users\berk1\OneDrive\Desktop\ab3d`.
  AB3D unter `app/`, CAPPATEX insbesondere unter `app/cappatex/`; APIs unter
  `app/api/`, Datenbankschema unter `db/`, Migrationen unter `drizzle/`.
- GitHub bestätigte am02.12. für `berkermis-cmd` die Rolle `write`.
  Die separate Claude-GitHub-Verbindung muss im Claude-Konto eingerichtet sein;
  eine GitHub-Mitarbeiterrolle bestätigt noch keine installierte Claude-App.
- `main` ist nicht der aktuelle Entwicklungsstand. Nicht darüberkopieren oder
  bestehende Dateien durch den älteren Hauptbranch ersetzen.

## Jetzt enthalten

Die vorher ausschliesslich lokalen Quelländerungen, Prüfbelege und Tests sind
Teil dieser Übergabe. Ausgenommen bleiben ausdrücklich ignorierte Secrets,
Ausgaben, lokale Datenbanken, Dependencies und Buildartefakte.

1. **CI-Korrektur:** Checkout-UUID-Test wartet auf den tatsächlichen asynchronen
   Storage-Refresh. Zusätzliche Tests für verzögerten Digest und Abbruch.
   Der Ausgangscommit47765f2 hatte erfolgreiche GitHub-CI45034692828.
2. **Katalog:** Private Betreiber sehen registrierte, aber nicht nutzbare Produkte
   in einer gesonderten gesperrten Gruppe. Diagnosemetadaten liefern keine
   auswählbaren Varianten, Bilder, Preise oder Kaufberechtigungen.
3. **Datierte Teilprüfung vom22.11.:** Vier private Vorschauprofile erneuert:
   T-Shirt10Frontvarianten, Tanktop6Front/6Back, Langarmshirt14Front, Poster4Front.
   Profilversion `2026-11-22-preview-2`; insgesamt34Front-/6Backvarianten.
   Jeweils ursprüngliche Gültigkeitsdauer erhalten; die konkreten Grenzen liegen
   am21./22.12.2026 und sind im Profil und Evidenzbeleg aufgeführt. Keine erneute
   Anbieterabnahme am02.12. und keine pauschale Freigabe aller sechs Produkte.
4. **Weiterhin gesperrt:** Hoodie wegen abweichender Referenzfoto-Bytes, Pullover
   wegen HTTP404 für Blueprint457/Provider26, ungeprüfte T-Shirt-/Langarmrückseiten
   und Tanktop Black/M24640. Historische Fotos und Kalibrierungen sind erhalten.
5. **Nachweise:** Shopify-Admin am22.11. bestätigte76historische ID-/SKU-/Options-
   Zuordnungen. Produkte waren Entwürfe, Blankokollektion ohne veröffentlichte
   Kanäle. Das bestätigt keine Storefront-Verfügbarkeit, Preise oder Versandtarife.
6. **Wiederholbare Prüfung:** `scripts/audit-cappatex-catalog.mjs` ist ein eng
   begrenzter optionaler Read-only-Recheck, kein Freigabewerkzeug. Der explizite
   CLI-Aufruf liest lokale Zugangsdaten und kontaktiert Anbieter; er ist für
   Offline-Tests nicht nötig. Workspace-/Shop-Grenzen nicht zur Umgehung entfernen.
7. **Testanpassung:** Alte Testfixtures erwarteten die inzwischen zurückgezogenen
   Rückseiten und Tanktopvariante. Zweiseitige DOM-/Receipt-/Storage-Tests nutzen
   jetzt passende Tanktopdaten; historische Auditfälle sind explizit synthetisch.
   Für zurückgezogene T-Shirt-/Langarmrückseiten wird die Ablehnung alter
   rückseitiger und zweiseitiger Stände zusätzlich geprüft. Keine Sperren gelockert.

Bereinigte, eingecheckte Belege:

- `docs/evidence/cappatex-shopify-admin-2026-11-22.json`
- `docs/evidence/cappatex-preview-revalidation-2026-11-22.json`

Der zweite Beleg enthält die nötigen Provider-/Foto-Beobachtungen selbst.
Tests benötigen das nur lokal vorhandene Rohprotokoll unter `outputs/` nicht.
Hashes eingecheckter JSON-Quellen sind kanonisch und unabhängig von CRLF/LF.

## Qualitätsstand

Am02.12. vollständig ausgeführt: **`pnpm check`,965/965Tests**, keine
übersprungenen Tests, TypeScript, vollständiges ESLint und genau ein erfolgreicher
Produktionsbuild. Die965Tests enthalten die neue Katalogprüfung, Sperrkarten und
Teilfreigabeprüfungen; die vorher beobachteten29Fehler sind behoben.
Lokales Protokoll: `outputs/claude-handoff-2026-12-02-check.log` (bewusst ignoriert).
Die GitHub-Actions-Prüfung des neuen Commits ist separat unter Actions nachzuprüfen;
ein lokaler Testbericht allein ist kein Nachweis ihres Abschlusses.

```powershell
git status --short --branch
git remote -v
git log -1 --oneline
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm check
```

Die letzte Installation ist nur nötig, wenn Abhängigkeiten noch nicht vorhanden
sind. Nach einem unveränderten erfolgreichen Build erlaubt `pnpm test:run` eine
gezielte Wiederholung ohne Doppelbuild. Tests verwenden lokale/synthetische
Daten und simulierte Anbieterantworten. Keine Browser- oder Live-Druckabnahme
für diesen neuen Quellstand durchgeführt.

## Nächste technische Arbeit in der bestehenden Architektur

Die Aufträge3–5 des bisherigen Arbeitsauftrags sind noch nicht abgeschlossen.
Zuerst vorhandene Implementierung und Tests lesen; keine zweite Plattform oder
zweiten Bestellweg erstellen und keine offenen Geschäftsdaten schätzen.

1. **CAPPATEX-Bestellweg:** Bestehende Vorbereitung/Checkout, HMAC-Paid-Webhook,
   Preis-/Versandbindung, unveränderliche Druckdateien und Printify-Entwurfs-
   Idempotenz prüfen. Nur fehlende Regressionen ergänzen; vollständige Front-,
   Back- und Beidseitenstrecke mit tatsächlichen Routen und simulierten Antworten
   abnehmen. Tokenkäufe und physische Bestellungen bleiben strikt getrennt.
   Native Shopify→Printify-Importtrennung und manuelle Produktion extern belegen,
   bevor ein echter API-Entwurf freigegeben wird.
2. **AB3D-Fertigungsablauf:** Bestehendes `/betrieb`, Anfrageprüfung und interne
   Angebotskalkulation weiterverwenden. Kontrollierte Angebotsannahme, bestätigte
   vollständige Adresse, Zahlungsbeleg und getrennte manuelle Fertigungsfreigabe
   sowie dauerhafte, eindeutige Bindung der geprüften Datei fehlen noch als
   vollständiger Ablauf. Vorhandener Prüfdownload ist kein dauerhaftes Archiv.
   Meshy/STL/3MF-Masse, Wandstärke und Druckbarkeit tatsächlich prüfen und
   ungeklärte Zustände sichtbar lassen. Ein Angebot oder eine Anfrage ist keine
   Zahlung. Neue Migrationen ausschliesslich vorbereiten und lokal testen.
3. **Markenauftritte:** Getrennte AB3D-/CAPPATEX-Hosts, Navigation und SEO auf der
   gemeinsamen Codebasis vorbereiten. Domains und Rechtsträger nicht erfinden.
   Desktop/320/390, Login, gespeicherte Gestaltungen, Fehler, Warenkörbe und
   Betreiberrechte erst im tatsächlich erlaubten Browser abnehmen. Bei einer
   Sperre keine alternativen Ports/Browser/Steuerwege zur Umgehung verwenden.

## Externe und geschäftliche Blocker

- **D1-Backup/Restore:** Vollständige Sicherung und unterstützter Rückspielweg
  weiterhin nicht nachgewiesen. Native begrenzte Tabellenleser kürzen lange
  JSON-Felder und sind kein Ersatz. Produktionsmigrationen0014–0016 blockiert.
- **Migration0016:** Enthält eine Guthabenspaltenkopie mit UPDATE/DROP/RENAME.
  Die unterstützte atomare Hostingausführung und das Verhältnis zu schema-only-
  Migrationen/Backfills sind vor Ausführung zu klären. Keine vorhandenen Guthaben
  zurücksetzen oder unsicher angewandte Migrationshistorie umschreiben.
- **Dateien:** Dauerhafter R2-Erhalt und Wiederherstellung müssen zusätzlich zur
  Datenbank gesichert werden; GitHub enthält keine privaten Laufzeitdateien.
- **Verkauf:** Reale CHF-Kosten, freigegebene Preise, zusätzliche Druckseiten,
  Pflichtetiketten-Inhalt, CH-/LI-Tarife für exakte Warenkörbe und signierte
  externe Webhookzustellung sind nicht vollständig abgenommen. Die Verkaufs-,
  Versand- und Tokenfreigaberegister bleiben leer; Sperren nicht aufheben.
- **Anbieter:** Keine zusätzliche Anmeldung, Schlüssel oder Berechtigungen aus
  Tests ableiten. Vorhandene Generierungs-/Uploadkonfiguration nicht pauschal
  zurücksetzen. Keine Produktionssecrets in Quellcode oder Chat übertragen.
- **Betreiber:** Verantwortlicher Anbieter, veröffentlichbare Geschäftsadresse,
  Rechts-/Steuer-/Zahlungsbedingungen, Domains und eventuelle externe Fertigung
  benötigen bestätigte Angaben. Keine Firma oder Partnerschaft erfinden.
- **Hosting:** Keine Migration, Bereitstellung, Veröffentlichung oder Erweiterung
  des privaten Zugriffs durch diese Übergabe. Eine frühere private
  Bereitstellungsfreigabe ersetzt keine Sicherungsvoraussetzung.

## Weiterführende Projektdokumente

- `README.md`, `SECURITY.md`
- `docs/DEVELOPMENT-ORDERS-2026-11-22.md`
- `docs/INTEGRATION-AND-PRIVATE-DEPLOYMENT.md`
- `docs/SHOP-LAUNCH-READINESS.md`
- `docs/CAPPATEX-SALES-AND-SHIPPING-ACCEPTANCE.md`
- `docs/CAPPATEX-SAVED-GESTALTUNGEN.md`
- `docs/NEXT-MANUAL-STEPS.md`

Historische Prüfungen und Hostingversionen sind jeweils datiert. Nicht aus einem
alten erfolgreichen Deployment ableiten, dass dieser neue Branchstand live ist.

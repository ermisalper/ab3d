# Fortschritt Modernisierung AB3D Swiss & CAPPATEX – 02.12.2026

Branch: `claude/bestandsaufnahme-2026-12` (PR #9, Ziel `codex/cappatex-production`, **nicht gemergt**).
Nichts wurde veröffentlicht oder bereitgestellt. Es gab keine kostenpflichtigen Aufrufe, Zahlungen,
Bestellungen, Tarif- oder Kontoänderungen.

## Status in vier Stufen

| Bereich | Umgesetzt | Offline getestet | Bereitgestellt | Verkaufsbereit |
| --- | --- | --- | --- | --- |
| Markentrennung (Logos, Schriften, Farben, Favicons, OG-Bilder) | ja | ja | nein | nein |
| 5-Sekunden-Startanimation entfernt | ja | ja | nein | – |
| AB3D-Startseite (Hero, Vertrauen, Kollektion, Studio-Teaser, Materialien, Tokens, FAQ) | ja | ja | nein | nein |
| AB3D-Studio als eigene Seite `/studio`, Graphit-Design, kompakt auf dem Handy | ja | ja | nein | nein |
| Produktkarten, Schnellansicht (Bottom-Sheet), Warenkorb | ja | ja | nein | nein |
| AB3D-Warenkorb bleibt nach Neuladen erhalten | ja | ja (3 Tests + Browser lokal) | nein | nein |
| CAPPATEX-Startseite im Modeshop-Stil mit Eingabefeld und Kategorien | ja | ja (Browser lokal) | nein | nein |
| Vorbereitung für zwei Domains (`proxy.ts`, inaktiv) | ja | ja (5 Tests + lokale Host-Simulation) | nein | nein |

„Verkaufsbereit“ bleibt überall **nein**: Die Verkaufs-, Fulfillment- und Produktionssperren
sind unverändert aktiv. Die Live-Prüfung von Shopify-Katalog und Checkout fehlt noch, ebenso
die Datenbanksicherung vor jeder Bereitstellung.

## Prüfungen, getrennt berichtet

- **Offline-Tests:** `pnpm check` (TypeScript, ESLint, Build, Tests) ergibt **978 von 978 bestanden**.
  Hinweis: Zwei DOM-Tests schlagen gelegentlich fehl, wenn parallel ein Dev-Server CPU belegt.
  Einzeln und ohne Last sind sie grün. Ein Vorschlag zur Stabilisierung ist als eigene Aufgabe notiert.
- **UI im Browser (lokal, Dev-Server):** Desktop 1440 px, Handy 390 px und 320 px. Ergebnis:
  keine horizontale Überlänge und keine Seitenfehler. Die mobile AB3D-Startseite ist um etwa ein
  Drittel kürzer (11 815 auf 7 863 px), die Studio-Seite ebenfalls (8 294 auf 5 429 px).
- **Shopify:** lokal **nicht erreichbar** (DNS im Container). Für die Screenshots der
  AB3D-Kollektion habe ich vorübergehend lokale Beispielprodukte eingeblendet. Diese wurden
  **nicht committet**. Preise auf diesen Screenshots sind Beispielwerte und keine echten Preise.
- **Datenbank und Anbieter:** nicht geprüft und nicht verändert (keine Migrationen ausgeführt).
- **Login-geschützte Seiten** (`/konto`, `/sammlung`, `/cappatex/sammlung`, `/cappatex/gestaltungen`):
  lokal ohne ChatGPT-Login nicht sichtbar, daher **nicht visuell geprüft**.

## Inhaltliche Korrekturen

- FAQ und Chat-Assistent nannten „5 bis 80 cm“. Der Code erlaubt je nach Vorlage höchstens
  50 cm (`app/production-quote.ts`). Beide Texte sind angepasst.
- Schweizer Schreibweise im Menü („schliessen“).

## Noch offen (nächste Schritte)

1. CAPPATEX-Designer im Canva-Stil: mobile Werkzeugleiste als Bottom-Sheet (Logik bleibt).
2. Unterseiten feinschleifen: Konto, Sammlung, Gestaltungen, Galerien, Kontakt, Recht.
   Login-Seiten brauchen einen Test mit echtem Login auf der Vorschau.
3. Interne CAPPATEX-Links für die spätere eigene Domain auf kurze Pfade umstellen
   (siehe `docs/DOMAIN-TRENNUNG.md`).
4. Rechtstexte und Betreiberangaben je Marke klären (Betreiber).
5. Live-Prüfung auf der privaten Vorschau, erst nach Freigabe und mit Datenbanksicherung.

## Entscheidungen, die bei dir liegen

- Migration 0016 (`token_balance`): Ich empfehle weiterhin, den Spaltentausch wegzulassen.
  Die Freigabe steht noch aus.
- Domains und Shopify-Tarif: wie besprochen erst, wenn alles getestet ist.
  Vorher muss geprüft werden, ob der ChatGPT-Login auf eigenen Domains funktioniert.

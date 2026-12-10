# Auftrag an Codex – 09.12.2026: Trennung, ein Shopify-Shop, neue Optik – fertigstellen und lokal zeigen

Verfasst von Claude im Auftrag des Betreibers. Ergänzt die Aufträge vom 08.12. (1–3).

**Plan des Betreibers (08.12.):** zwei getrennte Marken mit eigener Optik, **ein**
Shopify-Shop im Hintergrund. Kundinnen und Kunden sehen nur unsere Frontends, nie den
Shopify-Onlineshop.

## Ausgangslage

- `main` = `e872a94` (oder neuer) enthält bereits alles: Claude `ecc5bbe` (neue Optik beider
  Marken, Domain-Trennung, CAPPATEX-Produktseite, AB3D `?produkt=`, Weiterleitungs-Theme
  `shopify/redirect-theme`) und Codex `ae2262c`/`d534f78`. Das Zusammenführen ist damit
  erledigt.
- **Offen:**
  - K-9 Checkout-Domain;
  - K-11 Theme gegenlesen;
  - K-10 erst nach Entscheidung des Betreibers.
- **B-01** (Sicherung D1/R2 mit getestetem Restore) ist offen. Deshalb gibt es **keine
  Bereitstellung**, auch nicht auf die bestehende private Site. Die Vorschau läuft lokal.

## Aufgaben

### V-1 · Stand bestätigen

- Im Windows-Ordner `C:\Users\berk1\OneDrive\Desktop\ab3d` zuerst `git status`. Fremde oder
  ungesicherte Änderungen erhalten.
- Dann `git fetch` und `main` auschecken.
- `pnpm check` mit Node 24 und pnpm 11.9.0. Ergebnis mit Zahl der bestandenen und
  übersprungenen Tests nennen.

### V-2 · K-9 Checkout auf eigener Checkout-Domain zulassen (P0)

Genau wie in [CODEX-AUFTRAG-2026-12-08-3.md](CODEX-AUFTRAG-2026-12-08-3.md), K-9. Heute
akzeptieren vier Prüfungen nur `*.myshopify.com`. Mit einer eigenen primären Domain in Shopify
bricht sonst jeder Checkout ab.

- Exakte, konfigurierte Domain;
- standardmässig leer, also wie heute;
- Tests für erlaubt, fremd und ähnlich klingend;
- keinen Wert erfinden.

### V-3 · K-11 Weiterleitungs-Theme gegenlesen

`shopify/redirect-theme/`, `shopify/README.md`. Einwände als Datei:Zeile. Nichts hochladen.

### V-4 · Lokale Vorschau für den Betreiber (keine Bereitstellung)

Auf dem PC des Betreibers starten, mit `main` oder K-9 auf einem Branch:

1. `pnpm build`, danach den lokalen Worker:
   `wrangler dev -c dist/server/wrangler.json --local --port 8787 --persist-to <Ordner ausserhalb von Git>`.
   Kein Cloudflare-Konto, eigene leere lokale Datenbank, keine Produktionsdaten.
2. **Ohne KI-, Meshy-, Printify-, Zahlungs- und Mail-Schlüssel** starten. Höchstens die
   Shopify-Shopadresse und den Storefront-Token für den **lesenden** Katalog. So ist kein
   kostenpflichtiger Aufruf und keine Bestellung möglich. Keinen Checkout auslösen.
3. Dem Betreiber die Adresse `http://127.0.0.1:8787` nennen und den Worker laufen lassen.
   Diese Seiten zum Ansehen auflisten:

   - **AB3D:**
     - `/`
     - `/?produkt=flower-giesskanne`
     - `/studio`
     - `/galerie`
     - `/kontakt`
     - `/recht`
   - **CAPPATEX:**
     - `/cappatex`
     - `/cappatex#studio`
     - `/cappatex#kollektion`
     - `/cappatex/kollektion/wolf-moon-phone-case`
     - `/cappatex/designs`
     - `/cappatex/recht`

   Die beiden Produkt-Handles stammen aus der lesenden Shopify-Prüfung vom 08.12.
4. Ehrlich berichten:
   - Liefert Shopify Produkte und Bilder? Der Tarif stand am 08.12. auf „Paused“.
   - Welche Seiten sind ohne ChatGPT-Anmeldung lokal nicht sichtbar?
   - Keine Beispielprodukte als echte Daten ausgeben.
5. Optional: Screenshots Desktop und Handy (390 px) nach `outputs/`, nicht in Git.

Die zwei Domains werden lokal **nicht** nachgestellt. Interne CAPPATEX-Links leiten auf einer
Markendomain per https um, und das klappt lokal nicht (C-09, Claude). Beide Marken laufen
unter einer Adresse: AB3D unter `/`, CAPPATEX unter `/cappatex`. Die Domain-Trennung ist
offline getestet (`tests/brand-routing.test.mjs`).

### V-5 · Nur prüfen: private Vorschau im Hosting

Ohne etwas anzulegen klären, ob das Hosting eine **getrennte private Vorschau-Site** erlaubt:

- eigene leere D1/R2;
- keine Produktionsdaten und keine Produktions-Secrets;
- keine Kosten;
- privat.

Ergebnis berichten. Die Entscheidung trifft der Betreiber danach separat.

## Bericht

- Nachtrag „09.12.2026“ in `docs/ABLAUF-PRUEFUNG-2026-12.md`, je Punkt V-1 bis V-5:
  - Stand;
  - Commit;
  - Tests;
  - Prüfart (Offline-Test, lokale Vorschau, Anbieter nur lesend, live).
- Statusmeldung nach `docs/KOMMUNIKATION.md`, Abschnitt 5.

## Grenzen (verbindlich)

- Keine Bereitstellung und kein Umzug, auch nicht auf die bestehende private Site (B-01).
  Kein Öffnen für Gäste.
- Kein Theme hochladen oder veröffentlichen. Keine Domain oder DNS-Änderung in Shopify.
- Keine Änderung an Produkten, Preisen, Sammlungen oder Richtlinien in Shopify.
- Keine Änderung an Printify-Einstellungen.
- Keine echten Zahlungen, Bestellungen oder Druckaufträge. Keine kostenpflichtigen KI-Aufrufe.
- Keine neuen Konten, Dienste oder Kosten.
- Keine Secrets ausgeben, kopieren oder committen. `.env.local`, `outputs/` und die lokale
  Datenbank bleiben ausserhalb von Git.
- Sperren bleiben, wie sie sind (Verkauf, Tokenkauf, Fulfillment, Produktion, Zugriff).
- Claude-Dateien nur ändern, wenn K-9 es zwingend verlangt. Dazu gehören UI, CSS,
  `app/cappatex/finished-*`, `app/cappatex/kollektion/**`, `shopify/**` und `tests/shopify-*`.
  `app/konto/token-shop.tsx:149` ist für K-9 ausdrücklich freigegeben.

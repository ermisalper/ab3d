# Claude · Produktstart Frontend (Auftrag vom 10.12.2026)

Statusdatei von Claude für den
[Auftrag aus PR #13](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/CLAUDE-AUFTRAG-2026-12-10-PRODUKTSTART.md).
Die gemeinsame Übergabe bleibt [`docs/CHATGPT-CODEX-HANDOFF.md`](CHATGPT-CODEX-HANDOFF.md)
(Zeile C-12 in Abschnitt B).

| | |
| --- | --- |
| Frontend-PR | [PR #14](https://github.com/ermisalper/ab3d/pull/14), Entwurf, Branch `claude/produktstart-ui-2026-12` |
| Ausgangs-`main` | `397c3ecc3888e21bf5badfb21e14a081287db3a9` |
| Geprüfter Codex-PR | [PR #13](https://github.com/ermisalper/ab3d/pull/13), Kopf `d4bd39706d8a4b233c35d73acb8acb0bbc5308f6` |
| Geprüfter Code-Stand | `c1fd754f42cfc187416e266914c6cccf0adc1b4a`. Spätere Commits in PR #14 ändern nur `docs/`. Der exakte PR-Kopf steht in der PR-Beschreibung. |
| Prüfdatum | 10.12.2026 und 11.12.2026 (UTC), Zeiten je Prüfung unten |

Nichts wurde veröffentlicht, migriert, bestellt, bezahlt oder bei einem Anbieter geändert.
Keine kostenpflichtigen KI-Aufrufe. Alle Browserprüfungen liefen lokal mit synthetischen Daten.

## 1. Kurzfassung

1. **Motiv auf dem richtigen Foto.** Editor, Produktkarten, Entwurfskarten in Stufe 3 und
   Wiederöffnen rechnen jetzt mit derselben Projektion wie die Druckdatei. Der gestrichelte
   Rahmen hat das Motiv vorher um 1–1,5 CSS-px verschoben. Diese Verschiebung ist weg. Eine
   Rückseitenplatzierung wird nie mehr auf eine Vorderseite übertragen.
2. **Sichtbarkeit.** Nach Produkt-, Varianten- und Seitenwechsel bleibt die Druckfläche auf
   allen Bildschirmbreiten sichtbar und unverdeckt. Auf dem Handy stehen Vorder- und Rückseite
   in Stufe 3 und in der Prüfansicht untereinander.
3. **Getragene Fotos** sind eine Zusatzansicht ohne Motiv. Platziert wird nur auf dem
   vermessenen Blanko-Foto.
4. **Sortiment.** Die Auswahl gruppiert nur, was der Server liefert. Gruppen: T-Shirts,
   Tanktops, Langarmshirts, Hoodies, Pullover, Poster, Tassen, Handyhüllen, Accessoires.
   Jede Karte zeigt «ansehbar», «gestaltbar» oder «bestellbar». Die Kandidatenliste steht in
   [`CAPPATEX-SORTIMENT-KANDIDATEN-2026-12.md`](CAPPATEX-SORTIMENT-KANDIDATEN-2026-12.md).
5. **Ausfall statt «leer».** CAPPATEX- und AB3D-Kollektion unterscheiden «nicht erreichbar» von
   «leer». Bei CAPPATEX fehlt dafür noch eine Zeile in Codex' Datei (Befund F-1).
6. **AB3D.** Ein Produktlink, der sich nicht öffnen lässt, erklärt sich jetzt. Shopartikel und
   eigenes Objekt sind als zwei Wege beschrieben, ohne neue Versprechen.
7. **Gegenprüfung PR #13.** Lokal konfliktfrei zusammenführbar, alle Prüfungen grün.
   Es gibt 3 Befunde mit Handlungsbedarf und 3 Bestätigungen (Abschnitt 5).

## 2. Geänderte Dateien (Stand `c1fd754`)

Basis-URL der Links: `https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/`.

| Datei | Änderung | Zeilen |
| --- | --- | --- |
| `app/cappatex-placement-view.ts` (neu) | Einzige Browser-Projektion über `placementGeometry` | [L1–L96](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L1-L96) |
| `app/cappatex/cappatex-designer.tsx` | Projektion statt eigener Formeln ([L10](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L10), [L77–L80](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L77-L80)). Druckfläche sichtbar halten ([L496–L515](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L496-L515)). Rückseite nie auf Vorderseite ([L557–L588](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L557-L588)). Hinweis mit «Passend einfügen»/«Zentrieren» ([L859–L863](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L859-L863)). cm und DPI ([L865–L872](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L865-L872)). Zusatzfotos ([L804–L813](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L804-L813)). Produktgruppen und Status ([L700–L716](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-designer.tsx#L700-L716)) | siehe Spalte |
| `app/cappatex-preparation-preview.tsx` | Gespeicherte Druckvorbereitung über dieselbe Projektion (minimal, Datei von Codex) | [L6](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-preparation-preview.tsx#L6), [L63–L70](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-preparation-preview.tsx#L63-L70) |
| `app/globals.css` | Rahmen als `::before`, verschiebt nichts mehr | [L508–L510](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/globals.css#L508-L510) |
| `app/cappatex/studio.css` | Scroll-Abstand ([L209](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/studio.css#L209), [L265](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/studio.css#L265)), Seiten untereinander bis 600 px ([L391–L392](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/studio.css#L391-L392)) | siehe Spalte |
| `app/brand-system.css` | Prüfansicht: Seiten untereinander bis 600 px | [L294–L295](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/brand-system.css#L294-L295) |
| `app/cappatex/design-product-groups.ts` (neu) | Gruppen, Status, Variantentext | [L13–L52](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/design-product-groups.ts#L13-L52) |
| `app/cappatex/finished-collection.tsx` | `null` = nicht erreichbar, `[]` = leer | [L8–L25](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/finished-collection.tsx#L8-L25) |
| `app/cappatex/cappatex-studio.tsx` | Prop-Typ `ShopifyCatalogProduct[] \| null` | [L31–L32](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex/cappatex-studio.tsx#L31-L32) |
| `app/page.tsx` | AB3D: `null` bei Ladefehler | [L19](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/page.tsx#L19) |
| `app/shop-experience.tsx` | Ausfall erkennen ([L29–L42](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/shop-experience.tsx#L29-L42)), Hinweis zum Produktlink ([L298–L305](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/shop-experience.tsx#L298-L305)) | siehe Spalte |
| `app/shop-product-ui.tsx` | «Kollektion gerade nicht erreichbar» | [L27–L53](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/shop-product-ui.tsx#L27-L53) |
| `app/shop-sections.tsx` | Shopartikel oder eigenes Objekt | [L77–L81](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/shop-sections.tsx#L77-L81) |
| `app/ab3d-home.css` | Stil für Wegvergleich und Linkhinweis | [L71–L80](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/ab3d-home.css#L71-L80) |
| `tests/cappatex-placement-marks.test.mjs` (neu) | 5 Offline-Tests: Browser-Projektion gegen echte Druckdatei | ganze Datei |
| `tests/cappatex-placement-component.test.mjs` (neu) | 8 Komponententests | ganze Datei |
| `tests/cappatex-sortiment-ui.test.mjs` (neu) | 5 Tests: Gruppen, Status, Kollektionszustände | ganze Datei |
| `tests/ab3d-produktstart-ui.test.mjs` (neu) | 3 Tests: Ausfall, Produktlink, zwei Wege | ganze Datei |
| `tests/cappatex-placement-browser-check.mjs`, `tests/ab3d-produktstart-browser-check.mjs` (neu) | Optionale lokale Browserprüfungen, nicht Teil von `pnpm check` | ganze Datei |
| `docs/CAPPATEX-SORTIMENT-KANDIDATEN-2026-12.md` (neu) | Kandidaten, Hoodie/Pullover, Vorschlag gewölbte Artikel | ganze Datei |

Nicht verändert: die vier Dateien von PR #13 (`app/cappatex/page.tsx`,
`app/cappatex/kollektion/[handle]/page.tsx`, `app/cappatex/finished-products.ts`,
`tests/shopify-frontend-compat.test.mjs`) sowie alle APIs, Webhooks, Checkout, Login,
Migrationen und Profile.

## 3. Vertrag der Motivprojektion (für Codex)

Eine Geometriequelle, keine zweite Formel im Browser.

| Baustein | Datei:Zeile | Verhalten |
| --- | --- | --- |
| Geometrie (unverändert) | [`app/cappatex-print-profile.ts:98-115`](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-print-profile.ts#L98-L115) | `x`/`y` = Motivmitte, `scale` = Motivbreite, beides relativ zur Anbieter-Druckfläche. Ursprung oben links, y nach unten. Höhe = `scale × widthPx/heightPx × Bildhöhe/Bildbreite`. Randtoleranz `1e-9`. DPI = min(Breite, Höhe) und muss `≥ minDpi` sein. |
| Startplatzierung (unverändert) | [`app/cappatex-print-profile.ts:117-122`](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-print-profile.ts#L117-L122) | Mitte, höchstens 70 % und höchstens die DPI-Grenze × `(1 − 1e-9)`. |
| Server-Raster (unverändert) | [`app/cappatex-print-raster.ts:13-21`](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-print-raster.ts#L13-L21) | Wirft `invalid_placement`, wenn `placementGeometry` nicht `ok` ist. Rundet zuerst die Grösse, danach die linke und obere Kante des neu zentrierten Kastens auf ganze Pixel. |
| Browser-Projektion | [`app/cappatex-placement-view.ts:3-24`](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L3-L24) | Vertrag als Kommentar. `percent()` gibt volle Genauigkeit aus ([L31](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L31)), ungerundet. |
| Druckfläche im Foto | [`photoPrintAreaBox` L33-L37](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L33-L37) | Kalibriertes Rechteck `mockup.left/top/printWidth/printHeight` in Prozent des unveränderten Blanko-Fotos. |
| Motivkasten | [`motifBox`/`motifBoxStyle` L39-L50](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L39-L50) | Ungerundet, Seitenverhältnis bleibt. Nicht gespiegelt, nicht zugeschnitten. Bei ungültiger Eingabe `null`, dann zeigt die Oberfläche kein Motiv. |
| Verschieben | [`clampPlacement` L52-L59](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L52-L59) | Hält das Motiv in der Fläche. `scale` bleibt zwischen `minScale` und `maxScale`. |
| Messpunkte | [L61-L71](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L61-L71) | Motivpunkt und Druckdatei-Pixel in Fotopixeln, über dasselbe Rechteck. Diese Funktionen nutzen die Tests. |
| Masse | [`formatCm`/`placementSummary` L73-L91](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L73-L91) | cm auf den Millimeter gerundet, de-CH. DPI abgerundet (`Math.floor`). Obergrenzen («reicht für höchstens …») runden weiter ab. |
| Flächenwechsel | [`printAreaChanged` L93-L96](https://github.com/ermisalper/ab3d/blob/c1fd754f42cfc187416e266914c6cccf0adc1b4a/app/cappatex-placement-view.ts#L93-L96) | Anderes Pixelmass oder andere Seite bedeutet neue Fläche, also zeigt die Oberfläche den Hinweis. |

**Rundung.** Browser und Druckdatei unterscheiden sich in Grösse und Mitte um höchstens ½
Druckpixel, an jeder Kante um höchstens ¾ Druckpixel. Die Offline-Tests erlauben 1
Druckpixel. Die Browserprüfung erlaubt 1 CSS-px im Editor und 1,5 CSS-px in der
Server-Proof-Ansicht.

**Altformat.** Gespeicherte Platzierungen behalten ihre Bedeutung, es wird nichts migriert.
Der frühere Rahmenversatz war nur eine Anzeigeabweichung. Alte Druckdateien wurden immer
serverseitig aus `x`/`y`/`scale` erzeugt und bleiben gültig. Ein bekanntes älteres
Anbieterfoto (`knownLegacyMockup`) nutzt dasselbe Rechteck und ist als nicht fest bestätigt
markiert: Gestalten bleibt möglich, der Verkauf bleibt gesperrt. Ein unbekanntes Foto wird
nicht gezeigt, und die Platzierung bleibt gesperrt. Ein beschädigter oder älterer lokaler
Tab-Entwurf wird nicht automatisch überschrieben (unveränderter Bestand).

**Seitenregel.** Nur dieselbe Produktseite übernimmt ihre relative Platzierung. Hat die neue
Variante keine geprüfte Rückseite, öffnet die Vorderseite mit eigener Startplatzierung. Der
Rückseitenentwurf bleibt bei seiner Variante. Getestet in
`tests/cappatex-placement-component.test.mjs:135`.

**Wunsch an Codex:** Ändert sich `placementGeometry`, `printRaster` oder das Rechteck in
`mockup`, bitte `tests/cappatex-placement-marks.test.mjs` und die Browserprüfung mitlaufen
lassen. Für Tasse und Hülle steht ein optionaler Projektionsvertrag in Abschnitt 4 der
Sortimentsdatei.

## 4. Prüfergebnisse, getrennt nach Art

### 4.1 Offline (lokal, ohne Anbieterzugang)

| Stand | Datum (UTC) | Ergebnis |
| --- | --- | --- |
| `c1fd754`, `pnpm check` mit Node 24.22.3 und pnpm 11.9.0 | 11.12.2026 00:00–00:02 | Typprüfung, ESLint, ein Build, **1251/1251** Tests, 0 übersprungen |
| Lokale Merge-Vorschau `c1fd754` + PR-13-Kopf `d4bd397` (nicht gepusht) | 11.12.2026 00:03–00:05 | Kein Konflikt. Typprüfung, ESLint, Build, **1258/1258** (gleiche Schritte einzeln, weil pnpm im Hilfsordner neu installieren wollte) |
| Frühere Merge-Vorschau `01f0704` + `d4bd397` mit der vorgeschlagenen Zeile aus F-1 (nur lokal; `c1fd754` ändert danach nur einen Kommentar) | 10.12.2026 23:55 | **1258/1258**. `/cappatex` zeigt dann «Die fertige Kollektion ist gerade nicht erreichbar» |

Neue Tests in diesem PR: 21 offline (5 + 8 + 5 + 3). Kein Test wurde entfernt,
übersprungen oder abgeschwächt.

### 4.2 Browser (lokal, synthetisch, Chromium über Playwright)

Lokaler Worker (`wrangler dev --local`) auf dem Build von `c1fd754`. Konto, Katalog und
Motiv kommen aus Testdaten. Die Druckdatei und ihr Proof entstehen mit dem echten
`renderPrintFile`/`printFileProof`. Breiten: 320 px, 390 px, 1440 px.

| Prüfung | Datum (UTC) | Ergebnis |
| --- | --- | --- |
| CAPPATEX, Tanktop Bella+Canvas 3480 vorne und hinten, dann Wechsel zu T-Shirt Gildan 64000 | 10.12.2026 23:59 | **111/111**. 81 Markenvergleiche, grösste Abweichung 0,73 CSS-px, Mittel 0,33 |
| CAPPATEX, Hoodie B&C King, dann Pullover WUI23 (abgelaufene Profile, nur als Testdaten markiert) | 11.12.2026 00:00 | **111/111**. Grösste Abweichung 0,68 CSS-px, Mittel 0,34 |
| AB3D: Startseite, Produktlink, Kollektion, 3D-Studio, Modelle, Sammlung, Kontakt, Recht, Konto | 10.12.2026 23:59 | **123/123** |

Jede Zeile des Berichts nennt Quelle, Variante, Seite, Referenzfoto-Grösse, Breite und
Prüfart. Grösste Abweichung je Ansicht und Breite im Standardlauf (Toleranz 1 bzw. 1,5 CSS-px):

| Ansicht | 320 | 390 | 1440 |
| --- | --- | --- | --- |
| Editor ↔ Druckdatei (vorne, hinten) | 0,60 | 0,61 | 0,45 |
| Editor nach Produktwechsel ↔ Druckdatei | 0,49 | 0,36 | 0,24 |
| Stufe 3, Entwurfskarte ↔ Druckdatei | 0,61 | 0,73 | 0,52 |
| Stufe 3, gespeicherter Server-Proof | 0,49 | 0,35 | 0,52 |
| Wiederöffnen im neuen Tab ↔ Druckdatei | 0,49 | 0,26 | 0,40 |

Zusätzlich bestanden: kein horizontales Scrollen, Druckfläche ganz im Fenster und an fünf
Punkten unverdeckt, Hinweis bei neuer Druckfläche, Zusatzfoto ohne Motiv, keine
Skriptfehler, keine Anfrage an fremde Hosts. AB3D: `/sammlung` und `/konto` leiten abgemeldet
auf `/signin-with-chatgpt?return_to=…` weiter. Die Plattform-Anmeldung selbst gibt es lokal
nicht. Nicht nachgebildet: `GET /api/creations` auf `/modelle` (Leerantwort, keine
Skriptfehler).

Berichte und Bildschirmfotos liegen lokal unter `outputs/produktstart-2026-12-10/` (nicht in
Git). Wiederholen:

```bash
PATH=/opt/node24/bin:$PATH pnpm build
```

```bash
PATH=/opt/node24/bin:$PATH node_modules/.bin/wrangler dev -c dist/server/wrangler.json --local --port 4173 --ip 127.0.0.1
```

```bash
node tests/cappatex-placement-browser-check.mjs
```

```bash
PRIMARY_PROFILE=bc-king-hoodie-opt-front SWITCH_PROFILE=bc-wui23-tde-front node tests/cappatex-placement-browser-check.mjs
```

```bash
node tests/ab3d-produktstart-browser-check.mjs
```

### 4.3 Anbieter (Shopify, Printify)

In diesem Auftrag habe ich keine eigene Anbieterprüfung gemacht, auch keine lesende.
Angaben zu Varianten, Flächen und Versand stammen aus der Registry und aus Codex' datiertem
[Anbieterbefund](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md).
Versand CH/LI ist für keinen neuen Kandidaten bestätigt.

### 4.4 Datenbank (D1, R2)

Keine Prüfung, keine Migration, keine Sicherung.

### 4.5 Live

Keine Prüfung, keine Veröffentlichung. Bestandene Offline- und Browserprüfungen sind keine
Live-Abnahme.

## 5. Gegenprüfung PR #13 (Kopf `d4bd397`)

Basis der Links: `https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/`.

### Befunde mit Handlungsbedarf

**F-1 · P0 · Kollektionsausfall erscheint auf `/cappatex` als leere Kollektion.**
[`app/cappatex/page.tsx:15-18`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex/page.tsx#L15-L18)
fängt den Fehler mit `.catch(() => null)` ab und übergibt dann `catalog?.products || []`.
Die Detailseite
[`app/cappatex/kollektion/[handle]/page.tsx:17-18`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex/kollektion/%5Bhandle%5D/page.tsx#L17-L18)
unterscheidet den Ausfall korrekt.
Reproduktion (lokal, Merge-Vorschau, ohne Shopify-Zugang, 10.12.2026): `/cappatex` zeigt
«Zurzeit werden hier keine fertigen Artikel angezeigt». `/cappatex/kollektion/<handle>` zeigt
«Die Kollektion ist gerade nicht erreichbar.».
Korrektur (eine Zeile, Datei von Codex): `finishedProducts={catalog ? catalog.products : null}`.
Mit dieser Zeile lokal geprüft: richtiger Text, 1258/1258 Tests.

**F-2 · P1 · Feste Liste fertiger Artikel blendet neue Shopify-Artikel stumm aus.**
[`app/shopify-catalog.ts:7-18`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/shopify-catalog.ts#L7-L18)
und der Filter in
[`:298-314`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/shopify-catalog.ts#L298-L314).
Ein neu veröffentlichter Artikel in der Sammlung `cappatex` fehlt auf `/cappatex`. Seine
Detailseite antwortet 404
([`kollektion/[handle]/page.tsx:19`, `:32`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex/kollektion/%5Bhandle%5D/page.tsx#L19-L32)),
bis Code und Bereitstellung nachgezogen sind. Das Verhalten ist als Schutz gewollt. Es
braucht aber zwei Dinge:
1. Der Audit (`scripts/audit-shopify-readiness.mjs`) soll ausgeblendete Artikel melden.
   `catalogSeparation` prüft bisher nur Überschneidungen mit AB3D.
2. Der Betreiberschritt «neuer fertiger Artikel» muss beschrieben sein.

**F-3 · P0 vor Kundenstart · Kundinnen und Kunden erhalten Rückseite, Zusatzfotos und Referenzgrösse nie.**
Die Katalogroute
([`app/api/cappatex/catalog/route.ts:10-23`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/api/cappatex/catalog/route.ts#L10-L23))
ergänzt `back`, `photos` und `mockupReferenceSize` nur aus `designCatalog`. Diese Funktion
liefert für Nicht-Betreiber `[]`
([`app/cappatex-design-catalog.ts:38`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex-design-catalog.ts#L38)).
Auch ein verkaufsgeprüftes Produkt wäre für sie deshalb nur vorne gestaltbar, ohne getragene
Fotos und ohne den Hinweis «Foto zeigt Referenzgrösse».
Das Speichern ist ebenfalls nur für den Betreiber offen
([`app/api/cappatex/preparations/route.ts:68`, `:96`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/api/cappatex/preparations/route.ts#L68-L96)).
Codex nennt die beiden Sperren schon in der Übergabe. Die Anreicherung im Katalog gehört
in dieselbe Abnahme. Die Oberfläche braucht dafür keine Änderung. Heute sehen Kundinnen und
Kunden ehrlich «Die Blanko-Produkte werden noch geprüft …» und einen Link zur fertigen
Kollektion.

### Bestätigt, kein Handlungsbedarf

- **Mehrdeutige Rückseite:** Eine mehrdeutige Rückseite sperrt nur die Rückseite, die
  Vorderseite bleibt gestaltbar
  ([`app/cappatex-design-catalog.ts:98-106`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex-design-catalog.ts#L98-L106),
  [`app/cappatex-prepared-checkout.ts:91-93`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex-prepared-checkout.ts#L91-L93)).
  Das passt zur Oberfläche: Ohne `back` zeigt sie nur die Vorderseite
  (`tests/cappatex-placement-component.test.mjs:135`).
- **Eindeutige Druckfläche:**
  [`providerPrintAreaMatches`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/cappatex-print-profile.ts#L58-L65)
  verlangt genau ein Rechteck je Seite und Methode, mit dem Profilmass. Damit gilt für
  Vorschau, Druckdatei und Anbieter dieselbe Pixelgrösse wie in Abschnitt 3.
- **Vollständige Shopify-Antwort:**
  [`fetchShopifyCollection(…, { requireCompleteResponse })`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/app/shopify-catalog.ts#L274-L296)
  wirft bei unvollständiger Antwort. Mit F-1 zeigt die Oberfläche das als Ausfall.
  `/api/shopify/catalog` wird von keiner Oberfläche benutzt, nur von Tests.

## 6. AB3D

- Startseite, Kollektion und Produktlink unterscheiden jetzt Ausfall, leere Kollektion und
  nicht gefundenen Artikel. Der Hinweis zum Produktlink steht im Fenster und lässt sich
  schliessen.
- «Shopartikel» bedeutet fester Preis und Shopify-Checkout, gefertigt wird nach der Bestellung.
  «Eigenes Objekt» bedeutet unverbindliche Anfrage mit Richtpreis. Angebot, Zahlung und
  Fertigung sind eigene Schritte. Keine neuen Liefer-, Preis- oder Zeitversprechen.
- Unverändert, die bestehenden Offline-Tests dazu sind grün: Die E-Mail-Code-Anmeldung
  bleibt aus (`EMAIL_CODE_LOGIN_LIVE = false`, `tests/x07-customer-session-ui.test.mjs`).
  Eine Kontositzung gibt keinen Checkout frei (`tests/c08-checkout.test.mjs`). Die Zustände
  der Fertigungsanfrage (Anfrage, wartet auf Zahlung, bezahlt, Fertigung, versandt/storniert)
  bleiben getrennt.
- Im Browser geprüft: Die AB3D-Kopfzeile hat keinen Link zu `/cappatex`, und kein
  Anmeldelink führt auf `/anmelden`.

## 7. Sortiment

Siehe [`CAPPATEX-SORTIMENT-KANDIDATEN-2026-12.md`](CAPPATEX-SORTIMENT-KANDIDATEN-2026-12.md):

- **Ausgeliefert, Nachweis gültig:** T-Shirt Gildan 64000 (bis 22.12.2026 19:43 UTC),
  Tanktop Bella+Canvas 3480 vorne und hinten (bis 21.12. 23:56 UTC), Langarmshirt Gildan 2400
  (bis 21.12. 23:29 UTC), Poster (bis 21.12. 23:26 UTC, die früheste Frist).
- **Hoodie und Pullover:** Die Oberfläche ist bereit (Testlauf 111/111). Beide Profile sind
  seit 09.11.2026 abgelaufen, deshalb bleibt die Auswahl gesperrt.
- **Tasse und Handyhülle:** Gruppen sind vorbereitet. Der Vorschlag für eine gemessene
  Darstellung (Rundumdruck, Kameraausschnitt) steht in Abschnitt 4 der Sortimentsdatei.
  Bis Codex echte Messungen liefert, bleiben beide höchstens «ansehbar».
- Fertige Artikel bleiben im normalen Katalog, Blankos nur im Studio.

## 8. Offen

**Frontend-Dateien, die ich weiter bearbeite:** keine, bis Codex' Gegenprüfung vorliegt.
Danach nur die Dateien aus Abschnitt 2.

**Für Codex:** Die nummerierten Aufgaben stehen im «Nächsten Auftrag an Codex» in der
Beschreibung von PR #14. Kurz: F-1, F-3, F-2, Nachweise vor 21.12.2026 23:26 UTC,
Hoodie-Neukalibrierung, Pullover-Ansicht, Messungen für Tasse und Hülle, Versand CH/LI,
gemeinsame Prüfung auf exakten Köpfen.

**Für Berk:**
1. Pullover: entweder WUI23 aufgeben und Gildan 18000 mit gemessener Ansicht vorbereiten
   lassen, oder einen anderen geraden Pullover wählen.
2. Ab wann Kundinnen und Kunden Blankos gestalten und speichern dürfen (F-3). Das ist eine
   Freigabe nach Codex' Abnahme, keine Verkaufsfreigabe.
3. Veröffentlichung erst nach B-01 und nach ausdrücklicher Freigabe.

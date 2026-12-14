# CAPPATEX · Sortiment, Kandidaten und gemessene Vorschau (Stand 10.12.2026)

Claude, Frontend-PR `claude/produktstart-ui-2026-12`. Grundlage: Auftrag
[`docs/CLAUDE-AUFTRAG-2026-12-10-PRODUKTSTART.md`, Abschnitt 3](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/CLAUDE-AUFTRAG-2026-12-10-PRODUKTSTART.md#L88-L125)
aus [PR #13](https://github.com/ermisalper/ab3d/pull/13) (Kopf `d4bd397`).

Dieses Dokument enthält **keine neue Anbieter-, Preis-, Versand- oder Verkaufsfreigabe**.
Alle Zahlen stammen aus dem Profilregister
[`app/cappatex-design-profiles.ts`](../app/cappatex-design-profiles.ts), aus
[`docs/CAPPATEX-MOCKUP-CALIBRATION.md`](CAPPATEX-MOCKUP-CALIBRATION.md) oder aus Codex'
[`docs/PRINTIFY-REVALIDIERUNG-2026-12.md`](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md#L9-L53)
(PR #13). Printify und Shopify waren aus dieser Umgebung nicht erreichbar. Ich habe sie
deshalb nicht selbst abgefragt. Codex ergänzt die SKU-/ID-Matrix, die aktuelle Anbieterprüfung
und den CH-/LI-Versand.

## 1. Was die Oberfläche zeigt

- **Nur was der Server liefert.** Der Studio-Katalog (`/api/cappatex/catalog`) liefert ausschliesslich
  Profile mit gültigem Vorschau-Nachweis. Die Oberfläche bildet daraus Gruppen und zählt nur
  gelieferte Produkte ([`app/cappatex/design-product-groups.ts`](../app/cappatex/design-product-groups.ts)).
  Eine Gruppe ohne gelieferte Produkte erscheint nicht.
- **Drei Stufen je Produktkarte:**
  - *ansehbar*: Der Server hat das Produkt geliefert.
  - *gestaltbar*: Mindestens eine gelieferte Variante ist verfügbar.
  - *bestellbar*: Zusätzlich gilt `purchaseReady === true` vom Server.

  Die Oberfläche leitet keine dieser Stufen aus dem Produktnamen ab
  ([Test](../tests/cappatex-sortiment-ui.test.mjs)).
- **Vorbereitete Gruppen:** Tassen und Handyhüllen. Sie erscheinen erst, wenn der Server ein solches
  Produkt mit eigener vermessener Vorschau liefert (siehe Abschnitt 4).
- **Fertige Artikel und Blankos getrennt:** Fertige Artikel stehen im normalen Katalog
  (`/cappatex#kollektion`, Produktseite `/cappatex/kollektion/<handle>`), Blankos nur im Studio.
  Die Kollektion unterscheidet jetzt «nicht erreichbar» (`null`) von «leer» (`[]`). Der
  Seitenlader in `app/cappatex/page.tsx` (PR-#13-Datei) übergibt bei einem Ladefehler noch `[]`.
  Gewünschter Einzeiler für Codex: `finishedProducts={catalog ? catalog.products : null}`.

## 2. Kandidatenliste

Legende Status: ✓ ja · ✗ nein · – trifft nicht zu.

### Vom Server geliefert, Nachweis noch gültig

| Produkt | Druck | Druckflächen | Mockup / Maske | Status | Quellen |
| --- | --- | --- | --- | --- | --- |
| **Gildan 64000 · T-Shirt** | DTG | Nur Vorderseite. S 3461×3955 px (293.0×334.9 mm); M 3839×4387 px (325.0×371.4 mm); L–2XL 4200×4800 px (355.6×406.4 mm). | Flaches Frontfoto je Farbe, Referenz L, Rechteck. | ansehbar ✓, gestaltbar ✓, bestellbar ✗ | [Register](../app/cappatex-design-profiles.ts#L56); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#separate-messung-der-white--und-black-frontfotos); [Revalidierung](../app/cappatex-design-profiles.ts#L696-L712) |
| **Bella+Canvas 3480 · Tanktop** | DTG | Vorderseite S 2362×2908 px; M 2717×3344 px; L–2XL 3071×3780 px. Rückseite S 1654×2067 px; M 2008×2510 px; L–2XL 2362×2953 px. | Front- und Rückfoto je Farbe, Rechteck. | ansehbar ✓, gestaltbar ✓, bestellbar ✗ | [Register](../app/cappatex-design-profiles.ts#L228); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#bellacanvas-3480-tanktop-rechteckige-frontfläche) |
| **Gildan 2400 · Langarmshirt** | DTG | Nur Vorderseite. S 3461×3955 px; M 3839×4387 px; L–5XL 4200×4800 px. | Frontfoto je Farbe, Rechteck. | ansehbar ✓, gestaltbar ✓, bestellbar ✗ | [Register](../app/cappatex-design-profiles.ts#L240); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#2026-10-10-langarmshirt-und-poster) |
| **Poster EU · Hochformat** | digital-printing | 8.3×11.7″: 2490×3510 px; 11.7×16.5″: 3510×4950 px. Papier Glossy oder Matte. | Eigenes Foto je Format und Papier. Vordergrund-Polygone für die Klammern, nur in der Vorschau. | ansehbar ✓, gestaltbar ✓, bestellbar ✗ | [Register](../app/cappatex-design-profiles.ts#L246); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#2026-10-10-langarmshirt-und-poster) |

Anbieter dieser vier Produkte:

- **Gildan 64000:** Blueprint 145, Provider 30 (OPT OnDemand).
- **Bella+Canvas 3480:** Blueprint 39, Provider 26 (Textildruck Europa).
- **Gildan 2400:** Blueprint 80, Provider 30.
- **Poster EU:** Blueprint 443, Provider 30.

Varianten mit gültigem Nachweis:

- **Gildan 64000:** 10 Varianten, White und Black, S–2XL, nur Vorderseite. Gültig bis 22.12.2026 19:43:51 UTC.
- **Bella+Canvas 3480:** 6 Vorderseiten und 6 Rückseiten. White S–2XL und Black S. Black M (24640) ist gesperrt. Gültig bis 21.12.2026 23:56:51 UTC.
- **Gildan 2400:** 14 Vorderseiten, White und Black. Gültig bis 21.12.2026 23:29:44 UTC.
- **Poster EU:** 4 Varianten, zwei Formate × zwei Papiere. Gültig bis **21.12.2026 23:26:10 UTC**. Das ist der früheste Ablauf.

Für alle vier gilt beim Versand nach CH und LI: **nicht bestätigt**
([PR #13, Revalidierung Z. 31–32](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md#L31-L32)).

### Registriert, aber nicht ausgeliefert

| Produkt | Druck | Druckflächen | Mockup / Maske | Warum gesperrt | Quellen |
| --- | --- | --- | --- | --- | --- |
| **B&C King · Hoodie** | DTG | Vorderseite: XS 3307×2418 px; S 3543×2591 px; M 3898×2850 px; L–4XL 4200×3071 px. Rückseite: XS 3307×3779 px; S 3543×4049 px; M 3898×4454 px; L–4XL 4200×4800 px. | Frontfoto ist ein Rechteck mit ±3 Fotopixeln je Kante. | Nachweis bis 09.11.2026 abgelaufen. Die Mockup-Bytes bei Printify haben sich geändert, deshalb muss die Geometrie neu vermessen werden. | [Register](../app/cappatex-design-profiles.ts#L222); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#bc-king-hoodie-separat-gemessene-frontfotos); [PR #13 Z. 26–28](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md#L26-L28) |
| **B&C WUI23 · Pullover** | DTG | Vorne und hinten je XS 3366×4230 px bis L–4XL 4606×5787 px. | Gerade Frontprojektion. | Nachweis abgelaufen. Printify listet 0 nutzbare Varianten, der Anbieter-Endpunkt antwortet mit HTTP 404. **Betreiberentscheid nötig.** | [Register](../app/cappatex-design-profiles.ts#L234); [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#bc-wui23-pullover-gerade-frontprojektion-10102026); [PR #13 Z. 14–18, 28](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md#L14-L28) |

Anbieter und Varianten:

- **King Hoodie:** Blueprint 517, Provider 30. 26 Vorderseiten und 26 Rückseiten registriert, Farben White, Black Pure, Navy und Red.
- **WUI23:** Blueprint 457, Provider 26. 15 Varianten mit Rückseite registriert.

Versand nach CH und LI: für beide nicht bestätigt.

### Nicht registriert

| Produkt | Druck | Druckflächen | Mockup / Maske | Stand | Quellen |
| --- | --- | --- | --- | --- | --- |
| **Gildan 18000 · Sweatshirt** | laut Kalibrierungsdokument Provider 26 | S 3319×3761 px; M 3909×4431 px; L–2XL 4500×5100 px. | Das einzige belegte Frontfoto ist **gewölbt**. Es braucht eine gemessene Projektion (Abschnitt 4). | Kein Profil im Register. In Printify sind 10 Varianten versteckt. Liegt als Entwurf in der unveröffentlichten Shopify-Blankokollektion. | [Kalibrierung](CAPPATEX-MOCKUP-CALIBRATION.md#gildan-18000-sweatshirt-gemessene-gekrümmte-fotoprojektion); [PR #13 Z. 14–18, 29](https://github.com/ermisalper/ab3d/blob/d4bd39706d8a4b233c35d73acb8acb0bbc5308f6/docs/PRINTIFY-REVALIDIERUNG-2026-12.md#L14-L29); [Printify-Katalog](https://printify.com/app/products/49/gildan/0054) |
| **EU-Keramiktasse** | vom Anbieter zu bestätigen | Rundumfläche vom Anbieter zu bestätigen. | Je Kameraansicht eine gemessene Zylinderprojektion (Abschnitt 4). | Nur Kandidat. | [Printify-Katalog](https://printify.com/app/products/441/generic-brand/ceramic-mug-eu/), verlinkt im Auftrag |
| **Tough Cases** | vom Anbieter zu bestätigen | Je Gerätemodell vom Anbieter zu bestätigen. | Kameraausschnitt und Sicherheitsbereich als Maske je Modell (Abschnitt 4). | Nur Kandidat. | [Printify-Katalog](https://printify.com/app/products/421/generic-brand/tough-cases), verlinkt im Auftrag |

Anbieter:

- **Gildan 18000:** Blueprint 49, Provider 26, Printify-Produkt `6ac946e23b3a3e64620a6ea2`.
- **EU-Keramiktasse:** Blueprint 441, Provider offen.
- **Tough Cases:** Blueprint 421, Provider offen.

Versand nach CH und LI: für alle drei nicht bestätigt.

Bei den Kandidaten sind Druckverfahren, Flächen und Provider ausdrücklich offen. Ich habe dafür
keinen Wert eingesetzt.

## 3. Hoodie und Pullover: Prüfung der Oberfläche

**Ergebnis:** Die Oberfläche ist für Hoodie (Vorder- und Rückseite) und Pullover bereit. Sie
bleiben bis zur Neuregistrierung gesperrt, weil der Server sie zu Recht nicht ausliefert.

- **Offline-Geometrie:**
  - [`tests/cappatex-placement-marks.test.mjs`](../tests/cappatex-placement-marks.test.mjs) prüft alle Registerseiten, auch die abgelaufenen.
  - Hoodie: Seitenverhältnis Fläche zu Fotorechteck innerhalb von 1 %. Das gilt vorne (4200/3071 zu 419/307) und hinten (4200/4800 zu 420/480).
  - Pullover: ebenso.
- **Browser, synthetisch, mit den gespeicherten Registerdaten als markierte Testdaten:**
  - Aufruf: `PRIMARY_PROFILE=bc-king-hoodie-opt-front SWITCH_PROFILE=bc-wui23-tde-front node tests/cappatex-placement-browser-check.mjs`.
  - Durchlauf: Hoodie White/L vorne und hinten, Stufe 3, Speichern, Wiederöffnen, dann Wechsel zum Pullover. Jeweils bei 320 px, 390 px und 1440 px.
  - Ergebnis: **111 von 111 Prüfungen bestanden**, grösste Markenabweichung 0.68 CSS-px.
  - Das belegt nur, dass die Oberfläche diese Geometrie richtig darstellt. Die Neuvermessung der geänderten Anbieterfotos belegt es **nicht**.
- **Hoodie, was Codex liefern muss:**
  - Die aktuellen Frontfotos und Rückfotos laden.
  - Die Rechtecke nach der Methode in `CAPPATEX-MOCKUP-CALIBRATION.md` neu messen.
  - Die neuen Fotos als bestätigte Mockup-Assets eintragen.
  - Die Revalidierung mit Datum eintragen.
  - Danach den obigen Browserbefehl wiederholen. Abnahmekriterium: 0 Abweichungen und Marken ≤ 1 CSS-px.
- **Pullover:** Betreiberentscheid. Entweder WUI23 aufgeben (404, 0 Varianten) und Gildan 18000 mit gemessener Projektion vorbereiten, oder einen anderen belegten geraden Pullover wählen.

## 4. Vorschlag: gemessene Darstellung für gewölbte Artikel

Gilt für Sweatshirt, Tasse und Handyhülle. Grundsätze:

- Die **Druckdatei bleibt flach.** Es gilt dieselbe Geometrie wie heute: `placementGeometry` und Server-Raster.
- Nur die **Fotodarstellung** bekommt eine gemessene Projektion. Das flache Rechteck wird nie auf ein unpassendes Foto gedehnt.
- Bis zur Abnahme existieren Beispiele nur als Testdaten in Tests und `outputs/`, nie in der Kundenauswahl.
- Ohne Projektion bleibt das Produkt *ansehbar*, aber nicht *gestaltbar*.

### 4.1 Gemeinsame Bausteine

- **Testmotiv:** Messraster in Druckpixeln der vollen Fläche, mit Kreuzmarken an bekannten Rasterpunkten (mindestens 5 × 5).
  - Die vier Quadranten haben je eine eigene Farbe.
  - Dazu kommt ein asymmetrischer Pfeil, damit Spiegeln, falsche Seite oder Naht sichtbar werden.
  - Erzeugung wie `motifPng` in [`tests/cappatex-placement-browser-check.mjs`](../tests/cappatex-placement-browser-check.mjs), auf einem ganzzahligen Raster.
- **Bezugspunkte:** Die Kreuzmarken, gemessen in der Anbieter-Vorschau derselben Kamera und Referenzgrösse, also im Printify-Editor mit «Fill to placeholder». Dazu die unveränderten Kantenpunkte des Blankofotos, wie in der bestehenden Kalibrierung.
- **Toleranz:**
  - Je Bezugspunkt höchstens **3 Fotopixel** auf 1200 × 1200, wie die bisherige Kanten-Arbeitsunsicherheit.
  - Im Browser höchstens 1 CSS-px zwischen Editor und Server-Proof, wie heute.
  - Punkte am Rand einer Wölbung werden getrennt ausgewiesen.
- **Separate Druckdatei:**
  - `renderPrintFile` erzeugt die volle flache Fläche unverändert.
  - Der Proof (`printFileProof`) wird für die Abnahme flach **und** projiziert gezeigt.
  - Beide Ansichten tragen dieselben Kreuzmarken.
- **Datenvertrag**, nur ein Vorschlag, Umsetzung nach Abstimmung:
  - Optionales Feld `mockup.projection`. Fehlt es, gilt das bisherige Rechteck.
  - `{ kind: "mesh", cols, rows, points: [[x, y], …] }`: Fotokoordinaten der Rasterpunkte, gemessen, nicht berechnet.
  - `{ kind: "cylinder", visibleU: [u0, u1], seamU, …gemessene Punkte }` für Tassenansichten.
  - Maskenpolygone in Druckpixeln für Ausschnitte.
  - Die Oberfläche zeichnet das Motiv stückweise über das Netz. Sie rechnet keine eigene Formel aus Name oder Produktart.

### 4.2 Sweatshirt Gildan 18000

- **Bekannte Messung:**
  - Aussenrahmen White 371/314/457/542, Black 371/314/459/542.
  - Seitenverhältnis −4.4 % bzw. −4.0 % gegenüber 4500/5100.
  - Obere Kante bis 18.21 px gewölbt, untere bis 8.09 px.
  - Seiten bis 18.21 px (links) bzw. 10.12 px (rechts) nach innen.
- **Vorschlag:**
  - Netzprojektion mit mindestens 5 × 5 gemessenen Punkten je Farbfoto.
  - Abnahme: Alle Kreuzmarken liegen ≤ 3 Fotopixel neben der Anbieter-Vorschau.
  - Der Hinweis «Stoffwölbung angenähert» bleibt sichtbar.
  - Die Prüfung der Rechteck-Seitenverhältnisse (0.01) wird **nicht** gelockert. Das Netz ersetzt das Rechteck nur für dieses Foto.

### 4.3 Tasse (Rundumdruck)

- **Editor:**
  - Zeigt die **abgerollte** volle Fläche als flache Arbeitsfläche, das entspricht der Druckdatei.
  - Naht und Henkelzone sind markiert, sobald der Anbieter sie belegt.
- **Je Kameraansicht** (vorne, hinten, links, rechts, soweit vom Anbieter belegt):
  - Der gemessene sichtbare Bereich `visibleU` mit den Kreuzmarken.
  - Testmotiv: senkrechte Farbstreifen bei bekannten u-Werten (0, 1/8 … 1) und ein asymmetrischer Pfeil, damit Laufrichtung und Spiegelung prüfbar sind.
- **Abnahme:**
  - Im mittleren 80-%-Bogen jeder Ansicht ≤ 3 Fotopixel.
  - Die Streifenreihenfolge stimmt.
  - Keine Marke erscheint in zwei Ansichten an widersprüchlicher Stelle.

### 4.4 Handyhülle (Kameraausschnitt)

- **Je Gerätemodell** eine eigene Variante mit Fläche, Anschnitt, Sicherheitsbereich und **Kamera-Maskenpolygon** aus der Anbietervorlage, in Druckpixeln.
- **Editor:**
  - Zeigt den Ausschnitt als nicht druckende Fläche und den Sicherheitsbereich als Linie.
  - Warnt, wenn deckende Motivpixel im Ausschnitt oder ausserhalb des Sicherheitsbereichs liegen.
  - Die Druckdatei bleibt die volle Fläche.
- **Testmotiv:** Eckfarben plus ein Zielring an der erwarteten Kameraposition.
- **Abnahme:**
  - Ring und Maskenkante in Editor, Proof und Anbieter-Vorschau ≤ 3 Fotopixel.
  - Bei falscher Modellzuordnung bleibt das Produkt gesperrt.

## 5. Offene Belege (Codex / Betreiber)

1. **Vor dem 21.12.2026 23:26 UTC:** Datierte Revalidierung der vier gelieferten Profile, Poster zuerst. Eine Teilprüfung allein verlängert keinen Nachweis.
2. **Versand:**
   - CH-/LI-Versand je Variante: erster und weiterer Artikel, Methode, Einschränkungen.
   - Pflichtetiketten und Trennung vom nativen Import.
3. **King Hoodie:** Neuvermessung der geänderten Fotos, danach den Browserbefehl aus Abschnitt 3.
4. **Pullover:** Betreiberentscheid WUI23 oder Ersatz. Gildan 18000 nur mit gemessener Projektion nach 4.2.
5. **Tasse und Hülle:**
   - Anbieterwerte lesen: Provider, Druckverfahren, Fläche, Kameraansichten, Masken.
   - Projektion nach 4.3 und 4.4 messen.
   - Erst danach ein Profil eintragen.

# Printify – nur lesende Erneuerungsprüfung

Am 10.12.2026 teilweise gegen Anbieter ausgeführt. Vor jeder neuen Prüfung den
Shop `23104859` und Shopify `1hagfh-b0.myshopify.com` bestätigen.
Keine Schlüssel anzeigen, keine Produkte, Preise, Profile oder Fristen automatisch ändern.

## Lesende Teilprüfung am 10.12.2026

- Die Printify-App öffnete im Shopify-Shop nach der Anmeldung. Der anschliessende
  API-Audit um 20:37 UTC bestätigte Shop `23104859`, CAPPATEX, Vertriebskanal
  Shopify. In Printify ist die Produktionsfreigabe für reguläre und
  personalisierte Bestellungen auf **Manual** gesetzt. Die Trennung vom
  nativen Bestellimport bleibt offen.
- Die Printify-Produktliste enthält sieben Blankos. Der Gildan-64000-Pilot
  steht mit 10 Varianten auf `Unpublished`. Auf `Hidden` stehen King Hoodie
  (26), Poster (4), Gildan 2400 (14), B&C WUI23 (0), Tanktop (6) und Gildan
  18000 (10). Die unveröffentlichte Shopify-Blankokollektion enthält vier
  Entwürfe: Pilot, Tanktop, King Hoodie und Gildan 18000.
- Für den Gildan-64000-Piloten stimmen alle zehn SKUs und die Shopify-Varianten-IDs
  mit der gespeicherten Zuordnung überein. Printify zeigte White und Black in
  S bis 2XL als vorrätig, mit Produktionskosten von USD 8.90. Shopify zeigt
  CHF 0.00 als Entwurfsplatzhalter. Produkt- und Varianten-IDs stehen im
  [Pilotnachweis](CAPPATEX-FIRST-BLANK.md#tatsächlich-gespeicherte-varianten-und-skus).
- Der API-Abgleich fand 34 Vorderseiten und sechs Tanktop-Rückseiten mit
  passenden Anbieter-/Variantenwerten und unveränderten Fotoreferenzen.
  Beim King Hoodie stimmen die abgefragten Varianten- und Flächendaten, die
  Mockup-Bildbytes haben sich geändert. Die Geometrie für die Fotos ist deshalb
  erneut zu vermessen. Der WUI23-Anbieter-Endpunkt liefert weiterhin HTTP 404.
  Gildan 18000 ist bisher kein Profil im geprüften Register.
- Der Storefront-Audit sieht keine Blankokollektion. Die zehn bestätigten
  Pilot-SKUs stammen aus dem Shopify-Admin. Aktuelle Anbieter-Versandprofile
  für CH/LI, Pflichtetiketten und die Importtrennung wurden dabei nicht bestätigt.
  Produktionsfreigaben und bestehende Ablaufdaten sind unverändert.

Lokaler bereinigter Nachweis `outputs/cappatex-catalog-audit-2026-12-10T20-37-12.311Z.json`.
SHA-256 `38feaec1b759dc0fbecef869908253b34d9e69b86e44b19a598d05afac6bd1b0`.

## Reihenfolge nach Ablauf des vorhandenen Vorschau-Belegs

### Nachprüfung am 11.12.2026 um 16:54 UTC

Der erneute lesende Lauf bestätigte die 34 Frontflächen und sechs
Tanktop-Rückseiten sowie ihre unveränderten Fotoreferenzen. Die
Shopify-Storefront lieferte keinen Zugriff auf `cappatex-selbst-gestalten`.
Der Versandlauf erfordert den separat konfigurierten
`PRINTIFY_CATALOG_API_TOKEN`, der lokal als Konfigurationsfeld fehlt.
Pflichtetiketten und Importtrennung haben noch keinen neuen Nachweis.
Die Ablaufzeiten unten bleiben bis zur vollständigen Abnahme bestehen.

Lokaler bereinigter Nachweis `outputs/cappatex-catalog-audit-2026-12-11T16-54-19.391Z.json`.
SHA-256 `1762cb2252ce0c5f90dcdc2f16831c20343cecadc9e75f76eb76036766c4550f`.

### Lesende Kontrolle am 14.12.2026

- **Shopify:** Die Blankokollektion enthält weiterhin vier Produktentwürfe und
  ist auf null Kanälen veröffentlicht. Alle zehn Pilotvarianten zeigen CHF 0.00
  als Platzhalterpreis und Shopify-Verfügbarkeit 0. Der aktive Tarif ist
  «Pause and Build». [Kollektion](https://admin.shopify.com/store/1hagfh-b0/collections/703531843958) · [Pilotprodukt](https://admin.shopify.com/store/1hagfh-b0/products/15925915418998) · [Tarif](https://admin.shopify.com/store/1hagfh-b0/settings/plan)
- **Printify:** Die über Shopify geöffnete App zeigt den verbundenen Shop
  `1hagfh-b0.myshopify.com`. Beim Gildan-64000-Pilotprodukt
  `6ac927b73b3a3e64620a53a3` wurden alle zehn SKU-Zeilen einzeln gelesen.
  Farbe, Grösse und SKU passen zur [bestehenden Zuordnung](CAPPATEX-FIRST-BLANK.md),
  alle zehn sind bei Printify auf Lager und kosten dort USD 8.90 in der
  Standard-Konfiguration. Das Produkt ist unveröffentlicht. Der weitere
  Katalog zeigt beim Tanktop und Sweatshirt jeweils eine Variante als nicht
  verfügbar. Für das Sweatshirt wurde die konkrete SKU nicht erneut geprüft.
- **Versand:** Shopify zeigt für CH CHF 9.00 bei CHF 0.00–79.99 und gratis
  ab genau CHF 80.00 im allgemeinen Profil. LI ist ein Entwurfsmarkt mit
  einer Zone ohne Tarif. OPT OnDemand veröffentlicht für «Unisex Softstyle
  T-Shirt» in der Zone inklusive CH und LI USD 8.49 für das erste und
  USD 1.19 für jedes weitere Stück. Die vollständige variantenbezogene
  API-Abfrage und die genehmigten CHF-Raten für konkrete CAPPATEX-Warenkörbe
  stehen aus. [Märkte](https://admin.shopify.com/store/1hagfh-b0/markets) · [Versandprofil](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/127390384502) · [Printify-Anbietertabelle](https://printify.com/shipping-rates/opt-ondemand/)
- **Produktion:** Die Printify-Optionen für normale und personalisierte
  Bestellungen stehen auf «Manual». Ob ein bezahlter Pilotartikel zusätzlich
  nativ importiert würde, braucht einen getrennten Nachweis. [Printify-Einstellungen](https://admin.shopify.com/store/1hagfh-b0/apps/printify/app/store/settings/order-settings)
- **Erneute Profilabnahme:** Der erste Beleg endet am 21.12.2026 um
  23:26 UTC, in Zürich am 22.12. um 00:26 Uhr. Diese lesende Kontrolle
  verlängert ihn nicht. Für den vollständigen API-Audit fehlt lokal das
  separat konfigurierte Feld `PRINTIFY_CATALOG_API_TOKEN`. Druckflächen,
  Fotokalibrierung, Pflichtetiketten und autorisierte Raten bleiben bis
  zur jeweiligen Abnahme gesperrt.

### Lesende Kontrolle am 22.12.2026, 17:42 UTC

- **Shopify:** Alle 75 im Register geführten Varianten stimmen mit ID, SKU, Farbe und
  Grösse überein. Sieben Blanko-Produkte stehen auf Entwurf, vier davon in der
  Blankokollektion mit null Kanälen. Der Pilot hat weiterhin CHF 0.00 und Bestand 0.
  Tarif «Pause and Build», keine Bestellungen, LI im Entwurf ohne Tarif.
  [Bereinigter Beleg](evidence/cappatex-shopify-admin-2026-12-22.json)
- **Printify:** Für den vollständigen neuen Audit fehlt die separate lokale
  Katalogberechtigung `PRINTIFY_CATALOG_API_TOKEN`.
- **Fristen:** Poster, Gildan 2400 und Tanktop sind am 21.12. abgelaufen, der Pilot
  endet am 22.12. um 19:43:51 UTC (20:43:51 Uhr Schweizer Zeit).
  35 Offline-Prüfungen zu Ablauf, Katalog und Versand bestanden.
- Die Übersicht je Seite steht in der
  [Pilot-Freigabeliste](PILOT-FREIGABELISTE-2026-12-22.md).

### Blankokollektion, Varianten und Versand am 11.12.2026

**Shopify-Kollektion.** Der Admin zeigt `CAPPATEX Selbst gestalten` unter
`703531843958`, mit Handle `cappatex-selbst-gestalten`, 0 veröffentlichten
Vertriebskanälen und vier Produkten im Entwurf. Der Storefront-Audit um
18:52 UTC konnte die beiden fertigen Kollektionen lesen. Für die Blankokollektion
lieferte er keine Daten. [Kollektion im Shopify-Admin](https://admin.shopify.com/store/1hagfh-b0/collections/703531843958)

**Varianten.** Alle 53 im Shopify-Admin gelesenen SKUs sind je Produkt im
Printify-Shop `23104859` genau einmal vorhanden. Live verfügbare Varianten mit
passender Farbe und Grösse sind unten separat ausgewiesen. Die native
Produktverknüpfung stammt aus Printifys `external.id`.

| Produkt | Shopify-ID | Printify-ID | SKU-Treffer | Passend und verfügbar | Native Verknüpfung |
| --- | --- | --- | ---: | ---: | --- |
| Gildan 64000 Pilot | `15925915418998` | `6ac927b73b3a3e64620a53a3` | 10/10 | 10/10 | Feld leer |
| Bella+Canvas 3480 Tanktop | `15926045540726` | `6ac948494e4b21bea10a38d4` | 7/7 | 6/7 | Stimmt |
| B&C King Hoodie | `15926043509110` | `6ac9455655a9ebcaa50bc346` | 26/26 | 26/26 | Stimmt |
| Gildan 18000 Sweatshirt | `15926044230006` | `6ac946e23b3a3e64620a6ea2` | 10/10 | 10/10 | Stimmt |

Tanktop Black/M `24640` bleibt wegen Verfügbarkeit und fehlender Bestätigung
der Anbieteroptionen gesperrt. Der Pilot hat im Admin 10 Varianten zu CHF 0.00
und 0 Bestand. SKU-Abgleich, Druckprofil, Produktveröffentlichung und
Bestellimport sind getrennte Prüfungen. Der Hoodie bleibt wegen abweichender
Fotodaten gesperrt, das Sweatshirt ist kein aktives Druckprofil im Register.

**Versand im Shopify-Admin.** CH ist als Markt aktiv. LI steht auf Entwurf und
fehlt in der Storefront-Lokalisierung. Alle zehn Pilotvarianten gehören zum
allgemeinen Profil. Darin kostet CH CHF 9.00 bis CHF 79.99 Warenwert und CHF 0.00
ab CHF 80.00. Die LI-Zone enthält keine Versandoption. Das separate
OPT-OnDemand-T-Shirt-Profil listet CH und LI, enthält den Piloten aber nicht.
[Märkte](https://admin.shopify.com/store/1hagfh-b0/markets) · [Allgemeines Profil](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/127390384502) · [OPT-T-Shirt-Profil](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/140227281270)

Die drei zugeordneten Printify-App-Profile führen CH und LI ausdrücklich in
der Standardversandzone. Die ersten beiden gespeicherten Gewichtsstufen sind
0–0,22 lb und 0,22–0,44 lb. Sie belegen die Konfiguration im Admin.

| Produkt | Shopify-App-Profil | 1. Stufe USD | 2. Stufe USD |
| --- | --- | ---: | ---: |
| Tanktop | [Textildruck Europa T-Shirt/Tanktop](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/140209750390) | 7.29 | 9.28 |
| B&C King Hoodie | [OPT OnDemand Hoodie/Sweatshirt](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/140209521014) | 10.89 | 13.28 |
| Gildan 18000 | [Textildruck Europa Hoodie/Sweatshirt](https://admin.shopify.com/store/1hagfh-b0/settings/shipping/profiles/140209684854) | 10.89 | 13.28 |

**Versand beim Anbieter.** Die öffentlichen Printify-Tabellen stützen die
bisherigen Standard-Versandpreise der Anbieter für die EFTA-Zone. Der frische
variantenbezogene Versand-GET bleibt wegen des fehlenden separaten Felds
`PRINTIFY_CATALOG_API_TOKEN` offen. Die Printify-Konditionen ersetzen weder
einen belegten CHF-Checkout-Tarif für den konkreten Warenkorb noch den fehlenden
aktiven Shopify-Markt für LI. [OPT OnDemand](https://printify.com/shipping-rates/opt-ondemand/) · [Textildruck Europa](https://printify.com/shipping-rates/textildruck-europa/)

**Bestellimport.** Der erweiterte Audit um 19:00 UTC prüfte `external.id`
für sechs registrierte Printify-Produkte. Das Feld war beim Gildan-64000-Piloten
leer und passte bei den übrigen fünf Produkten. Beim WUI23 ist die Produkt-ID
abrufbar, während die Variantenquelle weiter HTTP 404 liefert. Der registrierte
Audit enthält kein Gildan-18000-Profil. Die separate Prüfung der vier
Shopify-Entwürfe oben bestätigt dessen Produktverknüpfung.

Der Audit meldet `missing`, `matches_expected_product`, `different_product`
oder `unavailable`. Bei Abweichungen protokolliert er keine fremde ID. Auch ein
leeres Feld belegt keine Trennung auf Variantenebene. Printify kann Shopify-
Bestellungen importieren, und Varianten können separat für künftige Importe
verknüpft werden. Für den geplanten AB3D-API-Weg bleiben die Prüfung der
Importzuordnung pro Pilotvariante, der manuellen Produktion und die kontrollierte
Abnahme eines einzigen Entwurfs offen. [Printify und Shopify-Import](https://help.printify.com/hc/en-us/articles/10668688668689-What-should-I-keep-in-mind-when-selling-on-Shopify) · [Printify und Variantenverknüpfung](https://help.printify.com/hc/en-us/articles/4483617307665-How-can-I-import-orders-with-unsynced-products-into-Printify)

Bereinigte lokale Nachweise mit SHA-256 auf Prüfstand `039c27d`:

- `outputs/shopify-readiness-2026-12-11T18-52-05.574Z.json`
  `49e00233ac07c7e313de7bf139b78056c985d311b7021b917c00c784af7cb028`
- `outputs/cappatex-shopify-printify-options-2026-12-11T18-53-09.386Z.json`
  `973695d7fd78ddf151be87434421c1f937f162d494357e33392db630b96bd602`
- `outputs/cappatex-catalog-audit-2026-12-11T19-00-38.104Z.json`
  `5ff09a1cc4fa1650c4028d7534356bb72a558dba1d826a9d98d0710598116355`
  (Audit-Erweiterung aus PR #13, ohne erneute Foto- oder Versandprüfung).

Keine Shopify-/Printify-Einstellungen oder Freigaberegister geändert. Kein
Checkout ausgeführt und keine Veröffentlichungs- oder Profilfrist verlängert.

Quelle: `app/cappatex-design-profiles.ts`, `PREVIEW_REVALIDATIONS`; letzte belegte
Prüfung22.11.2026. Das sind historische Registerwerte, keine neue Bestätigung.

| Reihenfolge / Profil | bestehendes Ende UTC | tatsächlich registrierte Printify-Varianten / Seiten |
| --- | --- | --- |
| 1 `poster-eu-opt-front` |21.12.2026 23:26:10.675| Front62338,62339,62354,62355; keine Rückseite |
| 2 `gildan-2400-opt-front` |21.12.2026 23:29:44.482| Front33791,33792,33793,33794,33795,33796,33797,33798,33799,33800,64722,64723,77147,77171; keine Rückseite |
| 3 `bella-3480-tde-front` |21.12.2026 23:56:51.146| Front und Back jeweils24830,24829,24828,24831,24833,24641 |
| 4 `gildan-64000-opt-front` |22.12.2026 19:43:51.146| Front38163,38177,38191,38205,38219,38164,38178,38192,38206,38220; keine Rückseite |

34 Front- und6 Rückseiten-Varianten. Frühestes Ende in Zürich:
**22.12.2026 00:26:10.675 MEZ**. Prüfung rechtzeitig davor abschliessen.
Hoodie (abweichende Fotobytes), Pullover (historischer404), T-Shirt-/Langarmrückseiten
und Tanktop Black/M24640 bleiben gesperrt. Keine Ergänzung durch blosse Produktähnlichkeit.

### Pilotprüfung am 27.12.2026 · 18:47 UTC

Codex prüfte auf `85f037d` den von Berk bestätigten Pilot mit dem bereits
lokal hinterlegten Lesetoken «CAPPATEX Katalogprüfung». Der bestehende
Audit-Helfer war auf den Gildan 64000 bei OPT OnDemand begrenzt. Vier
Printify-GETs und zwei öffentliche Foto-GETs lieferten HTTP 200. Der
Shop `23104859` meldet CAPPATEX und Shopify. Produkt
`6ac927b73b3a3e64620a53a3`, Modell 145, Anbieter 30, unveröffentlicht.

| Grösse | Weiss | Schwarz | Front, DTG bei 300 dpi |
| --- | --- | --- | --- |
| S | 38163 | 38164 | 3461 × 3955 px |
| M | 38177 | 38178 | 3839 × 4387 px |
| L | 38191 | 38192 | 4200 × 4800 px |
| XL | 38205 | 38206 | 4200 × 4800 px |
| 2XL | 38219 | 38220 | 4200 × 4800 px |

Alle zehn Varianten sind aktiviert und verfügbar. Die SKUs, Grössen,
Farben und hinterlegten Shopify-GIDs stimmen mit dem
[Admin-Beleg vom 22.12.](evidence/cappatex-shopify-admin-2026-12-22.json)
überein. Der Shopify-Storefront-Abgleich war nicht Teil dieses Laufs.
Beide Frontfotos sind korrekt zugeordnet und bytegleich mit den
[Referenzdateien](evidence/cappatex-mockup-assets.json). Für jede Variante
bestätigt Printify den CH-Standardversand zu USD 8.49 für das erste und
USD 1.19 für weitere Exemplare. Der Produktpreis beim Anbieter beträgt
USD 8.90 gemäss Printify-Ansicht vom 26.12. und erneutem Produkt-GET.
Der Schweizer Shopify-Tarif bleibt offen. `external.id` fehlt beim
Pilotprodukt. Die tatsächliche Importtrennung ist noch zu prüfen.

Der weitere Produkt-GET um 18:48 UTC zeigt die bekannte Pflichtschicht
`text_layer.svg` (100 × 100 px, mittig, Skalierung 1, Winkel 0) unter
`neck` mit DTF. Die Ebene ist im gespeicherten Blanko für alle zehn
Varianten enthalten. In 20 lokalen Vergleichen akzeptierten beide
Entwurfsprüfungen die reine Vorderseite und wiesen dieselbe Antwort mit
zusätzlicher Nackenebene ab. 243 gezielte Offline-Tests bestanden.
Vor einer Freigabe sind Inhalt, Layout und die tatsächliche Antwort auf
einen individuellen Entwurf zu prüfen. Die Profilfrist bleibt abgelaufen.

Lokaler Prüfbericht `outputs/printify-gildan-pilot-2026-12-27T18-47-43-384Z.json`,
SHA-256 `de34c130f0d5ff3f998f7df0d23e1288c91d5b80e7144651f0643f616c03041e`.

**Ergänzung 27.12.2026, 18:51 UTC.** Ein weiterer Produkt-GET bestätigt
eine gemeinsame Druckfläche für die zehn aktiven Varianten. Neben Front und
Nacken sind Rücken und beide Ärmel leer. Für die Nackenebene sind weder
SVG-Inhalt noch Text im Produktdatensatz enthalten. Die Metadaten bestätigen
Position und Grösse, aber keinen unveränderten Inhalt. Vor einer Freigabe
braucht es den belegten Inhalt pro Grösse und die bestätigte Behandlung im
individuellen Entwurf. Die lokale Prüfung hält solche Vorlagen bereits im
Verkaufskatalog zurück. [Prüfung](../app/printify-catalog.ts#L30)

## Nach bestätigtem Zugang nur lesen

1. `GET /v1/shops.json`: richtige Shop-ID/Verknüpfung, keine fremden Shops übernehmen.
2. Je Produkt `GET /v1/shops/{shop}/products/{product}.json`: Produkt-, Blueprint-,
   Provider-ID, aktivierte verfügbare Varianten, SKU, Farbe/Grösse und Druckbereiche.
3. `GET /v1/catalog/blueprints/{blueprint}/print_providers/{provider}/variants.json`:
   jede registrierte Front-/Backvariante mit Position, Methode und Pixelabmessungen
   einzeln vergleichen; physische Masse/DPI-/Skalierungsgrenzen aus bestätigten Belegen.
4. Referenzfotos per GET ohne Zugangsdaten lesen: URL/Seite/Variante/Kamerabezeichnung,
   Byte-SHA256, Format und Bildabmessungen gegen `app/cappatex-mockup-assets.ts` prüfen.
   Gleiche Bytes bestätigen bestehende Geometrie; geänderte Bytes benötigen neue
   Messung von left/top/printWidth/printHeight und Sichtabnahme. Kein automatisches Reskalieren.
5. Shopify Admin und Storefront getrennt lesen: tatsächliche Produkt-/Varianten-GIDs,
   SKU, Optionen, Kollektion, Status, Verkaufskanal, Verfügbarkeit, CHF-Preis. Eindeutige
   Zuordnung zu exakt einer Printify-Variante; Konflikte bleiben blockiert.
6. Versand separat per GET der Provider-Versanddaten prüfen: exakte Variante,
   CH/LI, Währung, erster/weiterer Artikel, Methode und relevante Einschränkungen.
   Das ersetzt keine Shopify-Tarifbestätigung für den exakten Warenkorb und keine
   Genehmigung eines Verkaufspreises. Keine Währungsumrechnung oder Lieferfrist schätzen.
7. Pflichtetiketten/-layer, Bestellweg/native Importtrennung und manuelle Produktion
   als eigene Nachweise erfassen. Fehlende Belege bleiben ungeprüft/blockiert.

Nach B-03 kann Printify unabhängig vom Shopify-Adminzugang aus dem Projektordner
lesend geprüft werden:

```powershell
node scripts/audit-cappatex-catalog.mjs --printify-only --verify-shipping --verify-photos
```

Diese Variante erfordert den vorhandenen separaten Katalog-Lesetoken
`PRINTIFY_CATALOG_API_TOKEN`. Sie liest die registrierten Printify-Produkte,
Provider-Varianten, Standard-Versandprofile und Referenzfotos. Erst ein separat
bestätigter Shopify-Lesezugriff erlaubt es, `--printify-only` wegzulassen und die
festgelegte Storefront-Kollektionsabfrage einzubeziehen. Der datierte Bericht
wird unter `outputs/` abgelegt. Für den Versand wurden bislang nur simulierte
Antworten getestet. Die Teilprüfung oben verwendete den vorhandenen
Lesezugriff ohne Versandabruf.

`providerShipping` zeigt je registrierter Variante explizite CH-/LI-Einträge,
Währung und Beträge für den ersten und weiteren Artikel in den kleinsten
Währungseinheiten. Doppelbelegung bleibt `ambiguous`, fehlende Ländernennung
`not_explicitly_listed`, fehlende Berechtigung oder beschädigte Antwort
`unavailable`. Ein Sammelprofil für den Rest der Welt ist kein LI-Nachweis.
Die Provider-Antwort allein belegt weder die Zuordnung und Bestellbarkeit eines
Shopify-Produkts noch den Kundenversandtarif. Abweichungen von Register, Etiketten,
Foto und Produktidentität müssen separat geklärt werden. Keine automatische
Verlängerung von Profilen und keine Mutationen.

## Pro Prüfung festhalten

- Zeitpunkt UTC, Prüfer, Repository-Commit, Tool-/API-Version, tatsächliche Shopbindung.
- Je Quelle HTTP-Status und vollständige Pagination; Abbruch/Timeout ist kein Nachweis.
- Produkt-/Blueprint-/Provider-ID, Shopify-GIDs, SKU, Farbe/Grösse, Variante/Seite,
  aktuelle Druckgeometrie/Methode, referenzierte Foto-SHA256 und kalibrierte Rechtecke.
- Preis mit Währung und separater Betreiberfreigabe; Versandquelle mit Länder-/Mengenbindung.
- Quelle und SHA256 des bereinigten Belegs, geprüfter Umfang, Abweichungen und offene Punkte.
- Beginn/Ende einer später vorgeschlagenen Gültigkeit erst aus vollständiger Prüfung
  begründen; keine alte validUntil lediglich hochsetzen. Ein Bericht aktiviert nichts.

Rohdaten nur geschützt lokal, keine Tokens/Kundendaten in Git oder Screenshots.
Erst nach vollständigem Abgleich einen getrennten überprüfbaren Profil-/Evidenz-PR
vorbereiten. Bei Fristablauf bleibt die bestehende Sperre wirksam.

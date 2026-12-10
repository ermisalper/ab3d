# Printify – nur lesende Erneuerungsprüfung

Vorbereitet07.12.2026 aus dem Repository, **nicht gegen Anbieter ausgeführt**.
Nur nach bestätigtem Lesezugang B-03. Shop23104859 und Shopify
`1hagfh-b0.myshopify.com` müssen beim Start tatsächlich bestätigt werden.
Keine Schlüssel anzeigen, keine Produkte, Preise, Profile oder Fristen automatisch ändern.

## Reihenfolge nach Ablauf des vorhandenen Vorschau-Belegs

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
wird unter `outputs/` abgelegt. Der aktuelle Stand wurde ausschliesslich mit
simulierten Antworten getestet.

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

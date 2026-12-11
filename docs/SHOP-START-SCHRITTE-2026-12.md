# Weg zum fertigen Shop – Schritte ab 08.12.2026

Einfache Reihenfolge für den Betreiber. Grundlage sind der zusammengeführte Code-Stand
`e15f930` auf `claude/bestandsaufnahme-2026-12` und eine **nur lesende** Prüfung des
verbundenen Shopify-Shops am 08.12.2026 über den Shopify-Connector. In Shopify wurde
nichts geändert.

Zeichen: ✅ erledigt · ⏳ vorbereitet, wartet · ❌ fehlt · 🔒 nur mit deiner Freigabe

## Entscheidung des Betreibers (08.12.2026)

**Ein Shopify-Shop für beide Marken, zwei Domains.**

- **Für Kundinnen und Kunden:** zwei getrennte Shops, jeder auf eigener Domain, mit
  eigenem Design, eigener Navigation, eigenem Warenkorb und eigenen Rechtsseiten.
- **Gemeinsam bleiben:** die Shopify-Kasse (Shop-Name, Logo, Adresse der Kasse),
  Bestellmails, Zahlungskonto, Bestellliste und Printify-Anbindung.
- **Bedingung:** Beide Marken werden von derselben Person bzw. Firma verkauft. Ein
  späterer Wechsel auf zwei Shops ist möglich, braucht aber einen zweiten Tarif und einen
  Umbau.

## 0. Alle Stände zusammen (✅ erledigt)

- Codex' Integration `85de1e0` (enthält PR10, die Basis `codex/cappatex-production` und
  `main`) und Claudes PR9 sind in `e15f930` zusammengeführt.
- **Prüfung:** TypeScript, ESLint, Build und 1209/1209 Offline-Tests grün.
- Die zweite Claude-Sitzung „shop stand vorschau“ hat nur eine Vorschau gemacht und
  nichts gepusht. Ihre offene Frage (`CLAUDE.md` ändern, `main` übernehmen) ist durch
  diesen Stand überholt. Bitte dort nichts zusätzlich pushen lassen.

## 1. Veröffentlichen (🔒, blockiert durch die Sicherung)

| Schritt | Wer | Stand |
|---|---|---|
| Vollständige Sicherung von Datenbank (D1) und Dateien (R2) mit geprüftem Rückspielweg (B-01) | Du, mit der Sites-/Hosting-Verwaltung | ❌ Sites bietet laut Codex keinen nachgewiesenen Export-/Restoreweg. Anleitung und Text für die Verwaltung: `NEXT-MANUAL-STEPS.md`, Abschnitt 2 |
| Neuen Stand auf die bestehende private Site bringen | Codex (hat die Sites-Werkzeuge) | ⏳ erst nach B-01 und deiner Freigabe |
| Website für Gäste öffnen (ohne ChatGPT-Konto) | Du entscheidest, Codex bereitet vor | ⏳ Entscheidungsvorlage K-4 (`CODEX-AUFTRAG-2026-12-08-2.md`) |
| Neue Optik auf der echten Website ansehen | Du, danach Claude im Browser | ⏳ nach der Bereitstellung. Bis dahin: lokale Vorschaubilder vom 08.12. |

Ohne B-01 gibt es keine Bereitstellung und keine Migration. Das ist eine feste
Projektregel (`CLAUDE.md`).

## 2. Shopify und Printify: Katalog abgleichen und erweitern

**Gelesen am 08.12.2026 (Shopify-Admin, nur lesend):**

- 24 Produkte: 16 aktiv, 8 Entwürfe. 4 Kollektionen.
- **AB3D** (`ab3d-3d-produkte`): 10 aktive 3D-Produkte, alle im Kanal Online Store.
- **CAPPATEX** (`cappatex`): 6 aktive Printify-Produkte aus 2025 (Hoodies, Cap,
  Bademode, T-Shirt, Handyhülle) und eine Entwurfskopie des T-Shirts.
- **CAPPATEX Selbst gestalten** (`cappatex-selbst-gestalten`): die von Codex im Oktober
  angelegten Blanko-Produkte, alle als Entwurf:
  - Printify-Produkte: B&C King Hoodie, Gildan 18000, Bella+Canvas 3480, B&C WUI23,
    Gildan 2400 und Poster EU;
  - das Pilotprodukt Gildan 64000.
  - Die Kollektion ist in keinem Verkaufskanal veröffentlicht.
- **Abweichungen für Codex:**
  - Der B&C King Hoodie hat in Shopify **26 Varianten**. In
    `CAPPATEX-CATALOG-EXPANSION.md` sind 10 ausgewählte Varianten dokumentiert.
  - Der Gildan-64000-Pilot ist **kein Printify-Produkt** (Anbieter „AB3D & CAPPATEX“) und
    hat Preis 0.00. Er darf so nicht verkauft werden.
  - Die Preise in den Blanko-Entwürfen kommen von Printify und sind nicht freigegeben (B-08).
- **Abgleich mit Printify:** von hier aus **nicht möglich**. Der Lesezugang B-03 fehlt,
  und dieser Container darf Printify und Shopify nicht direkt erreichen.

**Nächste Schritte:**

1. **Du:** Printify-Lesezugang bestätigen (B-03). Frist: Die Prüfbelege laufen ab dem
   **21.12.2026 23:26 UTC** ab.
2. **Codex:** Die nur lesende Printify-Prüfung ausführen (`PRINTIFY-REVALIDIERUNG-2026-12.md`)
   und das Ergebnis mit den Shopify-Entwürfen oben vergleichen. Dazu gehören Varianten,
   SKU, Druckflächen und der Hoodie-Unterschied.
3. **Sortiment vergrössern** wie im Oktober: neue Blanko-Produkte **in Printify** anlegen
   und als Entwurf nach Shopify übertragen. Nicht direkt in Shopify anlegen, sonst fehlt
   die Printify-Verknüpfung für die Produktion.
   - 🔒 Das sind Schreibvorgänge. Sie brauchen deine Freigabe mit einer Liste der
     gewünschten Produkte und mit von dir bestätigten Verkaufspreisen.
   - Claude legt dafür keine Produkte oder Preise an.
4. **Claude:** Neue, geprüfte Produkte im Gestaltungskatalog und in den Shop-Seiten anzeigen,
   sobald Codex sie mit Nachweis freigibt.

## 3. Zahlung einrichten

**Gelesen am 08.12.2026:**

- Der Shopify-Tarif steht auf **„Paused“** („Pause and Build“).
- Die Admin-Schnittstelle meldet `checkoutApiSupported: false`. **Kundinnen und Kunden
  können derzeit nicht bezahlen.**
- Es sind keine digitalen Wallets aktiv.
- Den Stand von Shopify Payments kann der Connector nicht lesen (fehlende Berechtigung).

**Deine Schritte im Shopify-Admin** (🔒 kostenpflichtig, nur du):

1. **Tarif wählen und Pause beenden (B-06).** Einstellungen → Tarif. Erst danach ist ein
   Checkout möglich. Kosten und Tarif entscheidest du. Claude und Codex ändern keinen Tarif.
2. **Zahlungsanbieter einrichten.** Einstellungen → Zahlungen.
   - Prüfe, welche Anbieter Shopify dir für die Schweiz anbietet (z. B. Shopify Payments).
   - Hinterlege Inhaber- und Bankangaben direkt bei Shopify, nie im Chat.
   - Wähle die Zahlungsarten, die du willst.
3. **Rechtliche Angaben (B-07).** Die Richtlinien sind in Shopify angelegt (Impressum,
   Datenschutz, Widerruf, Versand, AGB, Kontakt). Ihr Inhalt muss zu den Angaben der
   verkaufenden Person bzw. Firma passen.
4. **Testbestellung (B-11).** Erst danach und nur mit deiner ausdrücklichen Zustimmung,
   weil sie echt und kostenpflichtig ist.

## 4. Versand prüfen (B-09)

**Erneut im Shopify-Admin gelesen am 10.12.2026:**

- **Schweiz (Standardprofil, für AB3D):** CHF 9.00 von CHF 0.00 bis 79.99.
  Die Gratisstufe zeigt CHF 80.00 als Mindestwert und keinen Höchstwert.
  Den Checkout mit genau CHF 80.00 weiterhin gesondert abnehmen.
- **Liechtenstein:** Die AB3D-Zone im Standardprofil hat keine Versandoption,
  und die Storefront-Lokalisierung listet LI nicht. Printify-Versand braucht
  eigene aktuelle Belege und ersetzt keine Shopify-Versandoption.

## 5. Domain

- Heute gibt es nur die Shopify-Adresse und die private Sites-Adresse. Keine eigene
  Domain ist verbunden.
- **Du (B-05, 🔒 kostenpflichtig):** Domain je Marke wählen und kaufen.
- **Danach Codex:** Domains am gewählten Hosting verbinden. Die Website ist dafür
  vorbereitet (`DOMAIN-TRENNUNG.md`, Sitemap/Robots je Domain).
- Die gleiche Domain dient auch als Absender für die Login-Mails (K-5).

### 5a. Shopify unsichtbar: Kundinnen und Kunden sehen nur unsere Frontends

Vorbereitet am 08.12. (Claude, `d6c3b10`), nichts in Shopify geändert. Anleitung: `shopify/README.md`.

| Schritt | Wer | Stand |
|---|---|---|
| CAPPATEX-Kollektion führt nicht mehr in den Shopify-Onlineshop, sondern auf die eigene Produktseite `/cappatex/kollektion/<artikel>` | Claude | ✅ |
| AB3D-Produkte direkt verlinkbar: `/?produkt=<artikel>` | Claude | ✅ |
| Weiterleitungs-Theme für beide Marken (aus, keine Domain im Code, Shopify Theme Check 0 Befunde) | Claude | ✅ vorbereitet, nicht hochgeladen |
| Checkout-Prüfung akzeptiert die eigene Checkout-Domain (K-9) | Codex | In `main` und offline geprüft. Exakten Host nach Domain-Einrichtung konfigurieren und abnehmen. |
| Checkout-Subdomain `checkout.<domain>` in Shopify verbinden, Ziel „Online Store“, primär | Du 🔒 | ⏳ nach B-05 und K-9 |
| Theme hochladen, Adressen eintragen, in der Vorschau prüfen, veröffentlichen | Du 🔒 | ⏳ nach Domain und öffentlicher Website |
| Fertige CAPPATEX-Artikel verkaufen? Printify-Produkte gehen nach Zahlung automatisch in Produktion | Du entscheidest, dann Codex K-10 | ⏳ |

**Neuer fertiger CAPPATEX-Artikel:** Im lesenden Shopify-Audit zeigt
`finishedCatalogEvidence.unreviewedProducts` jede Produkt-ID, die in der
Storefront-Kollektion `cappatex` erscheint und noch nicht im geprüften
Register steht. Zuerst im Shopify-Admin Varianten, Bilder und Einordnung
als fertiges Produkt bestätigen. Danach ergänzt Codex die bestätigte ID
in `CAPPATEX_FINISHED_CATALOG_EVIDENCE`, prüft Katalog und Direktlink und
legt die Änderung zur Freigabe vor. Sichtbar wird der Artikel nach dem
geprüften Sites-Update. Eine Freigabe für den Verkauf erfolgt separat.

## 6. Shop bereit und `main`

Der Shop ist bereit, wenn alle diese Punkte erledigt sind:

- B-01 Sicherung;
- Bereitstellung;
- Tarif und Zahlung;
- Versand CH/LI bestätigt;
- Preise B-08;
- Printify-Abgleich;
- Rechtstexte B-07;
- Domain;
- Testbestellung;
- deine Veröffentlichungsfreigabe B-13.

**`main`:** Claude bringt den geprüften Code-Stand nach `main`, sobald Codex den
Prüfbericht (`PRUEFBERICHT-CLAUDE-2026-12-08.md`) bestätigt hat **und** du es ausdrücklich
freigibst. Ein Merge nach `main` veröffentlicht nichts. Die Site wird separat durch Codex
bereitgestellt.

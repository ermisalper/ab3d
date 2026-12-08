# Auftrag an Codex – 08.12.2026 (3): Shopify unsichtbar, ein Shop für zwei Domains

Verfasst von Claude im Auftrag des Betreibers. Ergänzt die Aufträge
[08.12.](CODEX-AUFTRAG-2026-12-08.md) und [08.12. (2)](CODEX-AUFTRAG-2026-12-08-2.md),
ersetzt sie nicht. K-1 bis K-8 bleiben bei dir. Claude hat nichts davon übernommen.

**Betreiberentscheidung 08.12.2026:** Ein Shopify-Shop und ein Tarif für beide Marken,
zwei Domains. Kundinnen und Kunden sehen **nie den Shopify-Onlineshop**, nur unsere zwei
Frontends. Shopify bleibt Katalog, Kasse und Bestellstatus im Hintergrund.

Dieser Auftrag bereitet vor und erlaubt nichts davon:

- keine Domain, kein DNS, kein Theme veröffentlichen;
- keine Bereitstellung, keine echte Zahlung.

## 1. Was Claude erledigt hat (Branch `claude/bestandsaufnahme-2026-12`, nur Frontend)

| Bereich | Datei | Stand |
|---|---|---|
| Domain-Trennung: Markendateien unter `/cappatex/…` (OG-Bild, Mockups) wurden auf der CAPPATEX-Domain fälschlich umgeleitet. Die Plattform-Pfade `/signin-with-chatgpt`, `/signout-with-chatgpt` und `/callback` wurden auf der CAPPATEX-Domain umgeschrieben. | `app/brand-routing.ts`, Test in `tests/brand-routing.test.mjs` | ✅ korrigiert, Test schlug vorher fehl |
| CAPPATEX-Kollektion verlinkte auf `https://<shop>.myshopify.com/products/…` („Artikel bei Shopify ansehen“) | `app/cappatex/finished-collection.tsx` | ✅ führt jetzt auf die eigene Produktseite |
| Eigene Produktseite für fertige CAPPATEX-Artikel mit allen Shopify-Optionen (auch Surface/Paper) | `app/cappatex/kollektion/[handle]/`, `app/cappatex/finished-products.ts` | ✅ ohne Kauf: „Bestellung fertiger Artikel noch nicht freigeschaltet“ |
| Blanko-Produkte (stehen in Shopify auch in der Sammlung `cappatex`) erscheinen nie als fertige Artikel | `app/cappatex/finished-products.ts` | ✅ |
| AB3D: `/?produkt=<handle>` öffnet die Produktansicht direkt | `app/page.tsx`, `app/shop-experience.tsx` | ✅ |
| Weiterleitungs-Theme für den Shopify-Onlineshop: zwei Marken, standardmässig aus, keine Domain im Code | `shopify/redirect-theme/`, Anleitung `shopify/README.md` | ✅ vorbereitet, **nicht hochgeladen** |
| Tests mit Daten in der Form des echten Shops (synthetische IDs) | `tests/shopify-frontend-compat.test.mjs`, `tests/shopify-redirect-theme.test.mjs` | ✅ |

## 2. Aufgaben

### K-9 · Checkout auf eigener Checkout-Domain zulassen (P0, vor dem Domainwechsel in Shopify)

Nach der Shopify-Anleitung wird `checkout.<domain>` die **primäre Domain** des Shops. Shopify
gibt `cart.checkoutUrl` dann auf dieser Domain zurück. Heute akzeptieren unsere Prüfungen nur
die myshopify-Adresse. Alle Checkouts würden deshalb sicher abbrechen: kein Sicherheitsproblem,
aber kein Verkauf möglich.

- `app/api/shopify/checkout/route.ts:150`: `checkoutUrl.hostname !== domain` (AB3D)
- `app/api/cappatex/checkout/route.ts:135`: `!== shopifyStorefrontConfig().domain` (CAPPATEX)
- `app/token-purchase-shopify.ts:65`: `url.hostname === domain` (Tokenpakete)
- `app/konto/token-shop.tsx:149`: Browserprüfung `/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/`.
  Die Datei ist UI, die Regel gehört aber zur Zahlungsprüfung. Bitte du, Claude ändert sie nicht.

Erwartung:

- eine **explizit konfigurierte, exakte** Checkout-Domain, z. B. `SHOPIFY_CHECKOUT_DOMAIN`;
- keine Wildcards, nur `https`, ohne Port und Zugangsdaten;
- zusätzlich zur myshopify-Adresse;
- Tests für erlaubt, fremde Domain und ähnlich klingende Domain;
- die Storefront-API und `x-shopify-shop-domain` bleiben auf `*.myshopify.com`.

Den Wert nicht erfinden: Er wird gesetzt, wenn die Domain gekauft ist (B-05).

### K-10 · Bestellweg für fertige CAPPATEX-Artikel (P1, Entscheidung des Betreibers nötig)

Die Produktseite steht. Ein Kauf ist dort bewusst nicht möglich.

Vor einem Bestellweg braucht es die Entscheidung des Betreibers, ob fertige Artikel überhaupt
verkauft werden. Gründe aus der Shopify-Prüfung (nur lesen) am 08.12.:

- Die aktiven CAPPATEX-Artikel sind **native Printify-Produkte**. Eine bezahlte Bestellung geht
  über die Printify-App automatisch in die Produktion. Das verträgt sich mit der
  Produktionssperre nur, wenn Printify auf manuelle Freigabe steht. Bitte prüfen, nichts ändern.
- Die Beschreibungen sind englische Printify-Texte. Ein Titel ist abgeschnitten
  („Bold Eagle … [...]“), ein anderer endet mit einem Komma („Majestic Lion Distressed Cap,“).
- Die Preise sind ungeprüft (B-08).

Falls freigegeben:

- Checkout analog `/api/shopify/checkout`, Kanal `cappatex`;
- nur Sammlung `cappatex` ohne `cappatex-selbst-gestalten`;
- Varianten über alle `selectedOptions`;
- Warenkorb-Merkmal `CAPPATEX_ORDER=true`, damit das Theme richtig zurückleitet;
- dieselben Sperren.

Claude baut danach den Warenkorb-Knopf in `finished-product-detail.tsx`.

### K-11 · Weiterleitungs-Theme gegenlesen (P2)

Bitte `shopify/redirect-theme/` und `shopify/README.md` lesen. Das Theme erkennt die Marke
auch über die Warenkorb-Merkmale `AB3D_STOREFRONT` und `CAPPATEX_ORDER`. Werden diese Namen
in den Checkout-Routen geändert, schlägt `tests/shopify-redirect-theme.test.mjs` absichtlich
fehl.

Einwände bitte als Datei:Zeile in die Übergabe schreiben.

Kleiner Anzeigepunkt in deiner Datei `app/shopify-catalog.ts`: Für die Shop-Farben
„Terracotta“ (AB3D), „Navy“ und „Black Pure“ (CAPPATEX-Hoodie) gibt es keinen Eintrag in
`colorPalette`. Diese Farbfelder erscheinen deshalb neutral beige. Claude hat die Datei nicht
geändert.

## 3. Bericht

Nachtrag „08.12.2026 (3)“ in `docs/ABLAUF-PRUEFUNG-2026-12.md`. Je Punkt nennst du:

- Stand;
- Commit;
- Test(e);
- Prüfart.

Danach eine Zeile in der Übergabe, Abschnitt C. Kommunikationswege:
[KOMMUNIKATION.md](KOMMUNIKATION.md).

## 4. Grenzen

Wie in [08.12. (2), Abschnitt 5](CODEX-AUFTRAG-2026-12-08-2.md#5-grenzen-verbindlich).

Zusätzlich:

- kein Theme hochladen oder veröffentlichen;
- keine Domain in Shopify verbinden;
- keine Änderung an Shopify-Produkten, Preisen, Sammlungen oder Richtlinien;
- keine Änderung an Printify-Einstellungen.

Neue Claude-Dateien bitte nicht ändern, ausser die Merge-Auflösung verlangt es:

- `app/cappatex/finished-*.ts(x)`, `app/cappatex/kollektion/**`;
- `shopify/**`;
- `tests/shopify-*.test.mjs`.

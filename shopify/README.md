# Shopify unsichtbar machen – Weiterleitungs-Theme für AB3D und CAPPATEX

Stand 08.12.2026 · Status: **vorbereitet, nicht hochgeladen, nicht veröffentlicht.**

Ein Shopify-Shop für beide Marken, zwei Domains (Betreiberentscheid 08.12.2026).
Kundinnen und Kunden sollen nie den Shopify-Onlineshop sehen, sondern nur unsere
beiden Frontends. Shopify bleibt die Technik im Hintergrund: Katalog, Kasse
(Checkout), Bestellstatus, Bestellmails.

Vorgehen nach der offiziellen Shopify-Anleitung für eigene Frontends
(shopify.dev → Hydrogen → „Take your storefront live“):

1. Der Shopify-Onlineshop bleibt **aktiv**. Er wird für den Checkout gebraucht.
2. Ein **Weiterleitungs-Theme** schickt jeden Seitenaufruf des Onlineshops in das
   passende Frontend.
3. Der Checkout läuft auf einer **eigenen Subdomain**, z. B. `checkout.<domain>`, die in
   Shopify als **primäre Domain** mit Ziel „Online Store“ eingestellt wird.

## Was das Theme macht

| Aufruf im Shopify-Onlineshop | Ziel |
|---|---|
| Produkt aus der Sammlung `ab3d-3d-produkte` | AB3D `/?produkt=<handle>`: Produktansicht öffnet direkt |
| Produkt aus der Sammlung `cappatex` | CAPPATEX `/kollektion/<handle>`: eigene Produktseite |
| Blanko-Produkt aus `cappatex-selbst-gestalten` | CAPPATEX `#studio` |
| Sammlung `ab3d-3d-produkte` | AB3D `/#kollektion` |
| Sammlung `cappatex` | CAPPATEX `#kollektion` |
| Sammlung `cappatex-selbst-gestalten` | CAPPATEX `#studio` |
| `/policies/…` (z. B. Links aus dem Checkout) | `/recht/datenschutz`, `/recht/agb`, `/recht/versand-rueckgabe`, `/recht/impressum`, `/kontakt` |
| Seite `kontakt` | `/kontakt` |
| Warenkorb `/cart` | Marke aus dem Warenkorb-Merkmal: `CAPPATEX_ORDER` → CAPPATEX, `AB3D_STOREFRONT` → AB3D |
| alles andere (Startseite, Suche, Blog, 404 …) | Standardmarke aus den Einstellungen |

Nie umgeleitet werden:

- **Checkout** und **Bestellstatus**: Diese Seiten gehören nicht zum Theme.
- **Geschenkkarten**: Der Link aus der Kundenmail zeigt Guthaben und Code.
- Der **Theme-Editor**: Damit kannst du das Theme bearbeiten.

Zusätzlich:

- `noindex` und eine `robots.txt` mit „Disallow“: Suchmaschinen sollen die Frontends
  zeigen, nicht die Shopify-Adresse.
- Die Ziele stehen nur in den Theme-Einstellungen. Im Code steht keine Domain.

## Sicher ausgeschaltet, bis du es einschaltest

`config/settings_data.json`: `redirect_enabled = false`, beide Adressen leer.
Hochgeladen und veröffentlicht leitet das Theme **nichts** um. Das gilt, bis in
„Theme anpassen → Theme-Einstellungen → Weiterleitung“:

- **Weiterleitung aktiv** angehakt ist und
- die Adresse der Zielmarke mit `https://` eingetragen ist (ohne Schrägstrich am Ende).

Fehlt eine Adresse oder beginnt sie nicht mit `https://`, wird für diese Marke nicht
umgeleitet.

- **Ohne eigene Domain** (heute): CAPPATEX-Adresse = gemeinsame Adresse + `/cappatex`.
  Das ist erst sinnvoll, wenn die Website für Gäste offen ist (K-4). Heute verlangt sie ein
  ChatGPT-Konto, Gäste bekommen 401.
- **Mit eigenen Domains:** jeweils die Hauptadresse der Marke.

## Reihenfolge (🔒 jeder Schritt mit Betreiberfreigabe)

1. **Codex K-9 erledigt:** Unsere Checkout-Routen akzeptieren die Checkout-Subdomain.
   Heute akzeptieren sie nur `*.myshopify.com`. Mit einer primären eigenen Domain würden alle
   Checkouts sicher abbrechen. Siehe `docs/CODEX-AUFTRAG-2026-12-08-3.md`.
2. Domains gekauft (B-05) und am Hosting verbunden. Die Frontends sind öffentlich
   erreichbar (B-01, K-4).
3. In Shopify: Subdomain `checkout.<domain>` verbinden, Ziel „Online Store“, Typ „Primär“.
   - Bei einer Shopify-Domain: Einstellungen → Domains → Subdomain hinzufügen.
   - Sonst: CNAME `checkout` → `shops.myshopify.com`.
   - DNS kann bis zu 48 Stunden dauern.
4. Theme hochladen (siehe unten). Danach **als Vorschau prüfen**, noch nicht veröffentlichen.
5. Adressen eintragen, „Weiterleitung aktiv“ anhaken. In der Theme-Vorschau prüfen:
   - je ein Produkt beider Marken;
   - die Sammlungen;
   - `/policies/privacy-policy`;
   - die Startseite.
6. Erst dann veröffentlichen.
7. **Testbestellung je Marke:** Frontend → Checkout → „zurück“ → richtiges Frontend.
   Danach den Bestellstatus prüfen.

Rechtstexte: Die Shopify-Richtlinien (Einstellungen → Richtlinien) erscheinen im Checkout.
Sie müssen inhaltlich zu `/recht` beider Marken passen (B-07). Betreiberangaben nicht erfinden.

Kundenkonten: Verwende die **neuen Kundenkonten** von Shopify (gehostet von Shopify). Für
die alten, klassischen Kundenkonten-Seiten enthält dieses Theme keine Vorlagen.

Gemeinsame Warenkörbe: Produkte, die über den Checkout verkauft werden, müssen auch im
Vertriebskanal „Online Store“ veröffentlicht sein (Shopify-Vorgabe).

## Hochladen (nur Betreiber, 🔒)

Zip-Datei aus dem Ordnerinhalt erstellen. Die Ordner `config`, `layout` usw. müssen
direkt im Zip liegen:

```bash
cd shopify/redirect-theme && zip -r ../ab3d-cappatex-redirect-theme.zip . && cd -
```

Danach: Shopify-Admin → Onlineshop → Themes → Theme hinzufügen → Zip-Datei hochladen.
Das Theme wird **unveröffentlicht** angelegt. Die Zip-Datei gehört nicht ins Repository.

Claude veröffentlicht keine Themes. Über den Shopify-Connector ist das gesperrt, und es
braucht deine ausdrückliche Freigabe.

## Geprüft am 08.12.2026 (nur lokal, keine Live-Abnahme)

- **Shopify Theme Check** 4.1.0 (`@shopify/theme-check-node`, nur in einem temporären Ordner
  installiert): 0 Befunde. Gegenprobe mit absichtlich eingebauten Fehlern: alle erkannt.
- **Liquid-Simulation** mit `liquidjs` (temporär): 19 Fälle geprüft.
  - Produkte beider Marken, Blanko-Produkt in beiden Sammlungen, Sammlungen, Richtlinien,
    Warenkorb-Merkmal, Kontaktseite: richtiges Ziel.
  - Ausgeschaltet, Theme-Editor, `http://`-Adresse, leere Adresse: keine Weiterleitung.
- **Offline-Test** `tests/shopify-redirect-theme.test.mjs`:
  - Theme ausgeschaltet, keine Domain im Code;
  - gleiche Sammlungen und Warenkorb-Merkmale wie in der App;
  - alle Zielseiten existieren für beide Marken.
- **Nicht geprüft:** Darstellung im echten Shopify, Weiterleitung im Browser, Checkout auf
  eigener Domain. Das geht erst nach Domains, Hochladen und Freigabe.

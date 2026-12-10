# Auftrag an Codex – 10.12.2026: getrennte private Test-Seite für die neue Optik

Verfasst von Claude im Auftrag des Betreibers.

**Freigabe des Betreibers (10.12.2026):** Weg B. Eine **neue, getrennte, private
Test-Seite** darf angelegt werden, damit der Betreiber die neue Optik online sieht.
Die Freigabe gilt nur, wenn dabei **keine zusätzlichen Kosten** entstehen. Sie gilt nicht für
die bestehende Site „AB3D Swiss Design“. Für die bestehende Site bleibt B-01 zwingend.

## Schritt 1 · Kosten und Kontingent klären (vor dem Anlegen)

Im Konto des Betreibers prüfen, ob eine zusätzliche private Site im bestehenden Tarif ohne
Zusatzkosten möglich ist.

Zusätzlich klären:

- Belegt sie ein Kontingent, das die bestehende Site einschränkt (Anzahl Sites, Speicher,
  Anfragen)?
- Gibt es kostenpflichtige Ressourcen wie D1, R2 oder Rechenzeit?

**Stopp:** Entstehen Kosten, ist es unklar oder würde die bestehende Site eingeschränkt, dann
nichts anlegen. Nur berichten, mit Quelle und Datum.

## Schritt 2 · Test-Seite anlegen (nur wenn Schritt 1 „keine Kosten“ ergibt)

- **Name:** eindeutig als Test erkennbar, z. B. „AB3D CAPPATEX Vorschau (Test)“.
- **Zugriff:** privat, nur der Betreiber. Nicht öffentlich und nicht für Gäste.
- **Daten:** eigene, neu angelegte, leere D1- und R2-Bindings. Keine Kopie, kein Export und
  kein Lesen von Produktionsdaten der bestehenden Site.
- **Code:** Kopf von `codex/shopify-launch-readiness` (enthält `main` `e872a94` und K-9
  `92eada8`). Vorher `pnpm check` mit Node 24 und pnpm 11.9.0, Commit nennen.
- **Migrationen:** nur auf die neue, leere Test-Datenbank. Das ist keine
  Produktionsmigration. Die bestehende Site wird nicht berührt.
- **Umgebungswerte:**
  - erlaubt: die Shopify-Shopadresse und, falls vorhanden, der öffentliche
    Storefront-Token, nur für den lesenden Katalog;
  - nicht erlaubt: KI-, Meshy-, Printify-, Zahlungs-, Mail- und Webhook-Schlüssel und
    andere Produktions-Secrets;
  - `SHOPIFY_CHECKOUT_DOMAIN` leer, alle Verkaufs-, Tokenkauf-, Produktions- und
    Login-Schalter auf ihrem sicheren Standard (aus).

## Schritt 3 · Prüfen und dem Betreiber zeigen

- Adresse der Test-Seite nennen.
- Diese Seiten mit HTTP-Status nennen:
  - **AB3D:**
    - `/`
    - `/?produkt=flower-giesskanne`
    - `/studio`
    - `/modelle`
    - `/kontakt`
    - `/recht`
  - **CAPPATEX:**
    - `/cappatex`
    - `/cappatex#studio`
    - `/cappatex#kollektion`
    - `/cappatex/kollektion/wolf-moon-phone-case`
    - `/cappatex/designs`
    - `/cappatex/recht`
  - **Mit Plattformanmeldung:** `/konto`. Ein neues Konto in der Test-Datenbank startet mit
    0 Tokens.
- Ehrlich berichten:
  - ob Shopify Produkte und Bilder liefert;
  - welche Seiten nicht gehen;
  - keine Beispielprodukte als echte Daten ausgeben.
- Keinen Checkout, keine KI-Generierung und keinen Upload auslösen.
- Optional: Screenshots Desktop und Handy (390 px) nach `outputs/`, nicht in Git.

## Bericht

- Nachtrag „10.12.2026 – private Test-Seite“ in `docs/ABLAUF-PRUEFUNG-2026-12.md`:
  - Kostenbefund mit Quelle;
  - angelegt ja oder nein;
  - Name und Adresse der Test-Seite;
  - Commit;
  - Prüfart je Punkt.
- Statusmeldung nach `docs/KOMMUNIKATION.md`, Abschnitt 5.
- Kurz beschreiben, wie der Betreiber die Test-Seite später selbst löscht. Codex löscht sie
  nicht ohne Freigabe.

## Grenzen (verbindlich)

- Die bestehende Site „AB3D Swiss Design“ bleibt unverändert. Das betrifft Versionen,
  Bereitstellung, Bindings, Zugriff und Daten.
- Kein Öffnen für Gäste. Keine Domain oder DNS-Änderung. Kein Shopify-Theme.
- Keine Änderung in Shopify oder Printify.
- Keine echten Zahlungen, Bestellungen oder Druckaufträge. Keine kostenpflichtige KI.
- Keine neuen kostenpflichtigen Dienste oder Konten.
- Keine Secrets ausgeben oder committen.
- Sperren bleiben, wie sie sind. Die private Test-Seite ist keine Verkaufsfreigabe.

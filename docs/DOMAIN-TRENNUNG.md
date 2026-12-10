# Zwei Domains für AB3D Swiss und CAPPATEX – technische Vorbereitung

Stand: 02.12.2026 · Status: **vorbereitet, nicht aktiviert**.
Es sind noch keine Domains gekauft. In `app/brand.ts` stehen deshalb leere `hosts`.
Solange das so bleibt, verhält sich die Website genau wie bisher.

## Was schon vorbereitet ist

| Baustein | Datei | Wirkung heute | Wirkung mit Domains |
| --- | --- | --- | --- |
| Markenkonfiguration | `app/brand.ts` | Name, Favicon, OG-Bild, Farbe je Marke | zusätzlich `hosts` je Marke |
| Routing-Logik | `app/brand-routing.ts` | keine | entscheidet Rewrite, Redirect oder Durchreichen |
| Proxy (Next 16 / vinext) | `proxy.ts` | reicht alles unverändert durch | CAPPATEX-Domain zeigt `/cappatex…` unter kurzen URLs |
| Kanonische URLs | `app/layout.tsx`, `app/cappatex/layout.tsx` (`metadataBase`) | gemeinsame Adresse | jeweils eigene Domain |
| Sitemap und robots | `app/sitemap.ts`, `app/robots.ts` | gemeinsame Adresse | URLs der jeweiligen Domain |
| Warenkorb | `app/shop-cart-storage.ts` | eigener Schlüssel `ab3d:cart:v1` | zusätzlich durch die Domain getrennt |
| Tests | `tests/brand-routing.test.mjs` | prüft, dass ohne Domains nichts passiert | simuliert Domains mit `*.example.test` |

### Verhalten mit eingetragenen Domains

Beispiel: `ab3d.example` und `cappatex.example` (Platzhalter, keine echten Domains):

- `cappatex.example/` zeigt die CAPPATEX-Startseite (intern `/cappatex`).
- `cappatex.example/designs` zeigt die Designgalerie (intern `/cappatex/designs`).
- `cappatex.example/cappatex/designs` leitet dauerhaft (308) auf `cappatex.example/designs` um.
- `ab3d.example/cappatex/...` leitet auf die CAPPATEX-Domain um.
- Gemeinsame Pfade bleiben auf beiden Domains unverändert: `/api/`, `/konto`,
  `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, Schriften, Modelle,
  Produktbilder und alle Dateien mit Endung, auch unter `/cappatex/…` (korrigiert am
  08.12.2026). `/recht` ist seit 03.12. markenspezifisch.

Lokal am 02.12.2026 geprüft: CAPPATEX-Host testweise auf `127.0.0.1` gesetzt, danach
zurückgesetzt. Ergebnis: Startseite, `/designs`, Redirect, Rechtsseiten, Schriften und
die Übergabe aus dem Startseiten-Eingabefeld funktionierten. Die Hydration lief ohne Fehler.
Das ist eine **lokale Entwicklerprüfung, keine Live-Abnahme**.

## Was vor der Aktivierung noch offen ist

1. **Domains kaufen** (Entscheidung und Kosten: Betreiber). Keine Domain wird erfunden.
2. **Domains beim Hosting verbinden** (OpenAI Sites oder ein späteres Hosting). Erst prüfen,
   ob die Plattform eigene Domains unterstützt und ob der ChatGPT-Login
   (`oai-authenticated-user-email`) auf eigenen Domains weiter funktioniert.
   **Ohne diesen Nachweis darf keine Domain aktiviert werden**, sonst sind Konto, Tokens und
   gespeicherte Designs nicht erreichbar.
3. **Login-Sitzung je Domain:** Ein Login gilt pro Domain. Kundinnen und Kunden melden sich
   auf jeder Marke einmal an. Konto, Tokens und Abo bleiben gemeinsam, weil dieselbe
   Datenbank genutzt wird.
4. **Shopify:** Checkout-Domain, Rechtstexte und Absenderangaben je Marke prüfen.
   Gleichzeitig steht der geplante Shopify-Tarifwechsel an. Seit 08.12.2026: ein Shop für beide
   Marken. Der Shopify-Onlineshop wird über ein Weiterleitungs-Theme unsichtbar
   (`shopify/README.md`), der Checkout läuft auf einer Checkout-Subdomain (Codex K-9).
5. **Interne CAPPATEX-Links** zeigen noch auf `/cappatex/...`. Auf der eigenen Domain
   funktionieren sie über einen Redirect. Später sollten sie direkt die kurzen Pfade nutzen
   (`brandUrl` bzw. eine Link-Hilfsfunktion), um den Zwischenschritt zu sparen.
6. **Rechtstexte je Marke:** `/recht` ist heute gemeinsam. Impressum und Datenschutz müssen
   Betreiber und Marke korrekt nennen (Betreiberangaben nicht erfinden).
7. **E-Mail und Kontakt** je Marke prüfen (heute gemeinsame Kontaktangaben).

## Aktivierung (erst nach Freigabe und Nachweisen oben)

1. In `app/brand.ts` die bestätigten Hostnamen eintragen, z. B. `hosts: ["www.beispiel.ch", "beispiel.ch"]`.
   Der erste Eintrag wird die kanonische Adresse.
2. `pnpm check` ausführen. Der Test „no domains configured“ in `tests/brand-routing.test.mjs`
   muss dann bewusst angepasst werden: Er schützt davor, Domains versehentlich einzutragen.
3. Bereitstellung nur mit nachgewiesener Datenbanksicherung (siehe `CLAUDE.md`).
4. Danach getrennt prüfen und berichten: UI (beide Domains, Desktop und Handy), Login,
   Konto und Tokens, Shopify-Checkout, Sitemap und robots.

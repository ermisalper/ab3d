# C-10 · Barrierefreiheit, Performance, SEO – Messprotokoll

Stand: 05.12.2026 (inkl. B-15) · Branch `claude/bestandsaufnahme-2026-12` · gemessen von Claude (lokal, keine Live-Abnahme).

## Messumgebung

- **Barrierefreiheit:** axe-core 4.14.1 in Chromium (Playwright), Regeln WCAG 2.0/2.1 A+AA und Best Practices.
  Je Seite Desktop (1440×900) und Handy (390×844). Entwicklungsserver bzw. lokaler Produktions-Build.
- **Performance/SEO:** Lighthouse 12.8.2, Standardprofil „Mobil“ (simuliertes langsames 4G, 4× CPU-Drosselung),
  auf dem lokalen Produktions-Build (`pnpm build`, Cloudflare-Worker lokal über `wrangler dev --local`, ohne Verbindung zu Cloudflare).
- **Einschränkung:** Der Test-Browser hat keine Grafikkarte. WebGL (3D-Modell) wird per Software gerendert;
  dadurch sind die Performance-Werte von Seiten mit 3D-Modell deutlich schlechter als auf echten Geräten.
  Werte auf echten Handys erst nach Freigabe einer öffentlichen Vorschau messbar (z. B. PageSpeed Insights).
- Login-Seiten (Konto, Sammlung, Gestaltungen) und Live-Shopify-Daten wurden **nicht** gemessen.

## Barrierefreiheit (axe-core)

| Stand | Ergebnis |
|---|---|
| Vorher | 11 Seiten × 2 Ansichten: Treffer auf 20 von 22 Ansichten – v. a. Farbkontrast (bis 1,78:1), Vorlesename ≠ sichtbarer Text (Logo, Warenkorb, Hilfe-Knopf, CAPPATEX-Shirt), Überschriftenreihenfolge im Studio, Inhalte ausserhalb von Landmarken, nicht fokussierbarer Scrollbereich, unzulässige ARIA-Rolle |
| Nachher | 12 Seiten × 2 Ansichten (Startseiten, Studio, Galerien, Kontakt, Login, Rechtscenter beider Marken, Impressum): **0 Treffer** |

## Lighthouse (Mobil, lokaler Produktions-Build)

| Seite | Performance vorher → nachher | Barrierefreiheit | Best Practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| `/` (AB3D) | 63 → 54–63 (C-10) → **93** (B-15, Standbild auf dem Handy) | 100 | 96 | 100 | 2,7 s | 0,001 |
| `/` ohne 3D-Modell (Vergleich vor B-15) | 94 | – | – | – | 2,6 s | – |
| `/studio` | 89 → 88 (C-10) · 92 (Nachmessung B-15) | 100 | 96 | 100 | 3,0 s | 0,02 |
| `/cappatex` | 86 → 86 (C-10) · 87 (Nachmessung B-15) | 100 | 96 | 100 | 3,4 s | 0,06 |
| `/cappatex/designs` | 93 → 94 | 100 | 96 | 100 | 2,6 s | 0,03 |
| `/recht/agb` | 96 → 95 | 100 | 96 | 100 | 2,5 s | 0,01 |

Einzelläufe schwanken lokal um ±3 Punkte.

**Startseite:** Die Blockierzeit stammt fast vollständig vom drehenden 3D-Modell (Software-Rendering).
Massnahmen: 3D-Bibliothek erst nach dem ersten Bildaufbau laden, Drehung nach 12 s stoppen,
keine automatische Drehung bei „Bewegung reduzieren“. Blockierzeit dadurch 79 s → 24 s im Test-Browser;
der Punktwert bleibt wegen Software-Rendering niedrig.

**B-15 (05.12.2026, Entscheidung „Standbild nur auf dem Handy“):** Bis 760 px Breite zeigt die Startseite zuerst ein
aus dem echten 3D-Modell gerendertes Standbild (`public/models/ab3d-ribbed-vase-poster.webp`, 624×723, 20 KB;
gleiche Kameraposition wie das 3D-Modell). 3D-Bibliothek (~260 KB) und Modell (1,1 MB) laden erst nach Tippen auf
„In 3D drehen“ oder wenn das Handy ins Querformat gedreht wird. Computer: unverändert.
Lighthouse mobil Startseite (zwei Läufe je Stand): 92/93, nach `fetchpriority="high"` für das Standbild 93/93;
Blockierzeit ~24 s → 30 ms, Datenmenge 1,66 MB → 320 KB. Grösstes sichtbares Element ist jetzt das Standbild (LCP 2,7 s).
Geprüft im Browser (Chromium, lokal): Handy vor/nach dem Tippen, Drehung ins Querformat, Computer 1440 px,
Tastatur (Fokus wandert nach dem Tippen in die 3D-Fläche, nächster Tab-Schritt ins 3D-Modell), axe 0 Treffer (Handy + Computer).
Best Practices 96: einziger Treffer ist das Favicon, das auf die absolute Produktionsadresse zeigt und aus der Testumgebung
nicht erreichbar ist (Messumgebung, bestand schon vorher).

## Umgesetzt

- Kontraste (nur Helligkeit, Markenfarbtöne bleiben), Vorlesenamen nach WCAG 2.5.3, Landmarke für Hinweisleiste,
  fokussierbare Tarif-Leiste, Studio-Überschrift im Gliederungsbaum, `role="note"` statt `status` im Rechtscenter.
- Hauptschrift (Inter) wird vorgeladen.
- Strukturierte Daten (schema.org `Organization` + `WebSite`) je Marke auf beiden Startseiten – nur bestätigte Markenangaben,
  bewusst ohne Adresse, Rechtsform, Preise oder Bewertungen.

## Noch offen (für später)

- Kleinere Bildvarianten für Vorlagen- und Mockup-Bilder (Lighthouse: bis ~290 KB Einsparung) – benötigt Bild-Pipeline.
- Produkt-Strukturdaten (`Product`/`Offer`) erst, wenn Preise verbindlich vom Server/Shopify kommen.
- Messung auf echten Geräten nach Freigabe einer Vorschau (auch: Wie wirkt das Standbild auf echten Handys?).
- Kleiner Altbefund: Der feste „Fragen?“-Knopf deckt auf dem Handy in einer Scrollposition den Hinweis „Drehen & zoomen“
  der laufenden 3D-Ansicht teilweise ab (reiner Hinweis, kein Bedienelement). Der neue Knopf „In 3D drehen“ sitzt deshalb links.

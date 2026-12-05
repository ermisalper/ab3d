# C-10 · Barrierefreiheit, Performance, SEO – Messprotokoll

Stand: 05.12.2026 · Branch `claude/bestandsaufnahme-2026-12` · gemessen von Claude (lokal, keine Live-Abnahme).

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
| `/` (AB3D) | 63 → 54–63 (schwankt, s. u.) | 100 | 96 | 100 | 2,6 s | 0 |
| `/` ohne 3D-Modell (Vergleich) | 94 | – | – | – | 2,6 s | – |
| `/studio` | 89 → 88 | 100 | 96 | 100 | 3,4 s | 0,02 |
| `/cappatex` | 86 → 86 | 100 | 96 | 100 | 3,5 s | 0,06 |
| `/cappatex/designs` | 93 → 94 | 100 | 96 | 100 | 2,6 s | 0,03 |
| `/recht/agb` | 96 → 95 | 100 | 96 | 100 | 2,5 s | 0,01 |

Einzelläufe schwanken lokal um ±3 Punkte.

**Startseite:** Die Blockierzeit stammt fast vollständig vom drehenden 3D-Modell (Software-Rendering).
Massnahmen: 3D-Bibliothek erst nach dem ersten Bildaufbau laden, Drehung nach 12 s stoppen,
keine automatische Drehung bei „Bewegung reduzieren“. Blockierzeit dadurch 79 s → 24 s im Test-Browser;
der Punktwert bleibt wegen Software-Rendering niedrig. Offene Entscheidung: Standbild zuerst, 3D erst bei Interaktion (siehe Handoff).

## Umgesetzt

- Kontraste (nur Helligkeit, Markenfarbtöne bleiben), Vorlesenamen nach WCAG 2.5.3, Landmarke für Hinweisleiste,
  fokussierbare Tarif-Leiste, Studio-Überschrift im Gliederungsbaum, `role="note"` statt `status` im Rechtscenter.
- Hauptschrift (Inter) wird vorgeladen.
- Strukturierte Daten (schema.org `Organization` + `WebSite`) je Marke auf beiden Startseiten – nur bestätigte Markenangaben,
  bewusst ohne Adresse, Rechtsform, Preise oder Bewertungen.

## Noch offen (für später)

- Kleinere Bildvarianten für Vorlagen- und Mockup-Bilder (Lighthouse: bis ~290 KB Einsparung) – benötigt Bild-Pipeline.
- Produkt-Strukturdaten (`Product`/`Offer`) erst, wenn Preise verbindlich vom Server/Shopify kommen.
- Messung auf echten Geräten nach Freigabe einer Vorschau.

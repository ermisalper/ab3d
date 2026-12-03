# UX-Benchmark & Markenidentitäten · 02.12.2026

Grundlage für die Modernisierung von AB3D Swiss und CAPPATEX. Ziel: bewährte
Konzepte grosser Shops **übertragen**, nicht kopieren. Keine fremden Bilder,
Texte, Logos oder Layouts werden übernommen.

## 0. Methode und Ehrlichkeitshinweis

Am 02.12.2026 mit einem echten Browser (Chromium, Desktop 1440 px und iPhone-13-Emulation 390 px)
aus der Cloud-Umgebung abgerufen:

| Website | Ergebnis | Kennzeichnung |
|---|---|---|
| Apple (`apple.com/chde`) | Startseite, Produktseite iPhone 18 Pro, Kaufseite AirPods Pro 3 geladen | **[B]** beobachtet |
| Printify | Startseite, Katalog, Produktseite geladen | **[B]** |
| Nike CH | Startseite + Navigation geladen; Kategorieseite brach mit Client-Fehler ab | **[B]** teilweise |
| About You CH | Navigation, Vertrauensleiste, Kategorienstruktur geladen; Produktbilder blieben Platzhalter | **[B]** teilweise |
| Amazon.de | Keine Inhalte (HTTP 202, leere Seite) | – |
| Zalando, Zara, H&M, Uniqlo, ASOS, Canva | **Bot-Schutz** („Access Denied“ / „Nur einen Moment…“) | **[W]** |

Bot-Sperren wurden **nicht umgangen**. Für die gesperrten Sites stützen sich die Aussagen
auf allgemein bekannte, öffentlich dokumentierte Muster dieser Shops und auf
E-Commerce-UX-Forschung (z. B. Baymard Institute). Sie sind mit **[W]** markiert und
sollten bei Bedarf von euch im eigenen Browser kurz gegengeprüft werden.

## 1. Beobachtungen je Website

### Apple [B]
- **Startseite:** ein Produkt pro Vollflächen-Kachel; Headline aus 1 Wort + 1 kurzer Satz („iPhone – Entdecke das leistungsstärkste iPhone Line-up aller Zeiten.“); genau **zwei CTAs**: „Weitere Infos“ (gefüllt) und „Kaufen“ (Outline).
- **Navigation:** schmale, ruhige Leiste mit ~10 Produktbereichen, Suche und Warenkorb als Icons; darunter eine einzeilige Hinweisleiste.
- **Produktseite:** riesiges Bild/Typografie-Hero („Progressiv.“), darunter **lokale Unternavigation** (Überblick · Highlights · Design · Kameras · Performance · Technische Daten) und eine **schwebende Kaufleiste „Ab CHF 1199.– · Kaufen“**, die beim Scrollen sichtbar bleibt.
- **Storytelling-Reihenfolge:** Highlights → Design → Kamera → Video → Batterie → Performance → „Lohnt sich ein Upgrade?“ → Vergleich → Technische Daten. Jede Sektion: kurze, selbstbewusste Headline + 1–2 Sätze + grosses Bild.
- **Kaufseite:** Preis prominent, Optionen schrittweise, „Welches Modell ist das richtige für dich?“-Vergleich direkt auf der Kaufseite, FAQ darunter, kostenlose Gravur als Zusatznutzen.

### Printify [B]
- **Startseite:** Grossbuchstaben-Headline, darunter **drei Häkchen-Versprechen** (100 % gratis · 2000+ Produkte · weltweite Lieferung), ein einziger kräftiger CTA, Mikrotext „Keine Kreditkarte nötig“.
- **Katalog:** Zielgruppen-Tabs (Für dich · Männer · Frauen · Kinder · Accessoires · Wohnen), breite Suchleiste, Kategorien-Kacheln, kuratierte Reihen („Starter essentials“, „Top New Arrivals“).
- **Produktkarte:** Badge (Bestseller / Neu / Farbe hinzugefügt), Name, Marke+Modell, **„ab“-Preis**, Kurzangaben „7 Grössen · 16 Farben · 4 Anbieter“.
- **Produktseite:** Breadcrumb, Galerie mit Thumbnails, Druckverfahren als **erklärte Karte** („DTG – ideal für detailreiche Drucke, weiches Gefühl“) mit ⓘ-Info, dann Anbieterwahl, „Start designing“, aufklappbare Abschnitte (Über, Eigenschaften, Pflege, Grössentabelle mit cm/inch-Umschalter).

### Nike [B teilweise / W]
- **Navigation [B]:** Neu · Herren · Damen · Kinder · Sport + Kollaboration; Suche als breites Pill-Feld, Wunschliste und Warenkorb als Icons; Mini-Leiste oben (Store suchen · Hilfe · Sei dabei · Anmelden).
- **Hero [B]:** kompakte, sehr fette Versal-Headline („HÄNG DEN REGEN AB“) + Kategorie-Pills („Für Erwachsene“, „Für Kinder“) statt eines generischen Buttons.
- **Mobile-Menü [B]:** tief gegliedert nach Neuheiten, Bestseller, Geschenkideen, Trends, Marken.
- **Kategorie/PDP [W]:** Filter-Seitenleiste (Geschlecht, Grösse, Farbe, Preis, Sportart), Karten mit Farbanzahl, „By You“-Personalisierung als eigener Konfigurator, PDP: Galerie links, rechts Grösse → „In den Warenkorb“ → Favorit, Versand/Rückgabe aufklappbar.

### About You [B teilweise / W]
- **Navigation [B]:** Frauen/Männer/Kinder als erste Ebene, darunter Drops · Bekleidung · Schuhe · Sport · Accessoires · Streetwear · Premium · Top 100 · **SALE (rot)** · Marken · Inspiration. Suche mit Platzhalter „Suche nach Artikeln, Marken u…“.
- **Vertrauensleiste [B]:** schwarze Leiste mit drei Versprechen: kostenloser Versand & Rückversand · 30 Tage Rückgaberecht · Kauf auf Rechnung.
- **Ladezustand [B]:** sauberes Skeleton-Layout statt leerer Seite.
- **[W]:** starke Personalisierung, Outfit-Vorschläge, Live-Shopping, Creator-Kollektionen.

### Zalando, Zara, H&M, Uniqlo, ASOS, Canva, Amazon [W]
- **Zalando:** sehr gute Filter (Grösse speicherbar, Passform-Hinweis „fällt klein aus“), Gratis-Versand/Rückversand als Kernversprechen, kompakter Checkout.
- **Zara:** radikal reduzierte Editorial-Ästhetik, riesige Bilder, kaum UI, Kategorien als Textliste; Grössenwahl erst beim Klick auf „Hinzufügen“.
- **H&M:** klare Grid-Karten mit Farbtupfern, Member-Preise, „Look kaufen“.
- **Uniqlo:** Funktions-Storytelling (Material, Technologie), Grössentabellen pro Artikel, Bewertungen mit Passform-Skala.
- **ASOS:** sehr starke Suche mit Vorschlägen, „Fit Assistant“, Filter mit Anzahl-Treffern, Speichern-Herz auf jeder Karte.
- **Amazon:** Buy-Box (Preis, Lieferdatum, „In den Einkaufswagen“/„Jetzt kaufen“) immer rechts oben; **konkretes Lieferdatum** statt „3–5 Tage“.
- **Canva:** ein Eingabefeld „Was möchtest du gestalten?“ als Startpunkt, Vorlagen statt leerer Leinwand, Bearbeiten durch Antippen eines Elements, Druckprodukte: Design → Produkt → Vorschau → Bestellen in einem Fluss.

## 2. Die 15 wichtigsten übertragbaren Prinzipien

1. **Ein Ziel pro Bildschirm, maximal zwei CTAs** (Apple).
2. **Kurze, selbstbewusste Headlines** – 1–5 Wörter + 1 Erklärsatz (Apple, Nike).
3. **Vertrauensversprechen als feste Leiste** – 3 konkrete Punkte, nur wenn wahr (About You, Printify).
4. **Schwebende Kaufleiste** mit „ab“-Preis auf langen Produkt-/Studioseiten (Apple).
5. **Technik in Alltagssprache + ⓘ-Erklärung** (Printify-Druckverfahren-Karte).
6. **„ab CHF“ + Variantenzusammenfassung auf jeder Karte** („4 Farben · 5 Grössen“) (Printify).
7. **Klare erste Navigationsebene nach Zielgruppe/Produkt**, Suche immer sichtbar (Nike, About You).
8. **Skeleton-Ladezustände** statt Spinner/leerer Fläche (About You).
9. **Kuratierte Reihen** („Neu“, „Beliebt“, „Für Einsteiger“) statt einer endlosen Liste (Printify, Nike).
10. **Vorlagen statt leerer Leinwand** – Start mit Beispielen/Chips (Canva).
11. **Direkte Manipulation in der Vorschau** – antippen, ziehen, skalieren (Canva).
12. **Konkretes Lieferfenster** statt vager Angaben, sobald verifiziert (Amazon).
13. **Vergleich auf der Kaufseite** („Welches Material ist richtig für dich?“) (Apple).
14. **Mobile: Daumenzone** – Hauptaktion unten fixiert, Vorschau oben (alle).
15. **Grössen-/Passformhilfe direkt neben der Grössenwahl** (Zalando, Uniqlo).

## 3. Ist-Zustand unserer Seiten (Screenshots 02.12., lokale Vorschau) [B]

- Beide Marken teilen Logo (**„AB3D“ auch auf CAPPATEX**), Header, Umschalter „3D Objekte / CAPPATEX“, Farbwelt (Creme, Dunkelgrün, Terrakotta) und Serif-Typografie → wirken wie ein Shop.
- AB3D-Startseite ist auf 390 px **ca. 14 250 px lang** (Desktop ~7 600 px) → zu viele Abschnitte, Kernaktion geht unter.
- AB3D-Auftritt kommuniziert „Wohnaccessoires/Vasen“, kaum „Technologie, Präzision, 3D-Konfigurator“.
- CAPPATEX-Hero mit illustriertem Druckerkopf und T-Shirt ist sympathisch, wirkt aber nicht wie eine Modemarke (kein Fotomockup, kein Kollektions-Feeling).
- Positiv: klare Headlines, vorhandener Skip-Link, Kontakt-/Hilfe-Button, Prompt-Beispiele, solide Funktionsbasis.

## 4. Markenidentität AB3D Swiss

**Positionierung:** *Swiss precision for personal objects.* Aus deiner Idee wird ein präzise gefertigtes Objekt – geprüft, gedruckt und versandt in der Schweiz.

| Element | Festlegung |
|---|---|
| Wortmarke | „AB3D“ in enger Grotesk, das „3D“ als **Mono-Ziffern-Block**; Zusatz „SWISS“ klein gesperrt. Signet: Quadrat mit Schweizer-Kreuz-Proportion aus Schichtlinien (3D-Druck-Layer) |
| Farben | Papier `#F5F5F2`, Graphit `#141619`, Aluminium `#C9CDD2`, Stahl `#6B717A`, **Signalrot `#E1251B`** (nur Primär-CTA, Fokus, aktive Zustände) |
| Schrift | *Inter Tight* (Headlines/Text) + *JetBrains Mono* (Masse, Preise, technische Werte) – OFL, selbst gehostet |
| Bildsprache | Objekte freigestellt auf hellgrauem Grund, harte Studiolichter, Detail-Makros der Schichtstruktur, 3D-Viewer statt Fotos wo möglich |
| Grafische Elemente | feine Masslinien mit mm-Angaben, 8-px-Raster sichtbar in Hero-Hintergründen, nummerierte Schritte `01 — 04` |
| Tonalität | sachlich, präzise, du-Form, keine Superlative ohne Beleg |
| Bewegung | 200 ms Ease-out, Objekt dreht beim Scrollen leicht, `prefers-reduced-motion` respektiert |

**Seitenaufbau (Apple × professioneller Shop):**
- **Header:** Logo · Shop · Gestalten · Materialien · So funktioniert's · Suche · Konto · Warenkorb. Kein Markenumschalter.
- **Startseite (max. 6 Sektionen):** ① Hero mit drehbarem 3D-Objekt, Headline „Deine Idee. Präzise gefertigt.“, CTAs „Objekt gestalten“ / „Shop entdecken“ ② Vertrauensleiste (nur belegte Punkte: „Gefertigt in der Schweiz“, „Jeder Auftrag manuell geprüft“, „Versand CH & LI“) ③ Shop-Highlights als grosse Kacheln ④ Konfigurator-Teaser „In 4 Schritten“ ⑤ Material-Vergleich PLA/PETG/TPU in Alltagssprache ⑥ Galerie + FAQ.
- **Produktseite:** Galerie/3D-Viewer links, rechts Name, „ab CHF“, Farbe → Grösse → Menge, Lieferhinweis, CTA; darunter lokale Unternavigation (Überblick · Material · Masse · Pflege); **schwebende Kaufleiste**.
- **Konfigurator (Studio):** Fortschrittsleiste *Idee → Modell → Grösse & Material → Prüfung → Angebot*; Vorschau links gross, Optionen rechts; Preis live als „Richtpreis“ mit ⓘ; Druckbarkeits-Status als Ampel mit verständlichem Text; mobile: Vorschau oben, Schritte als Bottom-Sheet, CTA fixiert.

## 5. Markenidentität CAPPATEX

**Positionierung:** *Your idea, worn.* Eine eigenständige Modemarke, bei der jedes Teil ein Unikat ist – gestaltet mit KI, so einfach wie Canva.

| Element | Festlegung |
|---|---|
| Wortmarke | „CAPPATEX“ in kondensierter, fetter Versal-Schrift; Signet: zwei gegeneinander versetzte Klammern `⌐ ¬` als „Druckrahmen“ – funktioniert als Favicon und Etikett |
| Farben | Ink `#0B0B0C`, Bone `#F1EEE8`, Grau `#8C8A86`; Akzent **Cobalt `#2F4BFF`** (Empfehlung; Alternative Acid Lime `#D4FF3A`) – nur für CTA, Auswahl, Badges |
| Schrift | *Anton* oder *Archivo Condensed* (Display, Versal) + *Inter* (Text) – OFL, selbst gehostet |
| Bildsprache | Foto-Mockups unserer echten Blanks (vorhandene Kalibrierfotos), flach gelegt und am Bügel, harte Schatten, Editorial-Crop; Kollektionen als „Drops“ |
| Tonalität | kurz, energisch, du-Form, gelegentlich Englisch in Headlines („Make it yours.“), Erklärungen auf Deutsch |
| Bewegung | schnelle Wechsel (150 ms), Motiv „springt“ beim Generieren aufs Produkt |

**Seitenaufbau (Modeshop × Canva):**
- **Header:** Logo · Gestalten · Shop (T-Shirts · Tanktops · Langarm · Poster) · Kollektionen · Galerie · Suche · Konto · Warenkorb.
- **Vertrauensleiste:** nur belegte Versprechen (z. B. „Einzeln für dich gedruckt“, „Sichere Zahlung“, Versandangabe erst nach Abnahme).
- **Startseite:** ① Vollbild-Hero mit Foto-Mockup Front/Back + **Canva-Eingabefeld** „Beschreibe dein Motiv…“ mit Beispiel-Chips direkt im Hero ② Kategorie-Kacheln (nur verfügbare Produkte) ③ Drops/Kollektionen im Grid ④ „So einfach geht's“ in 3 Schritten ⑤ Galerie (freigegebene Werke) ⑥ FAQ.
- **Kategorieseite:** Filter Produkt · Farbe · Grösse · Preis (nur echte Daten), Sortierung, Karten mit Mockup, „ab CHF“, Farbtupfer, „Selbst gestalten“-Badge.
- **Produktseite:** Galerie links (Front/Back), rechts Name, Preis, Farbe als Swatches, Grösse + Grössentabelle direkt daneben, „Motiv gestalten“ oder „In den Warenkorb“, Details/Pflege/Versand aufklappbar.
- **Studio (Canva-Prinzip):** 3 Tabs *Motiv · Produkt · Platzierung*; grosse Live-Vorschau in der Mitte mit Front/Back-Umschalter; Motiv per Ziehen/Pinch verschieben und skalieren; „Druckqualität“-Anzeige statt DPI (sehr gut / gut / zu unscharf – „Motiv kleiner ziehen“); Rückgängig/Wiederholen; automatisches Speichern sichtbar („Gespeichert ✓“). Mobile: Vorschau oben, Werkzeuge als Bottom-Sheet, CTA fixiert.

## 6. Gemeinsame Qualitätsregeln (beide Marken)

- Mobile first, geprüft bei 320 / 390 / 768 / 1440 px; Touch-Ziele ≥ 44 px.
- Schriften selbst gehostet, `font-display: swap`, max. 2 Familien je Marke; Bilder WebP/AVIF mit festen Seitenverhältnissen (kein Layout-Springen).
- Skeletons für Katalog, Vorschau und Konto; Fehlermeldungen in Alltagssprache mit nächstem Schritt.
- Warenkorb als Seitenleiste (Drawer) mit Zwischensumme, klarer Hinweis, was noch fehlt (z. B. „Grösse wählen“).
- Keine erfundenen Versprechen (Lieferzeit, Gratisversand, Rückgabe), bevor sie geschäftlich bestätigt und im Code als freigegeben hinterlegt sind.
- WCAG 2.2 AA: Kontrast, Fokus sichtbar, Tastaturbedienung, Alternativtexte.

## 7. Umsetzungsreihenfolge (aktualisiert)

1. **Markenfundament:** Marken-Konfiguration, Host-/Pfad-Routing, getrennte Layouts, Design-Tokens je Marke, Schriften selbst gehostet, Logos/Favicons/OG-Bilder als SVG/PNG. *(ab sofort, läuft ohne Domains über die bisherige Adresse: AB3D unter `/`, CAPPATEX unter `/cappatex` mit eigenem Layout)*
2. **Header, Footer, Startseiten** beider Marken neu.
3. **Katalog & Produktkarten**, Produktseite mit schwebender Kaufleiste.
4. **Studios:** CAPPATEX-Canva-Layout, AB3D-Konfigurator-Schritte (bestehende Logik bleibt, nur Oberfläche neu).
5. **Warenkorb-Drawer, Konto, Fehler-/Ladezustände.**
6. Browser-Abnahme 320/390/1440 + Lighthouse.

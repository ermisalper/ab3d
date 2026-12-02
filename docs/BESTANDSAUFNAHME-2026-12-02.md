# Bestandsaufnahme AB3D Swiss & CAPPATEX · 02.12.2026

Erstellt von Claude Code auf Branch `claude/bestandsaufnahme-2026-12`, abgezweigt
von `codex/cappatex-production` @ `ad095d0`. Dieses Dokument ändert keinen Code,
keine Sperre und keine Konfiguration. Kennzeichnung: **[B]** = selbst beobachtet
(Code, Git, Testlauf), **[D]** = laut Projektdokumentation, **[A]** = Annahme/Einschätzung.

## 1. Branch, Commit, Umfang

| Punkt | Stand |
|---|---|
| Repository | `ermisalper/ab3d` [B] |
| Entwicklungsbranch | `codex/cappatex-production`, HEAD `ad095d065b22…` vom 02.12.2026 – identisch mit dem genannten Commit, nichts Neueres [B] |
| Dateien | 422 versionierte Dateien [B] |
| `main` | `f64d13a`, deutlich älter (≈ 93 Commits zurück) [B/D] – nicht verwenden |
| Offene Dependabot-PRs | u. a. Next 16.3.1, Tailwind 4.3.3, Wrangler 4.123, GitHub-Actions-Updates [B] – vorerst nicht mergen (Lockfile-Stabilität bis zum Launch) |
| Hosting | OpenAI Sites, Projekt `appgprj_…`, D1-Binding `DB`, R2-Binding `BUCKET` (`.openai/hosting.json`) [B] |
| Aktuelle Adresse | `ab3d-swiss-design.berk-ermis.chatgpt.site` (fest in `layout.tsx`, `sitemap.ts`, `robots.ts`) [B] |
| Schreibzugriff Claude | vorhanden – Branch kann gepusht werden [B] |

## 2. Teststand

- **Lokal in dieser Umgebung:** `pnpm install --frozen-lockfile` + `pnpm check` → **965/965 Tests bestanden**, 0 übersprungen, TypeScript, ESLint und Produktionsbuild erfolgreich [B]. (Node 22.23.5 lokal; CI nutzt Node 24.)
- **GitHub-CI:** Lauf `46935190072` für `ad095d0` → `success` [B].
- **Nicht** geprüft/abgenommen: Browser-Sichtprüfung (Desktop/320/390), Live-Login, echte Shopify-/Printify-/Meshy-/OpenAI-Aufrufe, Zahlungen, Webhook-Zustellung, Druckqualität [B/D]. Offline-Tests ≠ Live-Abnahme.

## 3. Architektur und vorhandene Funktionen

**Technik [B]:** Next.js 16.2 / React 19 auf **vinext + Vite** als Cloudflare Worker (`worker/index.ts`), D1 über rohe SQL-Statements + Drizzle-Schema (`db/schema.ts`, ~25 Tabellen), Migrationen `drizzle/0000–0016`, Tailwind 4 + eigene CSS-Dateien (~1 600 Zeilen, `globals.css`, `ui-refresh.css`, `cappatex/studio.css`).

**Login [B]:** ausschliesslich „Anmeldung mit ChatGPT“ – die Plattform setzt die Header `oai-authenticated-user-email` (`app/chatgpt-auth.ts`). Es gibt **kein eigenes Kundenlogin** (E-Mail/Passwort, Shopify-Kundenkonto o. Ä.).

**AB3D [B/D]:** Shop (Shopify-Kollektion), KI-Studio (`ai-design-studio.tsx`, 81 KB) mit Text/Bild→3D über Meshy, GLB-Viewer, Grössenskalierung, CHF-Richtpreis (`production-quote.ts`), Fertigungsanfragen (`/api/production-orders`), Betreiberbereich `/betrieb` mit Prüfstatus (neu → in Prüfung → Rückfrage → geprüft → abgeschlossen), interne versionierte Angebotsentwürfe (`production-offer.ts`, Tabellen aus Migration 0014), Modellgalerie mit Einwilligung, Kundenkonto, Tokenkäufe (gesperrt), Creator-Abos (Anfragen).

**CAPPATEX [B/D]:** Studio + Designer (Front/Back, Positionierung, DPI-/Rasterprüfung), OpenAI-Bildgenerierung, Uploads, gespeicherte Gestaltungen inkl. Wiederaufnahme, unveränderliche Snapshots, Vorbereitung → Shopify-Checkout, HMAC-geprüfter `orders/paid`-Webhook, Printify-Entwurfsvorbereitung, Fulfillment-Tabellen, Betreiberansicht `/cappatex/betrieb`, Katalog-Audit-Skript.

**Sicherheitsmechanismen [B/D]:** serverseitige Preise, Idempotenz bei Tokenbuchungen/Checkout, KI-Anfragegrenzen (12/10 min, 30/Tag, 100/Tag gesamt), Freigabeschalter (Checkout, Fulfillment, Auto-Produktion = aus), leere Verkaufs-/Versand-/Tokenregister, Security-Header im Worker.

## 4. Kritische Fehler und offene Aufgaben

Keine fehlschlagenden Tests oder Build-Fehler gefunden [B]. Kritisch sind vor allem fehlende Funktionen und Voraussetzungen:

| # | Thema | Art | Wirkung |
|---|---|---|---|
| K1 | **Kein vollständiges D1-Backup mit Restoreweg** [D] | Blocker extern | Keine Produktionsmigration 0014–0016, kein neues Deployment |
| K2 | **Migration 0016**: Spaltenkopie UPDATE/DROP/RENAME auf `accounts.token_balance` [B] | Risiko | Siehe Empfehlung unten |
| K3 | **Login nur über ChatGPT-Konto** [B] | Geschäftsrisiko | Kundinnen ohne ChatGPT-Konto können weder speichern noch bestellen → grosse Conversion-Hürde |
| K4 | **Marken vermischt** [B]: ein Header mit Umschalter „3D Objekte / CAPPATEX“, „CAPPATEX by AB3D“, CAPPATEX-Titel endet auf „\| AB3D“, eine Sitemap/OG-Bild/Favicon/Impressum für beide, gemeinsame Kontakt-E-Mail | P0-Anforderung offen | Getrennte Websites fehlen komplett |
| K5 | **Rechtliche Angaben fehlen** [B]: Impressum zeigt „Vor Publikation ergänzen“ für Betreiber, Adresse, Rechtsform | Blocker Betreiber | Kein öffentlicher Verkauf möglich |
| K6 | **CAPPATEX-Nachweise laufen am 21./22.12. ab** [D] | Termin | Neuprüfung zwingend ca. 15.–18.12. |
| K7 | CAPPATEX: keine freigegebenen Preise, keine CH/LI-Versandabnahme, Produkte nur Shopify-Entwürfe, Blankokollektion unveröffentlicht [D] | Blocker Betreiber/extern | Nichts ist tatsächlich bestellbar |
| K8 | Shopify-Tarif „Pause and Build“ [D] | Blocker Betreiber | Für echten Checkout ist ein bezahlter Tarif nötig [A] |
| K9 | AB3D: Angebotsannahme, vollständige Adresse, Zahlungsnachweis, dauerhafte Dateiablage (R2), Fertigungsfreigabe, Versand, QS fehlen als Ablauf [D/B] | Entwicklung | Individuelle Aufträge nicht abschliessbar |
| K10 | Hoodie, Pullover (Printify-404), T-Shirt-/Langarm-Rückseiten, Tanktop Schwarz/M gesperrt [D] | Katalog | Reduziertes Startsortiment |
| K11 | Designsprache beider Marken identisch (Georgia-Serif, Creme/Terrakotta) [B] | Design | Wirkt nicht wie zwei Marken; AB3D wirkt eher „Wohnaccessoires“ als „Technologie“ |

**Empfehlung zu K2 [B/A]:** `ensureAccount()` setzt `token_balance` bereits **explizit auf 0** (`db/account.ts`). Der riskante Spaltentausch in 0016 ändert nur den Datenbank-Default und ist für neue Konten fachlich nicht nötig. Vorschlag: 0016 auf den ungefährlichen Teil (`ai_usage_admissions` + Indizes) reduzieren und den Default-Wechsel ersatzlos streichen oder auf später verschieben. Voraussetzung: 0016 wurde nachweislich noch nicht live angewendet (laut Doku: Live-DB hat 21 Tabellen, neue Tabellen fehlen [D]). Erst nach deiner Freigabe umsetzen.

## 5. Empfohlene Architektur für zwei getrennte Websites

**Empfehlung: eine Codebasis, ein Sites-Projekt, zwei eigene Domains, Marke wird über den Hostnamen bestimmt.** Kein Monorepo-Umbau, keine zweite Datenbank.

- Grund: D1, R2, Konten, Tokens, Bestellungen und alle Schutzmechanismen bleiben exakt wie sie sind; kein Datentransfer, keine zweite Migration. Geringstes Risiko bis 23.12. [A]
- **Technik:** Im Worker (`worker/index.ts`) wird der `Host` gelesen. Auf der CAPPATEX-Domain wird intern `/` → `/cappatex`, `/kontakt` → `/cappatex/kontakt` usw. umgeschrieben; AB3D-Pfade sind dort nicht erreichbar (Weiterleitung zur AB3D-Domain bzw. 404) und umgekehrt. Eine zentrale `brand`-Konfiguration (Name, Farben, Logo, Favicon, OG-Bild, Kontakt, Rechtstexte, Sitemap, robots) wird pro Request aus dem Host gewählt; `metadataBase`, Sitemap und robots werden markenabhängig.
- **Getrennt pro Marke:** Header/Navigation (kein Umschalter mehr), Startseite, Designsystem (CSS-Variablen je Marke), Katalog (bereits getrennte Shopify-Kollektionen), Studio, Warenkorb (Warenkorb-Schlüssel mit Markenpräfix), Checkout-Rückleitungen, Kontaktseite, SEO, Favicon, OG-Bilder, Rechtstexte, E-Mail-Betreff/Bestellreferenzen.
- **Gemeinsam im Hintergrund:** D1, R2, Konto/Token-System, API, Sicherheitslogik, UI-Grundbausteine, Betreiberbereich.
- **Login/Cookies:** Cookies sind pro Domain getrennt → Kundinnen melden sich auf jeder Website separat an; das Konto (E-Mail) ist dasselbe. Muss in Datenschutzerklärung transparent erklärt werden. Callback-Pfade (`/callback`) pro Domain prüfen.
- **Zu prüfen (offen):** Unterstützt OpenAI Sites **zwei Custom Domains auf demselben Projekt** und liefert das Login auf beiden? Laut Hilfecenter gibt es „Add domain“ in den Site-Einstellungen; ob mehrere Domains gleichzeitig gehen, ist nicht belegt [A]. Fallback: CAPPATEX auf derselben Codebasis als zweites Sites-Projekt – dann aber vermutlich eigene D1 → deutlich mehr Aufwand und Risiko. Bis zur Klärung läuft alles auch auf der bisherigen Adresse mit `/cappatex` (Entwicklungsmodus).
- **Vor dem Domainwechsel:** bestehende `/cappatex`-URLs per 301 auf die neue Domain umleiten.

## 6. Designkonzept AB3D Swiss

*„Präzision, die man anfassen kann.“*

- **Charakter:** technisch, ruhig, präzise; Schweizer Grafik (Raster, klare Typo, viel Weissraum).
- **Farben:** Papierweiss `#F6F6F4`, Graphit `#16181B`, Stahlgrau `#8A9099`, ein sparsamer Signalton (Schweizer Rot `#E1251B`) nur für Primär-CTA/Fokus; Erfolg/Warnung als ruhige Grün/Ambertöne.
- **Typografie:** moderne Grotesk (z. B. *Inter Tight* oder *Geist*, OFL, **selbst gehostet** – keine Google-Fonts-CDN aus Datenschutz-/Ladezeitgründen); Masse/Preise in einer Mono-Schrift (*Geist Mono/JetBrains Mono*) → „Werkstatt-Präzision“.
- **Startseite:** Hero mit interaktivem 3D-Objekt (vorhandene GLB), Massbandlinien/mm-Angaben als grafisches Element; zwei klare Wege „Aus dem Shop kaufen“ / „Eigenes Objekt gestalten“; Ablauf in 4 Schritten; Material-Kacheln PLA/PETG/TPU mit Eigenschaften in Alltagssprache; Vertrauensblock (Fertigung in der Schweiz auf Bambu Lab H2S, manuelle Prüfung jedes Auftrags, Versand CH/LI).
- **Studio:** geführter Assistent mit Fortschrittsleiste (Idee → Modell → Grösse & Material → Prüfung → Angebot), technische Begriffe mit „ⓘ“-Erklärungen, Ampel für Druckbarkeit („geprüft / wird manuell geprüft / nicht druckbar“).
- **Bewegung:** dezente Übergänge (150–250 ms), `prefers-reduced-motion` respektieren.

## 7. Designkonzept CAPPATEX

*„Wear your idea.“* – eigenständige Modemarke, kein Zusatz „by AB3D“ im Kundenauftritt.

- **Charakter:** urban, kreativ, editorial; grosse Bilder, Kontraste, Energie.
- **Farben:** Tiefschwarz `#0B0B0C`, Knochenweiss `#F2EFE9`, ein kräftiger Akzent (Vorschlag *Electric Cobalt* `#2F4BFF` oder *Acid Lime* `#D4FF3A` – Entscheidung bei der Abstimmung), Kollektionsfarben je Drop.
- **Typografie:** markante kondensierte Display-Schrift für Headlines (z. B. *Anton* oder *Archivo Condensed*, OFL), neutrale Grotesk für Text; alles selbst gehostet.
- **Startseite:** Vollbild-Hero mit Mockup-Paar (Front/Back), Kategorien als grosse Kacheln (T-Shirt, Tanktop, Langarm, Poster – nur verfügbare), „Kollektionen/Drops“-Raster, 3-Schritte-Erklärung (Idee → Platzieren → Bestellen), Kundengalerie (nur freigegebene Werke).
- **Studio:** Canva-ähnlich vereinfacht: links Produkt/Farbe/Grösse, Mitte grosse Live-Vorschau mit Front/Back-Umschalter, rechts Motiv (KI-Prompt mit Beispiel-Chips oder Upload); Qualitätsanzeige statt „DPI“ („Druckqualität: sehr gut / ausreichend / zu unscharf – Motiv kleiner ziehen“).
- **Mobile:** Studio als unteres Panel mit Tabs (Motiv · Produkt · Platzierung), Vorschau bleibt oben sichtbar.

## 8. Priorisierter Umsetzungsplan bis 23.12.2026

| Zeitraum | Entwicklung (Claude) | Betreiber (du / ermisalper) |
|---|---|---|
| **03.–04.12.** | Marken-Konfiguration + Host-Routing im Worker, markenabhängige Metadaten/Sitemap/robots/Favicon; Tests | Domains nennen; Sites-Einstellungen prüfen (mehrere Domains?); Backup-Anfrage an Sites-Support senden; Entscheidungen Abschnitt 9 |
| **05.–10.12.** | Getrennte Header/Startseiten/Designsysteme, Warenkorb-Trennung, Kontakt- und Rechtsseiten je Marke, mobile Optimierung 320/390, Studio-UX beider Marken | Logos/Markenfarben bestätigen; Rechtsangaben liefern; Shopify-Tarif entscheiden |
| **11.–16.12.** | AB3D: Angebot → Annahme → Adresse → Zahlung → Datei in R2 → Fertigungsfreigabe → Versand/QS (manuell geführt); CAPPATEX-Bestellweg mit simulierten Antworten vollständig durchtesten; Migrations-/Backup-/Rollback-Plan; 0016 entschärfen | Preise & CH/LI-Versand festlegen; Printify-/Shopify-Nachweise **neu prüfen (vor 21.12.!)**; Backup bereitstellen |
| **17.–20.12.** | E2E- und Browsertests, Sicherheitsprüfung, Fehlerkorrekturen, privates Deployment (nur mit Backup) | Testbestellung freigeben, private Abnahme beider Seiten |
| **21.–23.12.** | Regression, Performance, Launch-Checkliste | Verkaufsfreigabe, Domains live schalten |

P2 (nach Launch): Trend-Katalog-Automatisierung (nur modulare Vorbereitung/Schnittstelle, falls Zeit), B2B, Mehrsprachigkeit.

## 9. Benötigte Entscheidungen und Freigaben

1. **Domains:** ~~Welche Domains besitzt ihr?~~ → Antwort 02.12.: **noch keine**; zuerst alles fertigstellen. Entwicklung läuft daher über die bisherige Adresse (AB3D `/`, CAPPATEX `/cappatex` mit eigenem Layout); Domains werden später nur eingetragen.
2. **Hosting:** Bei OpenAI Sites bleiben, eine Codebasis mit zwei Domains (Empfehlung)? → Bitte in den Site-Einstellungen nachsehen, ob „Add domain“ mehrfach möglich ist.
3. **Kundenlogin:** Ist „Anmeldung nur mit ChatGPT-Konto“ für den Verkaufsstart akzeptabel? Alternative (eigenes E-Mail-Login) ist ein grösserer Umbau und ggf. neuer Dienst.
4. **Rechtlicher Anbieter:** Name und veröffentlichbare Adresse für das Impressum (Privatperson oder Firma); getrennte Kontakt-E-Mails je Marke?
5. **Shopify-Tarif:** Antwort 02.12.: wird gewechselt, **sobald alles läuft**.
6. **D1-Backup:** Den vorbereiteten Text aus `docs/NEXT-MANUAL-STEPS.md` (Abschnitt 2) an den Sites-Support senden.
7. **Migration 0016 entschärfen** (Abschnitt 4, K2) – Freigabe ja/nein.
8. **AB3D-Zahlung für individuelle Angebote:** z. B. Shopify-Rechnung/Entwurfsbestellung pro Angebot (Empfehlung, kein neuer Dienst) oder Banküberweisung/TWINT manuell.
9. **CAPPATEX-Preise, Margen, Versandkosten CH/LI** – kommen von euch; ich baue nur die Prüf- und Freigabelogik.
10. **Designrichtung:** Abschnitte 6 und 7 bestätigen oder anpassen (inkl. CAPPATEX-Akzentfarbe).

## 10. Realistische Einschätzung bis Weihnachten

- **Sehr wahrscheinlich fertig (Entwicklung):** zwei getrennte Markenauftritte auf einer Codebasis, neues Design beider Startseiten/Header/Studios, mobile Optimierung, SEO je Marke, AB3D-Auftragsablauf als manuell geführter MVP, vollständig simulierter CAPPATEX-Bestelltest. [A]
- **Fertig nur, wenn eure externen Schritte bis ca. 12.12. erledigt sind:** echter Verkauf CAPPATEX (Preise, Versand, Shopify-Tarif, Nachweis-Erneuerung, Webhooks), Live-Domains, Impressum, Deployment (Backup!). [A]
- **Nicht bis Weihnachten:** automatischer Trend-Katalog, B2B, Hoodie/Pullover (abhängig von Printify), Vollautomatisierung der Produktion. [A]
- **Grösstes Risiko:** fehlendes D1-Backup → ohne Backup kein sicheres Deployment des neuen Stands.

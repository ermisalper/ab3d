---
name: cappatex-video-ads
description: Kurze Hochformat-Werbevideos für CAPPATEX auf Instagram, Facebook und TikTok planen, mit Higgsfield erzeugen, schneiden und prüfen. Verwenden bei Reels, Meta Ads, Storyboards, Video-Prompts oder der Beurteilung eines Werbevideos.
---

# CAPPATEX-Videoanzeigen

Zuerst den Skill `cappatex-marketing` lesen: eine Zielgruppe, eine Aussage, Regeln.

## Aufbau, 8 bis 12 Sekunden

| Zeit | Aufgabe |
| --- | --- |
| 0 bis 1.5 s | Aufhänger. Bewegung und lesbarer Text ab dem ersten Bild, kein Einblenden, kein Logo-Vorspann |
| bis 3 s | Auflösung und Marke. CAPPATEX ist sichtbar |
| bis 6 s | Verwandlung: die Idee landet auf dem Shirt, möglichst an einer Person |
| bis 8 s | Vielfalt: zwei bis drei schnelle Beispiele, je rund eine halbe Sekunde |
| Schluss | Frage an die Zuschauenden und Logo. Das letzte Bild führt in das erste zurück |

- Ein Gedanke pro Bild, höchstens vier Wörter pro Texttafel.
- Ohne Ton verständlich, mit Ton besser. Musik nur mit Rechten für Werbung.
- Drei Aufhänger pro Video vorbereiten, der Rest bleibt gleich. So zeigt der Test, was wirkt.

## Format und sichere Zone

1080 × 1920, 24 oder 30 Bilder pro Sekunde, H.264. Text, Logo und Hauptmotiv bleiben innerhalb von
**x 65 bis 1015 und y 269 bis 1248**. Das entspricht 14 % oben, 35 % unten und 6 % an den Seiten frei.
Diese Werte nennen mehrere Fachseiten mit Verweis auf Meta. Vor dem Schalten in der Vorschau des Werbeanzeigenmanagers prüfen.

## Look

- Farben: Kobalt `#2f4bff`, Käsegelb `#ffc21a`, Koralle `#ff4a2e`, Schwarz `#0b0b0c`, Bone `#f1eee8`.
- Riesige Anton-Schrift auf gerissenen Papierstreifen, leicht schräg. Rasterpunkte, Collage, Bewegung wie Stop-Motion.
- Material zum Anfassen (Papier, Knete, Stoff, echter Käse) statt glatter KI-Optik.
- Passt zum Canva-Trend 2027 «Rebel by Design»: übergrosse Schrift, Collagen, Farbkleckse, kräftige Farben.

## Ablauf mit Higgsfield

1. Bewegte Vorschau als HTML bauen (Vorlage im Release-Branch: `docs/marketing/video-2/vorschau.html`). Kostet nichts.
2. Preise abfragen und Berk eine Obergrenze zur Freigabe nennen. Ohne Freigabe nichts erzeugen.
3. Standbilder zuerst. Erst wenn sie stimmen, daraus 4-Sekunden-Clips in 720p.
4. Text, Logo und Adresse nie von der KI schreiben lassen, sondern im Schnitt darüberlegen.
5. Einzelbilder prüfen: Hände, Gesichter, Stoff, Druckposition, falsche Buchstaben, fremde Marken.
6. Erst nach Berks Freigabe des Entwurfs in 1080p erzeugen.
7. Dauer, Kosten, Auftragsnummern und Freigabe unter `docs/marketing/<video>/` festhalten.

## Prüfliste vor der Freigabe

- [ ] Nach einer Sekunde ist klar, worum es geht, auch ohne Ton.
- [ ] CAPPATEX ist spätestens nach drei Sekunden zu sehen.
- [ ] Alles Wichtige liegt in der sicheren Zone.
- [ ] Gezeigt werden nur Shirts in Schwarz oder Weiss mit Druck vorne.
- [ ] KI-Beispiele sind gekennzeichnet, nichts wirkt wie ein echter Kunde.
- [ ] Zielseite, Preis und Verkauf funktionieren, bevor Geld in die Anzeige fliesst.

## Messen

| Kennzahl | Frage | Wenn schwach |
| --- | --- | --- |
| 3-Sekunden-Aufrufe geteilt durch Impressionen | Hält der Aufhänger? | anderen Aufhänger testen |
| Anteil, der bis zum Schluss schaut | Trägt die Geschichte? | kürzen, Verwandlung früher |
| Klickrate auf den Link | Ist der nächste Schritt klar? | Schlussfrage und Knopf ändern |
| Motive pro Besuch, Bestellungen pro Besuch | Hält die Seite das Versprechen? | Studio und Preisanzeige prüfen |

Richtwerte aus Blogs sind keine Ziele. Eigene Fassungen miteinander vergleichen.

## Quellen

Gelesen über Suchergebnisse am 28.12.2026, die Originalseiten waren nicht abrufbar.

- Drei Arten von Aufhängern und Vielfalt der Anzeigen: [Social Media Today](https://www.socialmediatoday.com/news/meta-shares-tips-on-reels-hooks-creative-diversification-in-ads-and-threa/808182/)
- Marke und Botschaft in den ersten fünf Sekunden, laut Meta 1.7-mal häufiger in den besten 20 % bei der Kaufabsicht:
  [Social Media Today](https://www.socialmediatoday.com/news/meta-shares-reels-tips-for-marketers/806808/)
- Sichere Zone: [Apogee](https://www.apogee.ad/en/blog/meta-ads-safe-zones/)
- KI-Hinweis in Anzeigen, bei fotorealistischen Personen direkt neben «Gesponsert»:
  [Meta](https://about.fb.com/news/2025/02/gen-ai-transparency-metas-ads-products/)
- Designtrends 2027: [Canva](https://www.canva.com/newsroom/news/canva-2027-design-trends/), [SmartCompany](https://www.smartcompany.com.au/marketing/perfect-is-out-canva-five-big-design-trends-for-2027/)

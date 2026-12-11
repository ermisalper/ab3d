# Auftrag an Claude · AB3D Swiss und CAPPATEX zum Produktstart vorbereiten

Der Text ab «Dein Auftrag» ist zum Kopieren in Claude Code gedacht.

## Dein Auftrag

Du arbeitest am bestehenden Projekt `ermisalper/ab3d` für Berk. Baue beide Marken
auf dem bereits integrierten Design weiter. CAPPATEX braucht zuerst eine
verlässliche Produktvorschau und eine sinnvoll erweiterte Produktauswahl.
AB3D braucht einen ebenso verständlichen Ablauf vom Objekt oder Studio-Modell
zur Anfrage bzw. zum Shopkauf. Die Abnahme und die anschliessende Veröffentlichung
sind getrennte Schritte.

### 1. Ausgangsstand und Zusammenarbeit

- Hole `origin` und prüfe Branch, Arbeitsbaum, offene PRs und ihre exakten
  Kopf-Commits. Das gemeinsame Design ist ab `main` bei `397c3ec` integriert.
  Codex arbeitet am aktuellen [PR #13](https://github.com/ermisalper/ab3d/pull/13)
  auf `codex/shopify-shared-catalog`. `4686d03` enthält den Printify-Nachweis.
  Prüfe den jüngsten Kopf, bevor du einen Befund übernimmst. PR #9 enthält
  Claudes ältere Übergabe. Übernimm daraus nichts doppelt.
- Lies `CLAUDE.md`, `SECURITY.md`, `docs/KOMMUNIKATION.md`,
  `docs/CHATGPT-CODEX-HANDOFF.md`, `docs/PRINTIFY-REVALIDIERUNG-2026-12.md`,
  `docs/CAPPATEX-MOCKUP-CALIBRATION.md` und
  `docs/CAPPATEX-SALES-AND-SHIPPING-ACCEPTANCE.md`.
- Verwende für neue Frontend-Arbeit einen eigenen Branch ab aktuellem `main`,
  etwa `claude/produktstart-ui-2026-12`, mit einem Entwurfs-PR. Vergleiche
  vor dem ersten Edit die geänderten Dateien mit PR #13. Dessen CAPPATEX-
  Startseite, Produktdetail-Loader und Katalog-Kompatibilitätstest sind gemischt.
  Falls du diese gleichzeitig brauchst, notiere Datei, Abschnitt und gewünschte
  Änderung in deinem PR und vereinbare, wer sie in welchem PR umsetzt.
- Du betreust UI, Navigation, Texte, Fotos und deren Darstellung, responsive
  Ansichten und Komponententests. Codex betreut Printify- und Shopify-Nachweise,
  Profilregister, Druckdatei, APIs, Sicherheit, Webhooks, Zahlung, Versand und
  Hosting. Ändere gemeinsame Verträge erst nach einer Abstimmung in GitHub.
  Beim Öffnen des Entwurfs-PR verlinkst du die Übergabe und den Codex-PR und
  nennst die Dateien, die du bearbeitest.

### 2. Höchste Priorität · Das Motiv muss auf das gewählte Produkt passen

Nutze den vorhandenen Ablauf **Motiv → Produkt → Prüfen** und die bestehende
Farbwelt. Arbeite zuerst mit einem einzigen gespeicherten synthetischen Motiv.
Der Wechsel von Produkt, Variante oder Seite braucht keine erneute Generierung.
Für Vorder- und Rückseite können verschiedene Motive und Platzierungen gelten.

1. **Drei Ansichten unterscheiden.** Beim Platzieren zählt das verifizierte
   Blankofoto der passenden Farbe und Seite samt kalibriertem Rechteck. Eine
   getragene oder seitliche Ansicht dient zur Produktauswahl, solange für sie
   keine eigene Fotogeometrie bestätigt ist. In der abschliessenden Prüfung
   zeige die vom Server gerenderte Verkleinerung der konkreten Druckdatei.
   Kennzeichne ältere gespeicherte Vorschauen und die Referenzgrösse des Fotos.
2. **Geometrie aus einer Quelle.** Prüfe die bestehende Berechnung
   `placementGeometry` in `app/cappatex-print-profile.ts` und den Server-Raster
   in `app/cappatex-print-raster.ts`. Verwende die vorhandenen Felder für
   Mitte und relative Breite sowie die Originalbildpixel. Vermeide eine dritte
   unabhängige Formel für Produktvergleich oder gespeicherte Vorschau. Falls
   eine zusätzliche gemeinsame Projektion nötig ist, beschreibe den Vertrag
   als Datei:Zeile für Codex samt Altformat- und Rundungsverhalten.
3. **Keine heimliche Veränderung.** Bewahre das Seitenverhältnis, Transparenz
   und Seitenwahl beim Produktwechsel, Speichern und Wiederöffnen. Eine alte
   Platzierung passt nicht automatisch zu einer anderen Druckfläche. Zeige
   wann eine Neuauswahl nötig ist und biete «Passend einfügen» bzw.
   «Zentrieren» ausdrücklich an. Wenn Bild oder Produktfoto fehlen, erkläre
   den Grund und erhalte das Motiv. Keine Freigabe über ein beliebiges Ersatzfoto.
4. **Grösse und Auflösung.** Zeige Druckmass in cm und eine knappe Warnung bei
   zu wenig DPI. Prüfe dasselbe transparente Quadrat, Hochformat, Querformat
   und ein kleines Bild auf einer kleinen und grossen Produktgrösse. Teste
   Rand, Mitte, deutlich ausserhalb, Seitenwechsel, verlorene Verbindung,
   kaputtes Bild, Neuladen und Wiederaufnahme. Die Browser-Ansicht und die
   serverseitig erzeugte Datei müssen sich anhand derselben Prüfmarken vergleichen
   lassen. Bildschirmfarbe, Stofffalten und physischer Druck bleiben eigene
   Abnahmepunkte.
5. **Keine flache Abkürzung für gekrümmte Artikel.** Ein Sweatshirt-Foto mit
   sichtbarer Wölbung, der Rundumdruck einer Tasse und eine Hülle mit
   Kameraausschnitt brauchen jeweils eine gemessene Darstellung. Erstelle
   einen überprüfbaren Vorschlag mit markiertem Testmotiv, Bezugspunkten,
   zulässiger Abweichung und separater Druckdatei. Dehne das Rechteck nicht
   auf ein unpassendes Foto. Stelle Beispiele bis zur Abnahme als Testdaten dar,
   ohne sie der Kundenauswahl hinzuzufügen.

Nutze mindestens zwei unterscheidbare synthetische Motive, beispielsweise
eine farbige Ecke und ein asymmetrisches Kreuz, damit ein Spiegeln, falsche
Seite oder Verschieben im Test sichtbar wird. Ergänze gezielte
Bedienungstests gegen die echten Komponenten. Browser-Abnahme bei 320 und
390 Pixel und auf Desktop mit erlaubtem Zugriff. Halte pro Abweichung
Quelle, Variante, Seite, Referenzgrösse, Viewport und Prüfart fest.

### 3. CAPPATEX · Sortiment und Produktseite erweitern

Bekannter Stand aus der lesenden Prüfung vom 10.12.2026:

| Gruppe | Tatsächlicher Stand | Priorität |
| --- | --- | --- |
| Gildan 64000 T-Shirt | Zehn SKUs gegen den Shopify-Entwurf abgeglichen. Frontdaten und Fotos geprüft. | Referenzprodukt für die erste vollständige Abnahme |
| Bella+Canvas 3480 Tanktop | Sechs Front- und sechs Rückseiten geprüft. Die zusätzliche gesperrte Variante bleibt ausgeschlossen. | Seitenwechsel und getrennte Motive |
| Gildan 2400 Langarmshirt | 14 Vorderseiten geprüft. | Weitere Kleidung ohne erfundene Rückseiten |
| EU-Poster | Vier Vorderseiten geprüft. | Papieroption, Bildformat, Rand und DPI |
| B&C King Hoodie | 26 in Printify gelistete Varianten. Die Referenzbilder haben sich geändert. | Bildregistrierung und Abnahme zuerst |
| Gildan 18000 Sweatshirt | Zehn Varianten im Printify-Bestand. Die bisherige Frontaufnahme passt nicht zum flachen Druckrechteck. | Alternative kalibrierbare Ansicht für den [Gildan 18000](https://printify.com/app/products/49/gildan/0054) prüfen |
| B&C WUI23 Pullover | Keine nutzbaren Varianten in der letzten Printify-Liste, Anbieter-Endpunkt HTTP 404. | Betreiberentscheid für eine belegte Alternative vorbereiten |
| Tassen und Handyhüllen | [EU-Keramiktasse](https://printify.com/app/products/441/generic-brand/ceramic-mug-eu/) und [Tough Cases](https://printify.com/app/products/421/generic-brand/tough-cases) stehen als Kandidaten im Printify-Katalog. | Erst Rundumdruck bzw. Ausschnitte und sicheren Beschnitt belegen |

Vervollständige die neue Produktseite und die Auswahl: echte vorhandene
Produktbilder, sinnvolle Farben, Grössen oder Materialoptionen,
Variantenverfügbarkeit, klarer Weg zur Gestaltung und verständlicher
Status bei fehlendem Beleg. Halte fertige Motive im normalen Katalog
und Blankos im Studio. Nutze bei Produktwechseln die echte Produkt- und
Varianten-ID. Die gemeinsame Erstellung eines neuen Printify-Produkts
braucht eine eigene Freigabe und einen datierten Prüfbeleg. Bereite pro
Kandidat eine kleine Liste mit Produkt, Anbieter, Druckverfahren,
Druckflächen, Mockup- und Maskenbedarf und CH-/LI-Versand vor. Verlinke
die bestätigte Quelle. Codex ergänzt die SKU-/ID-Matrix und die
aktuelle Anbieter- und Shopify-Abnahme.

Ziehe zunächst die vier belegten Produktprofile in der Vorschau sauber
durch. Der erste bestehende Nachweis läuft am **21.12.2026 um 23:26 UTC** ab.
Die erneute Teilprüfung allein verlängert keinen Nachweis. Zeige nur
Kategorien und Varianten, die der Server wirklich liefert, und unterscheide
«ansehbar», «gestaltbar» und «bestellbar».

Für Druckformat, Beschnitt und Grössenskalierung siehe
[Printify Druckvorlagen](https://help.printify.com/hc/en-us/articles/11240165642641-How-do-I-use-the-design-templates),
[Sicherheitsbereich und Anschnitt](https://help.printify.com/hc/en-us/articles/4483626015889-What-are-safe-areas-and-bleeds)
und [Skalierung nach Kleidungsgrösse](https://help.printify.com/hc/en-us/articles/4483635618961-Will-my-design-be-scaled-up-or-down-based-on-the-garment-size).
Für ein konkretes Produkt gelten seine nachgewiesenen Anbieterwerte.

### 4. AB3D · Vom Objekt oder Entwurf zum richtigen nächsten Schritt

- Prüfe Startseite, Produkt-Direktlink, Kollektion, 3D-Studio, eigene Modelle,
  Galerie und Kontakt. Erhalte die neue AB3D-Farbwelt und die getrennten
  Einstiege von Shop und Studio. Prüfe leeren und nicht verfügbaren Katalog
  sowie Fehler auf schmalen Ansichten.
- Mache den Unterschied zwischen einem regulären Shopartikel
  und einer individuellen Fertigungsanfrage verständlich. Teste Material,
  Masse, Menge, Dateivorschau, Wiederaufnahme und die Übergabe aus der
  bereits vorhandenen Betreiberübersicht mit synthetischen Daten.
  Angebot, Zahlung, Fertigungsfreigabe und Status dürfen in der Oberfläche
  nicht zusammenfallen. Keine neuen geschäftlichen Zusagen erfinden.
- Die Marken bleiben auf den eigenen Oberflächen und verwenden einen
  Shopify-Shop. Prüfe Markenrücksprünge, eigene Rechtsseiten und die
  korrekte Navigation zu Produkten. Der Checkout ist der Übergang zu
  Shopify. Der direkte E-Mail-Code-Login bleibt bis zur Abnahme aus.
  Eine Kontositzung und ein aktiver Checkout sind getrennte Zustände.

### 5. Abnahme, Gegenkontrolle und nächste Übergabe

- Führe `pnpm check` mit Node 24 und pnpm 11.9.0 aus. Prüfe die GitHub-CI
  für deinen exakten PR-Kopf. Notiere lokal, Browser, Anbieter, DB und live
  getrennt und nenne für jeden offenen Punkt Datei:Zeile und Reproduktion
  mit synthetischen Daten, soweit möglich.
- **Claude prüft Codex:** Schau in PR #13 im Diff nach, ob Seiten, Varianten,
  Positionen und API-Verträge aus der UI zur serverseitigen Prüfung passen.
  Melde Befunde in deinem PR und verlinke konkrete Zeilen in PR #13.
  Falls der Konflikt eine Anbieteränderung braucht, gib ihn an Codex
  weiter und arbeite unabhängig weiter.
- **Codex prüft Claude:** Verlinke deinen Frontend-PR und seinen exakten
  Kopf im Übergabedokument. Codex prüft die UI-Server-Verträge, die
  Datei- und Fotogeometrie, den Diff und die kombinierte CI. Kritische
  Befunde werden auf dem jeweiligen eigenen Branch behoben und auf dem
  neuen Kopf erneut geprüft. Keine stillen parallelen Edits.
- Schreibe zum Abschluss in GitHub und an Berk einen direkt kopierbaren
  **«Nächster Auftrag an Codex»**. Nutze diesen Aufbau:

  ```text
  Repository ermisalper/ab3d. Mein Frontend-PR <Link>, exakter Kopf <SHA>.
  Ausgangs-main <SHA>, geprüfter Codex-PR <Link und SHA>.
  Lies zuerst <Statusdatei und Abschnitt>. Meine erledigten Änderungen <Datei:Zeile>.
  Verifiziert <Offline, Browser, Anbieter, DB und Live getrennt mit Datum>.
  Gegenprüfung von Codex <Befunde oder Freigabe mit Links>.
  Codex soll als Nächstes <nummerierte Backend-Aufgaben mit Priorität,
  erwartetem Ergebnis, Reproduktion und Abnahmekriterium> tatsächlich ausführen.
  Diese Frontend-Dateien bearbeite ich noch <Liste oder keine>.
  Offene Produktaudit-, Druckflächen-, Versand- und Checkout-Belege <Liste>.
  Diese Entscheidungen/Freigaben benötigt Berk <nur konkrete Blocker>.
  Berichte im Übergabedokument und in den beiden PRs. Starte die gemeinsame
  Prüfung auf exakten Köpfen und bereite die Veröffentlichung erst nach B-01 vor.
  ```

### Verbindliche Grenzen

Shopify und Printify dürfen lesend geprüft werden, soweit der vorhandene
Zugriff reicht. Ein vorhandener Login ist keine Freigabe zum Schreiben.
Keine Secrets, Kundendaten oder rohen Sitzungsparameter in Diffs,
Screenshots oder Berichten. Keine echten Bestellungen, Zahlungen,
Druckfreigaben, KI-Aufrufe mit Kosten oder Änderungen an Tarif, Zahlungsarten,
Schlüsseln, Domain, Theme oder Vertriebskanälen ohne gesonderte Freigabe.
Keine produktiven Migrationen, Bereitstellung oder Verkaufsaktivierung
vor vollständiger D1-/R2-Sicherung und getesteter Wiederherstellung in
getrennter Umgebung. Nach gemeinsamer Abnahme und ausdrücklicher
Freigabe des Betreibers wird der geprüfte Stand zusammengeführt und
danach auf Sites veröffentlicht. Kein Force-Push und kein Auto-Merge.

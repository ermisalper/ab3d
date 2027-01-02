# CAPPATEX: Architektur bis zum Start

Stand 27.12.2026. Entscheid von Berk: CAPPATEX kommt zuerst. AB3D wird nicht gelöscht,
sondern pausiert. Dieser Plan ersetzt keine Freigabe. Verkauf, Tokenkauf und Produktion
bleiben gesperrt, bis der jeweilige Schritt einzeln freigegeben ist.

## 1. Was zum Start gehört

| Teil | Startumfang | Stand |
| --- | --- | --- |
| Produkt | T-Shirt Gildan 64000, nur Vorderseite, zehn Varianten | entschieden |
| Preis | CHF 29.99, Versand CHF 9.00, gratis ab CHF 80.00 | entschieden, in Shopify noch nicht eingetragen |
| Lieferland | nur Schweiz | entschieden |
| Motive | eigenes Bild oder KI-Motiv | entschieden |
| Tokens | einmalige Pakete: 5 = CHF 5.00, 15 = CHF 12.00, 40 = CHF 28.00, nur für KI-Motive | entschieden, Kauf gesperrt |
| Abos | keine. Auf CAPPATEX-Seiten werden sie nicht angeboten | umgesetzt |
| AB3D | pausiert, Code und Daten bleiben erhalten | umgesetzt, umkehrbar |

## 2. Wie alles zusammenspielt

```mermaid
flowchart LR
  subgraph Werbung
    H[Higgsfield: Videos] --> P[Berk prüft und gibt frei] --> S[Instagram, TikTok, Webseite]
  end
  S --> W[CAPPATEX Webseite]
  W --> G[Studio: eigenes Bild oder KI-Motiv]
  G --> V[Druckvorschau und Bestätigung]
  V --> C[Shopify: Zahlung]
  C --> B[Bestätigte Bestellung]
  B --> R[Printify: Entwurf]
  R --> F[Berk gibt den Druck frei]
  F --> L[Druck und Versand]
  T[Tokenpaket] --> C
  C --> K[Guthaben im CAPPATEX-Konto] --> G
```

Zwei Stellen bleiben bewusst von Hand: die Freigabe jedes Videos und die Freigabe jedes Drucks.

## 3. AB3D pausiert, nicht gelöscht

- Die gemeinsame Startadresse `/` führt zu CAPPATEX. Suchmaschinen erhalten nur CAPPATEX-Seiten.
- Alle AB3D-Seiten bleiben unter ihren direkten Adressen erreichbar, zum Beispiel `/studio`, `/konto` und `/betrieb`.
- `AB3D_PUBLIC_ENABLED=true` holt die AB3D-Startseite zurück. Dafür ist keine Codeänderung nötig.
- CAPPATEX hat ein eigenes Konto unter `/cappatex/konto`. Anmeldung, Guthaben und Daten sind dieselben wie bisher.

## 4. Etappen bis zum Ende

| Nr. | Etappe | Wer | Fertig, wenn | Freigabe von Berk |
| --- | --- | --- | --- | --- |
| 1 | CAPPATEX-Oberfläche ohne AB3D | Claude | Tests und Browserprüfung grün | erledigt, lokal |
| 2 | Stände zusammenführen | Codex | ein gemeinsamer geprüfter Commit | Push, danach Merge |
| 3 | Technischer Startort | Codex, Berk | getrennte Umgebung läuft, siehe Abschnitt 5 | Weg C gewählt; Domain, Konto, Kosten und Bereitstellung einzeln |
| 4 | Druck und Kosten | Codex | Printify-Nachweise neu, Kosten samt Druck belegt | Lesezugang zu Printify |
| 5 | Betreiber und Recht | Berk | Name, Adresse, Steuern, Rückgabe und Tokenregeln stehen fest | Angaben und Texte |
| 6 | Shopify und Zahlung | Codex, Berk | Preis, Versand, Zahlungsart, Bestellmeldung geprüft | Tarif und Zahlungsart |
| 7 | Tokenkauf | Codex | Testkauf schreibt genau einmal gut, Server sperrt 3D mit Tokens | Verkauf der Pakete |
| 8 | Probebestellung | alle | ein echtes Shirt bestellt, gedruckt, geprüft | echte Bestellung und Kosten |
| 9 | Start | Berk | Seite öffentlich, erste Videos veröffentlicht | Veröffentlichung |

Die Werbevideos laufen neben den Etappen 2 bis 8. Veröffentlicht werden sie erst mit Etappe 9,
damit niemand auf eine Seite kommt, auf der noch nichts bestellbar ist.

## 5. Technischer Startort: der schnellste sichere Weg

Die bestehende Site lässt sich zurzeit nicht vollständig sichern. Deshalb bleibt sie unangetastet.

**Ursprünglicher Vorschlag (Weg B):** CAPPATEX startet auf einer neuen, getrennten Site mit leerer Datenbank. Dort gibt
es keine alten Daten, die eine Umstellung beschädigen könnte. Die Sicherungsregel gilt für die
bestehende Site unverändert weiter.

| | A: bestehende Site aktualisieren | B: neue Site nur für CAPPATEX |
| --- | --- | --- |
| Alte Daten | müssen vorher gesichert sein | sind nicht betroffen |
| Hindernis | kein bestätigter Exportweg | Konten und Tokens beginnen bei null |
| AB3D | wäre mit betroffen | bleibt, wie es ist |
| Empfehlung | nein | ja |

Vor dem Entscheid prüft Codex für Weg B ohne etwas anzulegen:

1. Darf das bestehende Konto eine zweite Site mit eigener Datenbank und Dateiablage führen, und kostet das etwas?
2. Können Personen in der Schweiz die Site ohne ChatGPT-Konto öffnen?
3. Funktioniert dort eine eigene Domain?
4. Wie wird die neue Datenbank ab dem ersten Tag gesichert und zurückgespielt?

**Antworten von Codex, 29.12.2026 (nur gelesen, nichts angelegt):**

| Frage | Antwort |
| --- | --- |
| 1. Zweite Site | Ja. Offen ist das Wochenlimit für neue Sites. Hosting ist bis 31.01.2027 kostenlos, danach rund 25 Credits pro Monat mit leerer Datenbank, mit eigener Domain rund 50, vor Traffic und gespeicherten Daten. |
| 2. Ohne ChatGPT-Konto öffnen | Ja, bei öffentlicher Freigabe. Gestaltung und Kauf brauchen ein eigenes Kundenlogin. |
| 3. Eigene Domain | Grundsätzlich ja, für die neue Site ungeprüft. |
| 4. Sicherung | Nein, keine eingebaute Gesamtsicherung. Export und Rückspielung müssten selbst gebaut und getestet werden. |

Damit ist Antwort 4 negativ und eigenes Hosting bei Cloudflare rückt als Weg C in die Auswahl:

| | B: neue Site bei ChatGPT Sites | C: eigenes Cloudflare-Konto |
| --- | --- | --- |
| Datenbank sichern | selbst bauen | eingebaut, 30 Tage zurück (Workers Paid) |
| Dateien sichern | selbst bauen | eigene Kopie einrichten, direkter Zugriff vorhanden |
| Kosten | Monatsguthaben des ChatGPT-Tarifs, Mehrverbrauch ab 01.02.2027 | ab 5 US-Dollar pro Monat, neues Konto |
| Login per E-Mail-Code | nötig für Kunden ohne ChatGPT-Konto | nötig, auch für den ersten Test |
| Erster privater Test | schneller, ChatGPT-Login vorhanden | erst nach Kontoeröffnung und E-Mail-Dienst |

Empfehlung von Claude: C, weil Kundendaten und Guthaben von Anfang an wiederherstellbar sein müssen. Berk hat am 29.12.2026
entschieden, Weg C zu planen. Konto, Kosten und Bereitstellung sind nicht freigegeben. Einzelheiten: [CLOUDFLARE-PLAN.md](CLOUDFLARE-PLAN.md).
Die Angaben zu Cloudflare und zum Monatsguthaben stammen aus Suchergebnissen vom 29.12.2026 und sind vor einem Kauf auf den Anbieterseiten zu prüfen.

## 6. Werbevideos mit Higgsfield

### Ablauf

1. **Idee:** ein Satz pro Video, eine einzige Aussage.
2. **Standbild:** zuerst ein günstiges Bild. Passt es nicht, wird kein Video erzeugt.
3. **Entwurf:** kurzer Clip in 720p.
4. **Fertigstellen:** Logo, Text und Adresse kommen im Schnitt dazu, nicht aus der KI. So bleiben sie lesbar und richtig geschrieben.
5. **Prüfen:** Shirt, Druckposition, Hände und Text ansehen, dann gibt Berk frei.
6. **Ablegen:** freigegebene Fassung mit Datum, Aussage und Kosten festhalten.
7. **Veröffentlichen:** erst mit Etappe 9, jeder Kanal einzeln.

### Erste Serie

Preise sind Abfragen vom 27.12.2026 mit dem Standardmodell. Vor jedem Auftrag wird neu gefragt.

| Nr. | Video | Format | Credits |
| --- | --- | --- | --- |
| 0 | Probeclip: leeres Shirt, das Motiv erscheint | hoch, 5 Sekunden, 720p, dazu zwei Standbilder | 36.75, erstellt am 28.12.2026 |
| 1 | «Von der Idee zum Shirt», [Fassung 1](marketing/video-1/README.md) | hoch, 10 Sekunden, aus dem Probeclip geschnitten | 0 |
| 2 | «Raclette-Vulkan?» für Meta, [Konzept](marketing/video-2/KONZEPT.md) | hoch, 9 Sekunden, 720p | 62, Entwurf freigegeben |
| 3 | «Ein Einzelstück, nur für dich gedruckt» | hoch, 10 Sekunden, 720p | 70 |
| 4 | Film für die Startseite, ohne Ton | quer, 8 Sekunden, 1080p | 128 |
| | **Summe ohne Wiederholungen** | | **304.75** |

**Probeclip vom 28.12.2026:** 720 × 1280, 5 Sekunden, 24 Bilder pro Sekunde, ohne Ton. Leeres weisses Shirt,
das eigene abstrakte Motiv (blaue Sonne, drei Hügel) fliesst wie Tinte in den Stoff. Einzelbilder geprüft:
Shirt, Bügel und Hintergrund bleiben stabil, keine Schrift, keine Marke. Auftrag `b504d8fa` im Higgsfield-Konto,
Standbilder `e5726957` und `e05afd0b`. Berk hat den Stil am 28.12.2026 bestätigt, nichts ist veröffentlicht. Das Shirt
ist ein KI-Bild und kein Foto des Gildan 64000, die Druckgrösse ist nicht gegen die Druckfläche geprüft.

Ein Clip von 10 Sekunden in 1080p kostet 160 statt 70 Credits. Darum erst nach der Freigabe des Entwurfs in hoher Auflösung.

### Regeln

- Gezeigt wird nur, was es zum Start gibt: ein Shirt, Druck auf der Vorderseite.
- Keine erfundenen Kunden, Bewertungen, Lieferzeiten, Rabatte oder Verkaufszahlen.
- Keine bekannten Personen, Marken, Figuren oder fremden Motive.
- Keine Bilder, Motive oder Daten von Kunden zu Higgsfield hochladen.
- Als KI-Inhalt kennzeichnen, wo der Kanal oder das Recht es verlangt. Herkunftsangaben in der Datei nicht entfernen.
- Printify-Produktbilder erst verwenden, wenn ihre Nutzung für Werbung geklärt ist.
- Nach der Probebestellung ersetzen echte Aufnahmen des gedruckten Shirts die KI-Produktbilder, soweit möglich.

### Einbau auf der Webseite

Der Startseitenfilm wird als eigene Datei ausgeliefert, ohne Ton, mit Standbild und Pausenknopf.
Bei reduzierter Bewegung startet er nicht von selbst. Der Einbau folgt, sobald ein Film freigegeben ist.

## 7. Offene Entscheide von Berk, in dieser Reihenfolge

1. Endfassung von Video 2 in 1080p (rund 128 Credits), erst kurz vor dem Schalten der Anzeige. Erledigt: Video 1 und Entwurf von Video 2 freigegeben, Marketing-Skills am 29.12.2026 mit Berks Freigabe im Branch `claude/marketing-skills` (`704c834`) hochgeladen, ohne Merge.
2. Startort entschieden: eigenes Cloudflare-Konto planen. Offen sind Konto und Kosten.
3. Lesezugang zu Printify für die neue Prüfung.
4. Name und Adresse für das Impressum, Steuern, Rückgabe.
5. Erledigt am 29.12.2026: Tokenregel entschieden. Tokens verfallen nicht. Kein Motiv entstanden: Token automatisch zurück. Motiv gefällt nicht: Token verbraucht. Ganzes Paket ungebraucht: Geld zurück auf Anfrage innert 14 Tagen nach dem Kauf, Tokens werden abgezogen. Teilweise gebraucht: kein Geld zurück, Rest bleibt gültig. Fehler von uns werden immer korrigiert. Der Kauf bleibt gesperrt.
6. Wunschdomain entschieden am 29.12.2026: `cappatex.ch`. Laut nic.ch war sie am 30.12.2026 nicht registriert. Der Registrar ist nicht gewählt, der Kauf ist nicht freigegeben. Noch nicht in Code oder Hostliste eintragen.
7. Shopify-Tarif und Zahlungsarten.
8. Probebestellung.

## 8. Auftrag an Codex aus diesem Schritt

- `/cappatex/konto` in `CUSTOMER_PAGES` (`app/chatgpt-auth.ts`) aufnehmen, damit der spätere E-Mail-Login diese Seite kennt.
- `ACCOUNT_LEGAL_BRAND` für den Start auf CAPPATEX prüfen. AGB, Datenschutz und Tokenregeln vor dem Tokenkauf führen heute noch in den AB3D-Rahmen. Anzeige, Warenkorbangaben und Textversion müssen zusammenpassen.
- 3D-Erstellung mit Tokens auf dem Server sperren (`app/api/meshy/route.ts`). Die Oberfläche sperrt bereits.
- Tokenregel vom 29.12.2026 (Abschnitt 7, Nr. 5, Text in `app/recht/tokenpakete/page.tsx`): `TOKEN_TERMS_VERSION` vor der Kauffreigabe erhöhen. Betreiberfunktion für den einmaligen, protokollierten Abzug eines zurückgezahlten Pakets bauen; die Rückzahlung selbst macht Berk von Hand in Shopify. Dafür festlegen, wie «ganz ungebraucht» geprüft wird, wenn ein Konto noch andere Tokens hat oder mehrere Pakete kaufte.
- `AB3D_PUBLIC_ENABLED` in die Hostingkonfiguration aufnehmen, Standard `false`.
- Erledigt am 29.12.2026: Die vier Fragen aus Abschnitt 5 sind beantwortet.
- Cloudflare lokal vorbereiten: Nr. 1 bis 5 in [CLOUDFLARE-PLAN.md](CLOUDFLARE-PLAN.md).
- Printify-Nachweise für Gildan 64000 erneuern, sobald der Lesezugang freigegeben ist.

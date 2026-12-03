# Kundenlogin ohne ChatGPT-Konto – Empfehlung

Stand: 02.12.2026 · **Entscheidung des Betreibers (02.12.2026): eigenes Kundenlogin, passwortlos per
E-Mail-Code; Google und Apple später.** Die Shopify-Empfehlung unten ist damit überholt und bleibt nur als
Vergleich stehen. Umsetzung Backend: ChatGPT/Codex (X-07, `docs/CODEX-BACKEND-LAUNCH-2026-12.md`).
Oberfläche: Claude (C-07, Vertrag D.4 im Handoff). Das bestehende Login bleibt aktiv, bis X-07 abgenommen ist.

## Heutiger Stand (im Code geprüft)

- Anmeldung ausschliesslich über ChatGPT. Die Hosting-Plattform liefert die Kopfzeile
  `oai-authenticated-user-email`, ausgewertet in `app/chatgpt-auth.ts` (`getChatGPTUser`).
- Konto = E-Mail-Adresse. Die Tabelle `accounts` (Guthaben, Abo) und alle abhängigen Daten
  (Ledger, Designs, Aufträge, Tokenkäufe) hängen an `email`.
- **AB3D-Kollektion:** Der Shopify-Checkout funktioniert schon heute **ohne Anmeldung**
  (`/api/shopify/checkout` legt ein Konto nur an, wenn jemand angemeldet ist).
- **CAPPATEX-Bestellung, KI-Studios, Tokens, Abos, gespeicherte Designs:** Anmeldung nötig
  (z. B. Fehlercode `sign_in_required` in `/api/cappatex/checkout` und `/api/cappatex/upload`).

## Optionen im Vergleich

| Option | Kosten | Aufwand (grob) | Sicherheit | Passt zur Architektur |
| --- | --- | --- | --- | --- |
| **Shopify-Kundenkonten** (neue Kundenkonten, Anmeldung per E-Mail-Code, Customer Account API mit OAuth 2.0 + PKCE) | keine Zusatzkosten bekannt; braucht den kostenlosen Headless-Kanal in Shopify | Backend 3–5 Tage, Frontend 1–2 Tage | passwortlos, Shopify verifiziert die E-Mail; Tokens serverseitig speichern | **sehr gut:** Shopify ist bereits Kasse; Bestellungen und Kunde liegen am selben Ort |
| Eigene passwortlose E-Mail-Anmeldung (Magic Link/Code) | E-Mail-Versanddienst nötig (**neuer Dienst, Freigabe nötig**) | Backend 3–4 Tage | eigene Verantwortung für Zustellung, Missbrauch, Rate-Limits | gut, aber zusätzlicher Dienst |
| Google-Login | kostenlos (Google-Cloud-Projekt) | 1–2 Tage zusätzlich | etabliert; E-Mail-Verifizierung prüfen | gut als Zusatz |
| Apple-Login | Apple Developer Program **99 USD/Jahr**; laut Apple-Forum ist zusätzlich unklar, ob eine App nötig ist | 2–3 Tage | Apple verbirgt ggf. die echte E-Mail (Relay-Adresse) | aufwendiger Kontoabgleich |
| E-Mail + Passwort | – | 4–6 Tage | Passwortverwaltung, Zurücksetzen, Leaks: höchstes Risiko | nicht empfohlen |
| **Gastbestellung** | – | AB3D: vorhanden; CAPPATEX: 2–4 Tage | Designs an eine anonyme, signierte Sitzung binden | sinnvoll für Erstkauf |

## Empfehlung

1. **Primär: Shopify-Kundenkonten** als Login ohne ChatGPT. Die E-Mail-Adresse kommt von Shopify
   verifiziert und wird auf dieselbe Zeile in `accounts` abgebildet. Bestehende Kundinnen und Kunden
   behalten Tokens, Abo und Designs automatisch, **wenn sie dieselbe E-Mail verwenden**.
2. **ChatGPT-Login bleibt** als zweite Möglichkeit bestehen (keine Migration nötig).
3. **Gastbestellung:** Für die AB3D-Kollektion bleibt sie wie heute. Für CAPPATEX folgt sie nach dem
   Verkaufsstart: ein Design an eine signierte Sitzung binden und nach dem Kauf übernehmen.
4. **Google** optional nach dem Start; **Apple** nur nach separater Kostenfreigabe.

## Architekturfolgen (für ChatGPT/Codex)

- Eine zentrale Funktion `getCurrentUser()` statt direkter Aufrufe von `getChatGPTUser()` in allen
  Routen: liefert `{ email, displayName, provider: "chatgpt" | "shopify" }`.
- Sitzung: eigenes HttpOnly-, Secure-, SameSite=Lax-Cookie mit kurzer Laufzeit; Shopify-Tokens nur
  serverseitig (verschlüsselt in D1); PKCE-Werte und `state` serverseitig mit Ablaufzeit.
- Callback-Adressen müssen bei Shopify registriert sein; **pro späterer Domain** einzutragen.
- Kontozusammenführung nur über **verifizierte** E-Mail; keine automatische Zusammenführung bei
  nicht verifizierten Adressen. Betreiberrechte (`isOwnerEmail`) dürfen nur für verifizierte
  Adressen gelten.
- Bestehende Schutzmechanismen (`sameOrigin`, KI-Limits, Verkaufs- und Tokensperren) gelten für
  jeden Login-Anbieter gleich.
- Vor der Umsetzung mit der aktuellen Shopify-Dokumentation bestätigen: benötigter Shopify-Tarif,
  Headless-Kanal, Verhalten bei passwortgeschütztem Shop und Domain-Anforderungen.

## Frontend-Anteil (Claude)

Eine Login-Seite und ein Login-Dialog je Marke: „Mit E-Mail-Code anmelden“ (Shopify) als
Hauptknopf, „Mit ChatGPT anmelden“ als zweite Option. Dazu klare Hinweise, dass Tokens, Abos und
Designs an die E-Mail gebunden sind, sowie Zustände für Fehler, Ablauf und Abmeldung.
Umsetzung erst, wenn der API-Vertrag (Abschnitt D im Handoff) bestätigt ist.

## Grobe Termin-Einschätzung

Bis 23.12. ist der Shopify-Login knapp machbar, wenn die Entscheidung bis etwa 05.12. fällt und
der Shopify-Zugang für ChatGPT/Codex vorhanden ist. Andernfalls: Start mit Gastbestellung (AB3D)
und ChatGPT-Login für Studio-Funktionen, Shopify-Login direkt danach.

Quellen (abgerufen 02.12.2026): Shopify-Doku „Authenticate customers with the Customer Account API“
(shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/authenticate-customers),
Apple Developer Forum zu Sign in with Apple (developer.apple.com/forums/thread/804251),
Apple Developer Program (developer.apple.com/programs/enroll).

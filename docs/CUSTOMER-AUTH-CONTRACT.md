# Shopify-Kundenlogin – Backendvertrag für PR9/PR10

**Inaktive Alternative:** Die neue direkte Login-Oberfläche aus PR9/a01d2d9 wird
durch [EMAIL-CODE-LOGIN-CONTRACT.md](EMAIL-CODE-LOGIN-CONTRACT.md) bedient.
Der nachstehende Shopify-OAuth-Vertrag bleibt zusätzlich vorbereitet, erfordert
aber eine Navigation zur Shopify-Anmeldeseite. Beide Wege sind standardmässig aus.

Stand02.12.2026. Umsetzung in `codex/backend-launch-2026-12` (PR10),
Ausgangspunkt `a1df902`. Betreiberentscheidung: Shopify-Kundenkonten zusätzlich
zu ChatGPT vorbereiten. Kein Tarifwechsel, kein neuer Dienst, keine echte
Kundenanmeldung, keine Produktivmigration oder Aktivierung durch diese Arbeit.

## Oberfläche: Claude, Server: Codex

Die vorhandenen UI-Dateien aus PR9 wurden nicht verändert. Folgende neuen APIs
sind für den UI-Anschluss vorbereitet; vor Integration beide Branches prüfen.
Ein HTTP202 oder unbestätigter Status ist keine erfolgreiche Anmeldung.

### POST /api/auth/start

Gleiche Herkunft, JSON maximal2000Bytes, genau bekannte Felder:

```json
{ "provider": "shopify", "returnTo": "/cappatex/gestaltungen" }
```

HTTP200: `{ "redirectUrl": "https://shopify.com/..." }` mit kurzlebigem
State/Nonce/S256-Challenge. Anschliessend normale Navigation im obersten Fenster.
Der E-Mail-Code wird ausschliesslich auf Shopifys Anmeldeseite eingegeben;
kein AB3D-Endpunkt nimmt eine angeblich verifizierte E-Mail oder einen Code an.
PKCE-Verifier bleibt verschlüsselt auf dem Server und wird nicht zurückgegeben.

`provider: "chatgpt"` liefert stattdessen den vorhandenen relativen
`/signin-with-chatgpt?return_to=...`-Link. Diese Sites-Route nicht selbst bauen
oder per fetch als Login ausführen. Unsichere/externe/Auth-Rückkehradressen
werden durch `/` ersetzt. Shopify-/ChatGPT-Code nicht in einem iframe anmelden.

### GET /api/auth/callback/shopify

Registrierte Callback-URL je tatsächlicher Domain:
`https://<bestätigter-host>/api/auth/callback/shopify`.
Nur State und Code des begonnenen, browser- und hostgebundenen Versuchs.
Nach erfolgreicher Verifikation HTTP303 zur gespeicherten relativen Rückkehradresse.
State wird vor Tokenaustausch genau einmal verbraucht, auch bei Providerfehlern.
Nach einem unklaren Ausgang keine automatische Wiederholung des Codeaustauschs;
eine neue Anmeldung ausdrücklich starten. Fehler sind derzeit begrenztes JSON
mit verständlichem Text; eine passende Fehleransicht gehört zu Claudes UI-Arbeit.

### GET /api/auth/session

HTTP200, `private, no-store`:

```json
{ "signedIn": true, "email": "<bestätigte Konto-E-Mail>", "displayName": "...", "provider": "shopify" }
```

Ohne bestätigte Sitzung: `{ "signedIn": false }`.
Bestehende `/api/account`-Antwort unverändert; zentrale zusätzliche Funktion
`getCurrentUser()`. Der alte Export `getChatGPTUser()` bleibt für vorhandene
Routen kompatibel und kann bei ausdrücklich aktiviertem Schalter eine geprüfte
Shopify-Sitzung lesen. Eine widersprüchliche gleichzeitige Plattformidentität
bestätigt kein anderes Konto.

### POST /api/auth/logout

Gleiche Herkunft; HTTP204 erst nach bestätigter lokaler Sitzungswiderrufung,
beide lokalen Auth-Cookies werden entfernt. Bei Fehler503 kein falscher Erfolg.
Dies meldet die AB3D-Shopify-Sitzung ab, nicht Shopifys zentrale SSO-Sitzung.
Eine daneben vorhandene ChatGPT-Sitzung benötigt zusätzlich den bisherigen
normalen `/signout-with-chatgpt`-Navigationsweg. Keine automatische Provider-
Tokenauffrischung oder versteckten Anmeldeversuche.

### Fehlercodes

`invalid_origin`403, `invalid_request`400, `provider_unavailable`503,
`auth_state_invalid`400 (auch Ablauf/Wiederverwendung), `auth_rate_limited`429,
`email_unverified`400, `account_link_required`400. Technische Rohfehler,
Tokens, PKCE-Werte und Anbieterantworten werden nicht ausgegeben.

## Sicherheits- und Kontovertrag

- CSPRNG-State, Nonce, Browserbindung und Session-ID; PKCE-S256. Anfangsfenster
  zehn Minuten. Beginn höchstens5Versuche je Browser und200gesamt in zehn Minuten,
  atomar in D1 reserviert. Browserwechsel umgeht nicht die gemeinsame Grenze.
- Signierte RS256-ID-Tokens mit eindeutigem Schlüssel, festem Issuer, Client-ID,
  Nonce, plausibler Ausstellung, Ablauf und ausdrücklich `email_verified=true`.
  Eine decodierte JWT-Payload, ein Browserfeld oder ein blosses Profil-E-Mail-Feld
  reicht nicht. Live-Claims noch nicht abgenommen; falls dieser Nachweis fehlt,
  bleibt Login gesperrt. Keine automatische Abschwächung als „Fix“.
- Discovery nur vom konfigurierten myshopify-Store; Endpunkte nur von ausdrücklich
  bestätigten HTTPS-Ursprüngen, keine Weiterleitungen. Transaktion bindet auch
  Issuer, Client und Shop; Konfigurationswechsel macht alte Anmeldungen ungültig.
- Transiente Verifier/Nonce-Daten AES-GCM-verschlüsselt und an Host/State gebunden.
  Hostgebundene `__Host-`-Cookies: Secure, HttpOnly, SameSite=Lax, Path=/, kein Domain.
  D1 speichert Sitzungs- und Browserkennungen nur gehasht. Keine Bearer-/Refresh-
  oder ID-Tokens dauerhaft speichern oder an die Oberfläche zurückgeben.
- Sitzung höchstens30Minuten und nie länger als Provider-/ID-Token. Neuer
  bestätigter Login rotiert die alte lokale Sitzung. Host, aktueller Issuer,
  Ablauf und Widerruf werden bei jedem Zugriff geprüft. Kein Cross-Domain-Cookie;
  beide Marken können dasselbe Konto mit getrennten Sitzungen nutzen.
- Bestehende exakte Konto-E-Mail bleibt unverändert, ebenso Tokens, Ledger, Plan,
  Abo und Designs. Gross-/Kleinschreibungs-/Normalisierungskollisionen sowie
  geänderte E-Mail einer bereits gebundenen Shopify-Identität benötigen manuelle
  sichere Verknüpfung. Kein stilles Zusammenführen oder Guthabenübertragen.
- Neue Konten explizit0Tokens. Betreiber-, Unlimited- und Pilot-Adressen dürfen
  über diesen Kundenweg nicht automatisch verknüpft werden. Dafür bisherigen
  Betreiberlogin und separate sichere/MFA-Abnahme beibehalten.
- Vor öffentlichem Betrieb prüfen, dass Host und Plattformidentitätsheader
  ausschliesslich vom vertrauenswürdigen Hosting stammen. Auf anderem Hosting
  dürfen frei gesetzte `oai-authenticated-*`-Header niemals als Login gelten.

## Noch erforderliche Konfiguration / Live-Abnahme

Standard bleibt `CUSTOMER_AUTH_ENABLED=false`. `.env.local`, Hosting-Secrets
und Zugriffsregeln wurden nicht geändert. In `.env.example` stehen nur Namen:

- `CUSTOMER_AUTH_ALLOWED_ORIGINS`: exakte tatsächlich bestätigte HTTPS-Origins,
  keine erfundenen Domains, keine beliebigen Forwarded-Header.
- `SHOPIFY_CUSTOMER_CLIENT_ID`: registrierter **Public Client** für PKCE im
  richtigen Shopify-Shop; Callback-URLs dort separat registrieren.
- `SHOPIFY_CUSTOMER_ISSUER`, `SHOPIFY_CUSTOMER_ENDPOINT_ORIGINS`: gegen tatsächliche
  Discovery bestätigen. Am02.12. lieferte der bestehende Store per öffentlichem
  GET200 Issuer `https://shopify.com/authentication/92717482358`; die Auth-, Token-,
  JWKS- und Logout-Endpunkte lagen unter `https://shopify.com`. Das bestätigt
  weder einen registrierten Client noch einen vollständigen erfolgreichen Login.
- `CUSTOMER_AUTH_ENCRYPTION_KEY`: künftiger eigener32Byte-AES-Schlüssel als64Hex-
  Zeichen, nur sicherer Serverkanal. In dieser Arbeit keinen Schlüssel erstellt.
- Neue schema-only Migrationen0017–0018 nur lokal erzeugt/getestet. Zuerst vollständiges
  Backup/Restore, Historie0014–0016 und genehmigten Hosted-Migrationsweg klären.
- Site ist weiterhin privat. Erreichbarkeit von Start/Callback ohne vorgeschaltete
  ChatGPT-Anmeldung muss unterstützt und separat abgenommen sein. Keine private
  Zugriffssperre umgehen oder öffentlichen Zugriff zum Test öffnen.
- Wirkliche JWT-/E-Mail-Verifikation, Account-Isolation, beide Hosts, Cookie-
  Verhalten, Ablauf, Widerruf und sichere Betreiberverknüpfung im erlaubten
  Browser prüfen. Aufbewahrung/Löschung abgelaufener Auth-Datensätze festlegen;
  kryptographischer Ablauf ist keine automatisch ausgeführte Datenlöschung.

Primäre Grundlagen, am02.12. gelesen:
[Shopify Customer Account API](https://shopify.dev/docs/api/customer/2026-07),
[Authentifizierungsablauf](https://shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/authenticate-customers).
Die neue Implementierung ist offline vorbereitet, keine Live-Anmeldeabnahme.

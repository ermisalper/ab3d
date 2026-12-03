# X-07 / D.4 – direktes passwortloses Kundenlogin

Stand02.12.2026. Backend PR10, Frontend PR9/a01d2d9. Umsetzung vorbereitet,
alles inaktiv. **Keine echte E-Mail, Anbieterbuchung, Secretsanlage, Produktiv-
migration, Veröffentlichung oder Kundensitzung in dieser Arbeit.**

## Tatsächlicher API-Vertrag

Die Oberfläche in `app/login/**`, `app/sign-in-link.ts` und die Header wurden
nicht verändert. D.4 wird direkt unterstützt; kein Gegenvorschlag nötig:

| Endpunkt | Anfrage | Erfolg | Fehler |
| --- | --- | --- | --- |
| POST `/api/auth/start` | `{email, returnTo, brand:"ab3d"\|"cappatex"}` | HTTP202 `{ok:true,challengeId,expiresInSeconds,resendAfterSeconds}` | `invalid_email`400, `rate_limited`429 mit `retryAfterSeconds`, `login_unavailable`503 |
| POST `/api/auth/verify` | `{challengeId,code}`; genau6Ziffern | HTTP200 `{ok:true,returnTo}` und neues Sitzungscookie | `invalid_code`400, optional `attemptsRemaining`; `code_expired`410; `too_many_attempts`429 mit `retryAfterSeconds`; `login_unavailable`503 |
| POST `/api/auth/logout` | `{}` | HTTP204 nach bestätigtem Widerruf | `invalid_origin`403; bei unbestätigtem Widerruf503, kein falscher Erfolg |
| GET `/api/account` | unverändert | bisherige Antwortstruktur | unverändert |
| GET `/api/auth/session` | keine | `{signedIn,...,provider:"email-code"}` | keine privaten Daten ohne bestätigte Identität |

Alle POSTs verlangen gleiche Herkunft und begrenzte echte JSON-Bytes. Unbekannte
Identitäts-/Preis-/Guthabenfelder werden nicht übernommen. Keine Tokens im
Browserstorage, keine Codes in URLs. Start202 ist **keine Anmeldung**, sondern
bestätigte Übergabe an den Mailanbieter und bestätigte D1-Aktivierung des
Versuchs. Eine tatsächliche Zustellung im Postfach ist damit nicht bewiesen.
Die Antwort ist für neue und bestehende Konten gleich; vorher kein Kontolookup.

## Codes, Sitzung und Kontenschutz

- Unverzerrter kryptographischer Zufall für6Ziffern; Challenge-ID/Browserbindung
  mit256Bit. Code gilt höchstens zehn Minuten, maximal fünf Prüfungen, einmaliger
  atomarer Verbrauch. Korrekte gleichzeitige Prüfungen erzeugen nur eine Sitzung.
- Anforderung mindestens60Sekunden auseinander; höchstens fünf je E-Mail und
  Browser in zehn Minuten, maximal100Anforderungen insgesamt je UTC-Tag.
  Fehlgeschlagene/unklare Sendungen zählen mit. Das ist eine Sicherheitsgrenze,
  keine Garantie über CHF-Kosten oder Erkennung derselben Person mit neuen E-Mails.
- Code nur als serverseitiger HMAC, mit HKDF-getrenntem Schlüsselzweck und
  Challenge-/Originbindung. E-Mail/returnTo im Codeversuch AES-GCM-verschlüsselt;
  pseudonyme Rate-Identität ebenfalls HMAC. Keine Rohcodes in D1 oder App-Logs.
- Neues bestätigtes Senden ersetzt den vorherigen aktiven Code dieser E-Mail,
  Marke und Origin atomar. Ein gescheiterter Versand zerstört den gültigen
  vorherigen Code nicht. Kein automatischer Versand-/Prüf-Wiederholungsversuch.
- Serverseitige30Minuten-Sitzung: randomopaque, hostgebunden, HttpOnly/Secure/
  SameSite=Lax, nur Hash in D1; Rotation und Widerruf. Neuer Schlüssel, Provider,
  Code oder Browserwert ist kein Weg zur Übernahme einer fremden Sitzung.
- Konto wird erst nach korrektem, eigenem Code anhand der verifizierten E-Mail
  zugeordnet. Bestehende Guthaben, Abo, Ledger, Modelle und Designs werden nicht
  zusammengeführt oder überschrieben. Neue Konten0Tokens. Gross-/Kleinschreibungs-
  kollisionen und geänderte bereits gebundene Adressen bleiben manuell zu prüfen.
- Betreiber-/Unlimited-/Pilotadressen bleiben für dieses Kundenlogin gesperrt;
  bisheriger Betreiberlogin bleibt. MFA/sicheres Verknüpfen separat abnehmen.
- Beide Marken verwenden denselben Kontobestand, aber getrennte hostgebundene
  Sitzungen. Widersprüchliche parallele ChatGPT-/Kundensitzungen bestätigen kein
  anderes Konto. Das neue Logout widerruft die lokale Kundensitzung; eine daneben
  vorhandene ChatGPT-Sitzung muss zusätzlich normal über die Plattform abgemeldet werden.

Der bestehende Adapter ist zentral und rückwärtskompatibel: `getCurrentUser()`
ist neu; alle bisherigen `getChatGPTUser()`-Verwender erhalten bei Freigabe auch
eine verifizierte Kundensitzung. Keine massenhafte Änderung geschützter Routen.
Der [Shopify-PKCE-Vertrag](CUSTOMER-AUTH-CONTRACT.md) bleibt eine separat inaktive
Alternative mit explizitem `provider`-Feld. Claudes direkter D.4-Aufruf verwendet
diesen Zweig nicht und braucht keine Shopify-Kundenclient-ID.

## B-10a – Anbieterempfehlung, noch keine Buchung

**Empfehlung für den direkten Codeweg: Brevo, zunächst nur nach ausdrücklicher
Freigabe des Betreibers.** Ein schmaler HTTP-Adapter ist default-off vorbereitet.
Er verwendet einen festen Endpoint, genau einen Empfänger, feste serverseitige
Markenabsender und Klartext. Keine Kontaktliste, Marketingkampagne oder Anhänge.
Annahme nur bei201 mit passendem Beleg; Fehler, fehlende Belege oder unklare
Annahme werden nicht automatisch wiederholt. Er wurde nur simuliert getestet.

| Möglichkeit | Veröffentlichter Tarif beim Abruf02.12.2026 | Datenhaltung / Einschränkung |
| --- | --- | --- |
| Brevo | Free ab0USD/Monat,300E-Mails/Tag laut Anbieter | Datenbanken laut Anbieter in EU, OVH Frankreich/Deutschland und Google Cloud Belgien; Auftragsverarbeitung, Unterauftragnehmer und Aufbewahrung vor Freigabe prüfen |
| Resend | Free0USD/Monat,3000E-Mails/Monat,100/Tag; Pro20USD/Monat für50000 | Hauptverarbeitung laut Anbieter in USA; Versandregion allein beweist keine EU-Datenspeicherung |
| Vorbereiteter Shopify-Login | Bestehende Konto-/Tariffähigkeit gesondert prüfen | Code auf Shopify statt im eigenen Formular; keine zusätzliche Mailanbieterbuchung, aber anderer UI-Fluss |

Quellen: [Brevo Tarif](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans),
[Brevo Datenstandort](https://help.brevo.com/hc/en-us/articles/360001005510-Data-storage-location),
[Brevo Versand-API](https://developers.brevo.com/reference/send-transac-email),
[Resend Tarif](https://resend.com/pricing), [Resend Datenverarbeitung](https://resend.com/security/gdpr).
Keine Wechselkurse, Schweizer Endpreise oder Rechtskonformität daraus erfunden.
Free-Grenzen/Tarif vor einer tatsächlichen Einrichtung erneut bestätigen.

**Absender je Marke:** serverseitiger Name `AB3D Swiss` beziehungsweise `CAPPATEX`
und jeweils eine vom Betreiber bestätigte Mailbox unter einer authentifizierten
eigenen Domain. Es wurden keine Domains/Adressen erfunden oder gekauft.
Die Kontaktadresse `cappatex@gmail.com` bleibt unverändert; gmail.com lässt sich
für diesen Versand nicht als eigene Domain authentifizieren.
[Brevo Domain-Anforderung](https://help.brevo.com/hc/en-us/articles/17286219877778-FAQs-About-domain-authentication-Brevo-code-DKIM-DMARC).

Vor Aktivierung fehlen Anbieterfreigabe, Domain-/Absendernachweis, angemessene
Auftragsverarbeitung/Datenschutzhinweise, Kostenlimit, Aufbewahrung/Löschung,
sicherer Mail-API-Zugang und eine gesondert erlaubte Zustellprobe. Kein Konto,
Abo, API-Schlüssel oder DNS-Eintrag wurde eingerichtet. `EMAIL_CODE_PROVIDER_APPROVED`
ist nur eine künftige Betriebsbedingung, kein Beleg einer tatsächlich erteilten Freigabe.

## Hosting und Migrationen

Unauthentifizierte GETs auf `/` und `/api/auth/session` der bestehenden Site
lieferten am02.12. **HTTP401 mit HTML**, bevor die neue Login-API dort bereitgestellt
ist. Native Sites-Abfrage bestätigt private Custom-Audience: ein erlaubter Nutzer,
keine externen Besucher. Aktuell können Gäste den App-Login daher nicht benutzen.

Die Site bietet laut nativer Capability auch `public`; die Sites-Identitätsreferenz
beschreibt anonyme Requests bei öffentlichen Sites. Daraus folgt keine Freigabe,
die aktuelle Site jetzt zu öffnen. Zunächst vollständiges Backup/Restore, genehmigte
Bereitstellung und erlaubte, kontrollierte Gast-/Cookie-/Callback-Abnahme.
Falls ein eigenständiger Login dort nicht unterstützt wird, X-08-Alternative:
die vorhandene Vinext/Worker-Anwendung auf einen genehmigten Cloudflare-Workers-
Hostingweg mit D1/R2 und eigenen Domains vorbereiten. Keine neue Plattform,
kein neues Konto, keine Datenübertragung ohne Entscheidung und sichere Migration.

0017 ergänzt Sitzungen/Identitäten/PKCE,0018 ergänzt den Codeversuch. Beide nur
erzeugt und lokal getestet, nicht in Produktion angewendet;0016 unverändert.
Schema-/Snapshot-/Journal-Dateien gehören gemeinsam in die Prüfung. Kein Request
erzeugt Tabellen. Ohne Backup/Restore/Abnahme und erforderliche Migrationen bleiben
die neuen Schalter aus. `EMAIL_CODE_LOGIN_LIVE` gehört weiterhin ausschliesslich Claude.

## Prüfnachweise

Die Backendtests verwenden tatsächliche Start-/Verify-/Logout-/Konto-/Motivrouten,
SQLite mit allen Migrationen und simulierte Providerantworten. Keine echte Mail.
Beide Marken, neue/bestehende Konten,73Tokens/aktives Abo, falsche/abgelaufene/
wiederverwendete Codes, Rate Limits, Sessionrotation, CSRF, zwei Hosts, fremdes
Motiv, unklare Speicherung und erhaltener alter Code nach Versandfehler geprüft.

Separate lokale Integration mit Claudes unverändertem tatsächlichem
`app/login/auth-client.ts` aus `a01d2d9cd0a1441b47c43d18811f24750b8b1395`:
Anfordern → falscher Code → korrekter Code → verifizierte Sitzung gegen echte
Backendrouten und simulierte Mail. Quelldatei-SHA256:
`26c7fa326077eafc59c66aff82709496d8af150ff049515c34efac444c5d13e1`.
Nur eine ignorierte Kopie wurde für die Probe gelesen und von Node typbereinigt;
keine Frontenddatei verändert oder in diesen Backendbranch übernommen.
Die vollständige visuelle/Browser-/Zustellabnahme ist weiterhin offen.

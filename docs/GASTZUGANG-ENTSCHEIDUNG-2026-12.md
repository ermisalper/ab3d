# Gastzugang für AB3D Swiss und CAPPATEX

Stand 09.12.2026, zum Auftrag vom 08.12. Empfehlung für die erste Abnahme ist
**Sites mit optionalem ChatGPT-Login für Betreiber**, sofern B-01 geklärt ist und
die Plattformidentität und Cookies an den vorgesehenen Hosts bestätigt sind.
Cloudflare Workers bleibt die Alternative, falls Sites keinen unterstützten
Restore, keine geeignete Identitätstrennung oder keine passenden Domains bietet.
Die aktuelle Site ist privat. Der zuletzt dokumentierte anonyme Abruf endete
am 02.12. mit HTTP401 vor dem App-Code.

| Thema | A · bestehende ChatGPT Site | B · eigene Cloudflare Workers |
| --- | --- | --- |
| Gäste | Public Sites sind laut OpenAI für Gäste erreichbar. Die dokumentierten Identitätsheader werden für angemeldete Besucher gesetzt. Für anonyme Anfragen erwarten wir keine Plattformidentität. Vor Freigabe tatsächliches Verhalten und Schutz der Header am Eingang abnehmen. | Worker kann Gäste direkt empfangen. Sites-Identitätsheader dürfen dort nicht als Herkunftsnachweis gelten. Vor einem Umzug ist eine separate vertrauenswürdige Betreiberanmeldung nötig. |
| Betreiber | Sites dokumentiert optionales `/signin-with-chatgpt` für öffentliche authentifizierungsfähige Sites. Auf beiden tatsächlichen Hosts nachweisen, dass Anmeldung, Logout und vorhandene Betreiber-Allowlist funktionieren. | Entwurf: eigener Betreiberzugang mit bestätigter Identität, separater Betreiberliste und zweitem Faktor sowie dokumentierter Sperrung und Wiederherstellung. Nur von einem bestätigten Authentifizierungsweg ausgestellte Identität verwenden. Kunden-Code allein erteilt keine Betreiberrolle. |
| Kundencookies | HTTPS erlaubt nach Webstandard `__Host-`-Cookies mit `Path=/`, ohne `Domain`, `Secure` und hier zusätzlich `HttpOnly`/`SameSite=Lax`. Sites-Kompatibilität separat am realen Host abnehmen: Set-Cookie, Folgeanfrage, Ablauf, Widerruf, Logout und zwei getrennte Marken-Sitzungen. | Gleiche Cookie-Regeln, eigene bestätigte HTTPS-Origins. Cookies werden nicht zwischen Marken übertragen. Separat direkter Zugriff, Weiterleitungen und geteilte Kontoansicht prüfen. |
| Domains | Bei verfügbaren Funktionen kann der Betreiber eine bereits gehaltene Domain verbinden. Verfügbarkeit und Zahl der Domains für diese Site bestätigen. | Custom Domains über autorisierte Cloudflare-Zone und DNS. Umzugsplan mit alten/neuen Adressen, DNS-Rücknahme und Erreichbarkeit der Webhooks. |
| Kosten und Grenzen | OpenAI nennt Hosting als in Plus/Pro enthalten, mit separaten Nutzungsgrenzen und bis 10 GB pro Sites-DB. Verfügbare Plan-/Speicher-/Verkehrsgrenzen im bestehenden Konto bestätigen. Eigene Domains und Mail separat. | Workers Free dokumentiert 100 000 Requests/Tag und 10 ms CPU je Aufruf. D1 Free 5 Mio. Zeilen gelesen/Tag, 100 000 geschrieben/Tag, 5 GB insgesamt, bis 500 MB je Datenbank. R2 Standard hat monatlichen Freibetrag; darüber fallen Speicher-/Anfragekosten an. Vor Entscheidung tatsächliche Datenmenge, Worker-Limits gerade beim Druckdatei-Rendering und verfügbare Kostengrenzen prüfen. |
| Rücknahme | Zuerst Login-Weiterleitung und Code-Login zurücknehmen. Bei Gastzugangsproblem in Share wieder die bisherige private Zielgruppe auswählen und Zugriff kontrollieren. | Alten, nachweislich wiederherstellbaren Stand behalten. Neue Routen/DNS nach Plan zurücknehmen und nach dem Wechsel entstandene Schreibvorgänge vor einer Datenrückführung abgleichen. |

Quellen für Weg A: [OpenAI Help Center: Sites, Freigabe und Kosten](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites), [Sites: Identität und Daten](https://learn.chatgpt.com/docs/sites/data-and-connections), [MDN: Cookie-Präfixe](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#cookie_prefixes).

Quellen für Weg B: [Workers-Kosten](https://developers.cloudflare.com/workers/platform/pricing/), [D1-Kosten](https://developers.cloudflare.com/d1/platform/pricing/), [D1-Grenzen](https://developers.cloudflare.com/d1/platform/limits/), [R2-Kosten](https://developers.cloudflare.com/r2/pricing/), [Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## Prüfung der erreichbaren API-Routen

Alle Routen aus `app/api` sind unten aufgeführt. Die Sites-Freigabe entscheidet,
ob ein Gast den Worker überhaupt erreicht. Beim eigenen Worker ist eine vertrauenswürdige
Eingangskontrolle für die Identitätsheader Voraussetzung für **alle** rollen- oder
kontogebundenen Routen. Die Anwendungsprüfungen gelten in beiden Fällen erst hinter
dieser Vertrauensgrenze. Es gab dafür in diesem Auftrag keinen Hosting-Test.

| Methode und Pfad unter `/api` | Serverseitige Grenze und Beleg im Repository |
| --- | --- |
| GET/POST `/account`, GET `/orders`, GET/POST/PATCH `/production-orders` | Konto erforderlich, Abfragen kontogebunden, Produktions-PATCH Betreiberrolle. `app/api/account/route.ts:11,43`, `app/api/orders/route.ts:4`, `app/api/production-orders/route.ts:44,72,149`. |
| GET `/ab3d/operations`; GET/PATCH `/ab3d/operations/[id]`; GET/PUT `/ab3d/operations/[id]/offer`; GET `/ab3d/operations/[id]/file` | Authentifizierung vor Nutzung, anschliessend Betreiber-Allowlist; interne Dateien zusätzlich auftragsgebunden. Jeweilige `route.ts:6`, `:9,21`, `:10,22`, `:56`. |
| GET `/cappatex/operations`, `/cappatex/audit`, `/checkout-reservations` | Jeweilige Betreiberberechtigung; Reservierungsliste nur lesend und maskiert. Jeweilige `route.ts:14`, `:7`, `:6`. |
| GET/POST `/meshy`; POST `/cappatex`; POST `/cappatex/upload` | Anmeldung vor Zugriff, Generierung zusätzlich durch Token-/Limit-/Zielgruppenprüfungen. Jeweilige `route.ts:267,638`, `:84`, `:13`. |
| POST `/assistant`, `/design-agent` | Gäste erhalten lokale Antworten bzw. deterministischen Plan. Live-KI ist serverseitig an Konto, Konfiguration und Limits gebunden. Jeweilige `route.ts:54`, `:23`. |
| GET/POST `/cappatex/preparations`, GET `/cappatex/preparations/[id]`, `/cappatex/designs/[id]`, `/cappatex/artwork/[id]` | Anmeldung und Eigentümerschaft; Vorbereitung zusätzlich Pilotfreigabe. Jeweilige `route.ts:22,64`, `:10`, `:9`, `:6`. |
| GET `/creations`, GET/POST `/creations/[id]`, GET `/creations/[id]/asset` | Öffentlich nur veröffentlichte Werke. Private Daten nur Eigentümer, Moderation nur Betreiber. `app/api/creations/route.ts:7`, `[id]/route.ts:9,20`, `[id]/asset/route.ts:6` und `tests/gallery.test.mjs`. |
| GET `/shopify/catalog`, `/cappatex/catalog` | Öffentliche Katalogantwort vorgesehen. Private Entwürfe und Pilotinformationen nur nach den jeweiligen Konto-/Rollenprüfungen. Jeweilige `route.ts:4`, `:7`. |
| POST `/shopify/checkout` | AB3D erlaubt Gast-Checkout. `app/api/shopify/checkout/route.ts:46,76,79,114` prüft Origin, Warenkorb, Versuch und Katalog. Bei öffentlichem Hosting reicht die aktuelle Shopify-Pause allein nicht als unabhängig geprüfte Verkaufssperre. Vor Öffnung Kaufbereitschaft für diesen Pfad gesondert festlegen und testen. |
| POST `/cappatex/checkout`, `/token-purchases/checkout`; GET `/token-purchases` | Konto und jeweilige Freigabestände erforderlich. Jeweilige `route.ts:43`, `:12`, `:9`. |
| POST `/cappatex/webhooks/shopify`, `/token-purchases/webhooks/shopify` | Kein Kundenlogin vorgesehen. Shop, Thema und Shopify-Signatur sowie anschliessend Zuordnung/Belege prüfen. Jeweilige `route.ts:21`, `:10`. |
| POST `/auth/start`, `/auth/verify`, `/auth/logout`; GET `/auth/session`, `/auth/callback/shopify` | Eigene Anmeldeprotokolle, Same-Origin für POST, Default-Off/Hostprüfung für Kundensitzung, begrenzte Codes bzw. einmaliger OAuth-Status. Sessionantwort privat. Jeweilige `route.ts:7`, `:4`, `:3`, `:3`, `:3`. |

Lokaler Nachweis: `tests/customer-auth.test.mjs` prüft die tatsächlichen 30
geschützten Gastaufrufe auf 401/403 ohne D1 oder Anbieterzugriff. Bestehende
Galerie-, Rollen-, Datei-, Generierungs-, Checkout- und Webhook-Tests ergänzen
dies um die jeweiligen Fachgrenzen. Sie beweisen keine Plattform-Headerprüfung.

## Reihenfolge und Abnahme

1. Betreiber bestätigt B-01 und den gewählten Hostingweg. Codex dokumentiert die
   vorhandene Zielgruppe und prüft wiederherstellbare Daten und Dateien.
2. Codex klärt auf einer freigegebenen isolierten Umgebung Publikum, Header und
   Betreiberrechte. Bei Workers erst die Betreiberanmeldung und Trennung der Herkunft
   abnehmen, danach einen möglichen Umzug vorbereiten. Keine DNS-Umschaltung ohne
   Rückkehrplan und keine Datenübertragung ohne bestätigte Sicherung.
3. Codex und Claude prüfen die öffentliche Oberfläche mit ausgeschalteten Käufen,
   privater Dateiablage und den Gast-/Konto-/Betreiberrollen. Der Betreiber entscheidet
   separat über Zielgruppe und Bereitstellung. Der genaue Login-Ablauf steht in
   `NEXT-MANUAL-STEPS.md`, Abschnitt 11.

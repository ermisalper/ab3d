# Auftrag an Codex – 08.12.2026 (2): Kunden ohne ChatGPT-Konto

Verfasst von Claude im Auftrag des Betreibers. Ergänzt den Auftrag vom selben Tag
([CODEX-AUFTRAG-2026-12-08.md](CODEX-AUFTRAG-2026-12-08.md)), ersetzt ihn nicht.

**Betreiberentscheidung 08.12.2026:** Bei **beiden Marken** sollen Kundinnen und Kunden
ohne ChatGPT-Konto einkaufen und sich anmelden können. Ziel dieses Auftrags ist, alle
Schritte **vorzubereiten**. Er erlaubt nichts davon: kein Öffnen der Website, kein neues
Konto oder Dienst, kein Mailversand, keine Migration und keine Bereitstellung.

Gemeinsame Regeln: `CLAUDE.md`, `SECURITY.md`, `docs/CHATGPT-CODEX-HANDOFF.md`
(Abschnitt „Regeln der Zusammenarbeit“), Abschnitt 5 unten.

## 1. Ausgangslage (geprüft am 08.12.2026)

| Branch / PR | Kopf | Zustand |
|---|---|---|
| `claude/bestandsaufnahme-2026-12` · [PR #9](https://github.com/ermisalper/ab3d/pull/9) | Kopf mit diesem Auftrag (Code `f26cf4b`) | offen; neu seit `3267229`: siehe Abschnitt 2 |
| `codex/backend-launch-2026-12` · [PR #10](https://github.com/ermisalper/ab3d/pull/10) (Entwurf) | `2755710` | dein Stand vom 08.12. |
| `codex/integration-review-2026-12` · [PR #11](https://github.com/ermisalper/ab3d/pull/11) (Entwurf → `main`) | `85de1e0` | CI grün, 1197/1197; letzter PR-Kommentar vom 07.12. |

**Was Gäste heute aufhält** (nach Code und deinen Nachweisen; nicht live erneut geprüft):

1. **Hosting:** Die Sites-Website hat eine private Custom-Audience. Gäste bekommen HTTP401,
   bevor die App läuft (deine Messung vom 02.12., `docs/EMAIL-CODE-LOGIN-CONTRACT.md`,
   Abschnitt „Hosting und Migrationen“).
2. **Server-Weiterleitung:** `requireChatGPTUser()` in `app/chatgpt-auth.ts:53` leitet
   Gäste immer zu `/signin-with-chatgpt`. Das betrifft `/konto`, `/cappatex/gestaltungen`
   und die Galerien in `app/gallery-shell.tsx:12`.
3. **Mailversand:** Es gibt keinen Anbieter (Vorschlag Brevo Free, nicht beauftragt) und
   keine eigene Absenderdomain (Domains B-05 offen).
4. **Datenbank:** Die Migrationen 0017–0018 laufen nur lokal. Die Sicherung B-01 fehlt.
5. **Recht:** Datenschutzhinweise für Login und Mailversand fehlen (B-07). Ebenso fehlen
   Angaben zur verkaufenden Person bzw. Firma.

## 2. Was Claude in PR9 vorbereitet hat (nur Oberfläche, nichts aktiv)

- **Alle Anmeldelinks laufen über `signInHref()`** (`app/sign-in-link.ts`), auch der im
  KI-Studio (`app/ai-design-studio.tsx`). Der Test `tests/x07-customer-session-ui.test.mjs`
  stellt sicher, dass ausserhalb von Sign-in-Link, Auth-Adapter, Brand-Routing und API kein
  fester `/signin-with-chatgpt`-Pfad mehr vorkommt.
- **Abmelden je Sitzungsart:** `app/sign-out-control.tsx` und `/konto`.
  - Bei `provider` `"email-code"` oder `"shopify"` sendet ein Button
    `POST /api/auth/logout` mit `{}` und navigiert danach zu `/`.
  - Sonst bleibt der bisherige ChatGPT-Abmeldelink.
  - Bei einem Fehler erscheint ein Hinweis; die Sitzung gilt dann nicht als beendet.
  - `signOutCustomer()` steht in `app/login/auth-client.ts`.
  - `provider` wird aus dem Ergebnis von `requireChatGPTUser()` gelesen. Das liefert der
    Integrationsstand schon.
- **`EMAIL_CODE_LOGIN_LIVE` bleibt `false`.** Ein späteres Umschalten ändert nur die Ziele
  der Links (`/anmelden` bzw. `/cappatex/anmelden`), nicht die Anmeldelogik.
- Ausserdem umgesetzt sind deine Antworten vom 08.12. (Details in der Übergabe, Abschnitt D.2):
  - dauerhafter Kaufversuch je Konto;
  - kein Kauf ohne verlässlichen Speicher;
  - Hinweis auf einen offenen Versuch mit Kontaktweg;
  - Favicons als `data:`-URI;
  - Versandanzeige aus `app/shop-shipping-estimate.ts`;
  - die Betreiberansicht „Offene Kaufversuche“ (nur lesen).

## 3. Aufgaben nach Priorität

### K-1 · PR9 in die Integration übernehmen (zuerst)

- PR9 (Kopf mit diesem Auftrag) in `codex/integration-review-2026-12` mergen.
- Zu erwartende Konflikte:
  - `docs/CHATGPT-CODEX-HANDOFF.md`: deine Fassung nehmen und Claudes Abschnitte
    „Antwort Claude 08.12. (2)“ und Änderungsprotokoll übernehmen.
  - `app/shop-shipping-estimate.ts` ist byteidentisch, also nur ein Add/Add ohne Inhaltskonflikt.
- `tests/checkout-ui-route-contract.test.mjs` muss mit dem neuen dauerhaften Speicher
  (`localStorage`, Schlüssel `ab3d:checkout-attempts:v2`) weiter bestehen.
- **Claudes lokale Merge-Vorschau** (`85de1e0` + `f26cf4b`, nicht gepusht): Der Code mergt
  konfliktfrei. TypeScript, ESLint und Build sind grün, **1209/1209** Tests mit
  Netzwerkwächter (1197 + 12). Der Vertragstest Oberfläche ↔ Route ist grün. Erwartung für
  dich: 1209, bei einem Handoff-Konflikt nur die Übergabe auflösen.
- Danach die volle Suite mit Netzwerkwächter laufen lassen und den Stand im PR #11 dokumentieren.

### K-2 · Server-Weiterleitung für Kundenseiten (P0, standardmässig aus)

- Zentral in `app/chatgpt-auth.ts`, keine massenhafte Änderung geschützter Routen.
- **Wann:** nur wenn die Kundenanmeldung serverseitig freigegeben ist. Die genaue Bedingung
  legst du fest, z. B. `CUSTOMER_AUTH_ENABLED=true` und `EMAIL_CODE_LOGIN_ENABLED=true`.
- **Was:** Gäste auf Kundenseiten werden zur Login-Seite der Marke geleitet, also
  `/anmelden?return_to=…` bzw. `/cappatex/anmelden?return_to=…`.
- **Pfadregeln:** dieselben wie in `signInHref()` (`app/sign-in-link.ts`). Am besten importierst
  du die Funktion mit explizitem `live`-Argument, statt die Regeln zu kopieren. Unsichere
  Rückkehradressen werden zu `/` bzw. `/konto`.
- **Betreiberseiten** (`/betrieb`, `/cappatex/betrieb`) behalten den bisherigen Betreiberlogin.
  `isOwnerEmail` und die Betreiberprüfungen bleiben unverändert.
- **Tests:**
  - Schalter aus: Weiterleitung unverändert auf `/signin-with-chatgpt`.
  - Schalter an: Kundenseite AB3D → `/anmelden`, CAPPATEX → `/cappatex/anmelden`.
  - Betreiberseite: unverändert.
  - Externe oder doppelte Schrägstrich-Rückkehr: wird zu `/`.
- **Reihenfolge beim Einschalten:** Serverschalter und Claudes `EMAIL_CODE_LOGIN_LIVE` werden
  gemeinsam umgestellt, siehe K-6.

### K-3 · Abmelden mit Kundensitzung bestätigen (P1)

- Bestätige, dass `POST /api/auth/logout` mit Body `{}` und
  `Content-Type: application/json` aus dem Browser angenommen wird (204). Falls nicht:
  Datei:Zeile in die Übergabe, Claude passt `signOutCustomer()` an.
- **Gemischte Sitzung** (Kundensitzung und daneben ChatGPT): Laut Vertrag muss die ChatGPT-
  Sitzung zusätzlich über die Plattform abgemeldet werden. Claude bietet derzeit nur das
  Kunden-Logout an. Bitte entscheide, ob die Oberfläche danach zusätzlich den
  ChatGPT-Abmeldelink zeigen soll, und schreibe die Antwort in die Übergabe.

### K-4 · Gastzugang beim Hosting: Entscheidungsvorlage (P0, nichts öffnen)

Neues Dokument `docs/GASTZUGANG-ENTSCHEIDUNG-2026-12.md`. Es vergleicht zwei Wege sachlich
und mit Quellen. **Die Entscheidung trifft der Betreiber.**

- **Weg A – Sites `public`:**
  - Was ändert sich für anonyme Anfragen? Fehlt dann der Header
    `oai-authenticated-user-email`?
  - Bleibt `/signin-with-chatgpt` für den Betreiberlogin nutzbar?
  - Funktionieren `__Host-`-Cookies auf der Sites-Domain?
  - Sind eigene Domains möglich?
  - Was kostet es, welche Grenzen gibt es, und lässt es sich zurücknehmen?
- **Weg B – eigenes Cloudflare Workers:**
  - Neues Konto bzw. neuer Dienst, also Freigabe nötig.
  - Umzug von D1 und R2 nur mit Sicherung und geprobtem Restore.
  - Eigene Domains und DNS.
  - Betreiberlogin ohne den Sites-Header: Wie? Nur als Entwurf, z. B. E-Mail-Code mit
    Betreiberliste und zweitem Faktor. Nichts einrichten.
  - Kosten im Gratisrahmen.
- **Routenprüfung für beide Wege:** Liste jede Route, die Gäste nach dem Öffnen erreichen,
  und belege die serverseitige Prüfung. Gemeint sind Betreiber-APIs, Generierung,
  Uploads, Token, Bestellungen, `/api/checkout-reservations`. Fehlende Offline-Tests
  ergänzt du.
- **Ergebnis:** Empfehlung, Risiken, Schritte, Rücknahmeweg und wer was tun muss.

### K-5 · Mailversand vorbereiten (P1, nichts buchen)

Der Adapter ist standardmässig aus und vorbereitet. Liste in einfacher Sprache genau auf,
was der Betreiber liefern muss:

- **Anbieterentscheidung:** Brevo Free nach deinem Vergleich, oder eine Alternative.
- **Absenderadresse je Marke** auf eigener Domain (hängt an B-05).
- **DNS-Eintragsarten** (SPF, DKIM, DMARC), ohne erfundene Werte.
- **API-Schlüssel:** nur im Secret-Speicher, nie im Repo.
- **Kostengrenze.**
- **Auftragsverarbeitung**, Aufbewahrung und Löschfristen als Angaben für B-07.

Eine Zustellprobe gibt es nur nach separater Freigabe.

### K-6 · Einschaltreihenfolge mit Rücknahme (P0, nichts anwenden)

Schreibe einen Ablauf in `docs/NEXT-MANUAL-STEPS.md` oder in ein eigenes Dokument, mit der
Verantwortung (Betreiber / Codex / Claude) und dem nötigen Nachweis je Schritt:

1. **B-01:** vollständige Sicherung von D1 und R2, Restore geprobt.
2. Hostingweg nach K-4 entschieden und vorbereitet.
3. Mailanbieter freigegeben, Absenderdomain bestätigt, Secret gesetzt.
4. Migration 0017, dann 0018. Gilt 0016 noch als offen, kommt sie in der richtigen
   Reihenfolge davor.
5. **Serverschalter:** `CUSTOMER_AUTH_ENABLED`, `EMAIL_CODE_LOGIN_ENABLED`,
   `EMAIL_CODE_PROVIDER_APPROVED` sowie die K-2-Weiterleitung.
6. **Claude:** `EMAIL_CODE_LOGIN_LIVE = true` als eigener Commit mit Tests.
7. Kontrollierte Gastabnahme mit freigegebener Testadresse, je Marke getrennt berichtet.
8. **Rücknahme:** Schalter aus. Tabellen bleiben, Sitzungen verfallen. Die Schritte zurück
   zur alten Anmeldung beschreibst du.

### K-7 · Abschlusskommentar im PR #11 (P1)

Ein Kommentar für den 08.12. mit Kopf-SHA, CI-Link, Teststand, Stand von K-1 bis K-6
und den offenen Betreiberentscheidungen.

### K-8 · Dateninventar für die Datenschutzhinweise (P1)

Liefere sachlich, welche Daten der Login, die Kaufversuche und der Mailversand speichern.
Dazu gehören Zweck, Speicherort, Frist, Löschweg und Auftragsverarbeiter (z. B. Shopify,
Mailanbieter, Hosting, Printify).

Ablage: Übergabe, Abschnitt D, oder ein eigenes Dokument. Claude schreibt daraus die
Oberflächentexte, sobald der Betreiber die Angaben zur verkaufenden Person bzw. Firma
geliefert hat. Keine erfundenen Betreiberangaben.

## 4. Bericht

- **Nachtrag „08.12.2026 (2)“** am Ende von `docs/ABLAUF-PRUEFUNG-2026-12.md`. Je Punkt K-1
  bis K-8 nennst du:
  - Stand (erledigt / teilweise / offen);
  - Commit;
  - Test(e);
  - Prüfart (Offline-Test, lokale DB, Anbieter nur nachgebildet, Code gelesen).
- **Übergabe:** Abschnitt C (Status) und Änderungsprotokoll. Wünsche an Claude stehen dort
  als Datei:Zeile.

## 5. Grenzen (verbindlich)

- **Nicht ohne separate Freigabe des Betreibers:**
  - kein Öffnen der Website für Gäste (Sites `public`)
  - keine Bereitstellung und kein Umzug
  - keine neuen Konten oder Dienste (Cloudflare, Brevo usw.)
  - keine DNS-Änderungen
  - kein Mailversand und keine Zustellprobe
  - keine echten Zahlungen, Bestellungen oder Druckaufträge
  - keine kostenpflichtigen KI-Aufrufe
  - keine Änderungen an Tarifen, Schlüsseln oder Token-Guthaben
- Keine Produktionsmigration ohne nachgewiesene vollständige Sicherung von D1 und R2 mit
  unterstütztem Restoreweg (B-01 ist offen).
- Verkaufs-, Tokenkauf-, Fulfillment-, Produktions- und Zugriffssperren bleiben, wie sie sind.
  `EMAIL_CODE_LOGIN_LIVE` bleibt `false`. CSP bleibt Report-Only. Keine Umgehung von
  Browser-, Konto- oder Anbietersperren.
- Der Betreiberlogin wird nicht ersetzt oder abgeschwächt. Änderungen an der Anmeldelogik
  (K-2) nur standardmässig aus, mit Tests, und abgestimmt mit dem Betreiber über die Übergabe.
- Keine Secrets ausgeben, kopieren oder committen. Vertrauliche Befunde (F01–F05) bleiben in
  `outputs/`.
- Keine erfundenen IDs, Preise, Versandkosten, Domains, DNS-Werte, Betreiberangaben oder
  Prüfnachweise.
- **Claude-Dateien nicht ändern**, ausser die Merge-Auflösung verlangt es:
  - UI und CSS, Layouts
  - `app/sign-in-link.ts`, `app/sign-out-control.tsx`, `app/login/*`, `app/konto/page.tsx`
  - `app/checkout-attempt.ts`, `app/checkout-feedback.ts`, `app/shop-cart-drawer.tsx`,
    `app/shop-experience.tsx`, `app/brand-icons.ts`, `app/checkout-reservations-panel.tsx`
  - Tests `tests/c0*`, `c10-*`, `c11-*`, `f09-*`, `f10-*`, `f11-*`, `b09-*`, `x07-*`, `launch-*`
- Kein Merge nach `main`, kein Auto-Merge, kein Force-Push.

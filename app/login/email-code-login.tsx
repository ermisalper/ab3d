"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { BrandId } from "../brand";
import { CODE_LENGTH, looksLikeEmail, normalizeCodeInput, startEmailLogin, verifyEmailCode } from "./auth-client";

type Props = {
  brand: BrandId;
  /** Already sanitized on the server page with safeReturnTo. */
  returnTo: string;
  /** Existing ChatGPT sign-in, offered as a secondary option during the transition. */
  legacyHref?: string | null;
  signedInName?: string | null;
  /** The separate host has no usable sign-in yet: explain it instead of showing a form that cannot work. */
  closed?: boolean;
};

type Step = { name: "email" } | { name: "code"; challengeId: string; email: string } | { name: "done" };

const copy = {
  ab3d: { title: "Anmelden bei AB3D", lead: "Für 3D-Studio, Tokens, gespeicherte Modelle und Bestellungen.", accountHref: "/konto", termsHref: "/recht/agb", privacyHref: "/recht/datenschutz" },
  cappatex: { title: "Anmelden bei CAPPATEX", lead: "Für das Designstudio, deine Motive und deine Gestaltungen.", accountHref: "/cappatex/konto", termsHref: "/cappatex/recht/agb", privacyHref: "/cappatex/recht/datenschutz" },
} as const;

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(6, name.length - 2)))}@${domain}`;
}

export default function EmailCodeLogin({ brand, returnTo, legacyHref, signedInName, closed }: Props) {
  const text = copy[brand];
  const ids = { email: useId(), code: useId(), status: useId(), hint: useId() };
  const [step, setStep] = useState<Step>({ name: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const codeInput = useRef<HTMLInputElement | null>(null);
  const emailInput = useRef<HTMLInputElement | null>(null);
  const waitSeconds = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    if (!waitUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waitUntil]);
  useEffect(() => { if (step.name === "code") codeInput.current?.focus(); }, [step]);

  async function sendCode(target: string, resend = false) {
    if (busy) return;
    if (!looksLikeEmail(target)) { setError("Bitte gib eine gültige E-Mail-Adresse ein."); emailInput.current?.focus(); return; }
    setBusy(true); setError(""); setNotice("");
    const result = await startEmailLogin({ email: target, returnTo, brand });
    setBusy(false);
    switch (result.kind) {
      case "sent":
        setStep({ name: "code", challengeId: result.challengeId, email: target.trim() }); setCode("");
        setNow(Date.now()); setWaitUntil(Date.now() + result.resendAfterSeconds * 1000);
        setNotice(resend ? "Wir haben dir einen neuen Code gesendet. Ältere Codes gelten nicht mehr." : "");
        return;
      case "invalid_email": setError("Diese E-Mail-Adresse können wir nicht verwenden. Bitte prüfe die Schreibweise."); return;
      case "rate_limited": setNow(Date.now()); setWaitUntil(Date.now() + result.retryAfterSeconds * 1000);
        setError("Zu viele Anfragen. Bitte warte kurz und versuche es dann erneut."); return;
      case "unavailable": setUnavailable(true); return;
      default: setError("Das hat gerade nicht geklappt. Bitte versuche es in einem Moment erneut.");
    }
  }

  async function submitCode(event?: FormEvent) {
    event?.preventDefault();
    if (step.name !== "code" || busy) return;
    if (code.length !== CODE_LENGTH) { setError(`Bitte gib den ${CODE_LENGTH}-stelligen Code ein.`); return; }
    setBusy(true); setError(""); setNotice("");
    const result = await verifyEmailCode({ challengeId: step.challengeId, code }, returnTo);
    setBusy(false);
    switch (result.kind) {
      case "verified": setStep({ name: "done" }); window.location.assign(result.returnTo); return;
      case "invalid_code": setCode("");
        setError(result.attemptsRemaining === null ? "Der Code stimmt nicht. Bitte prüfe ihn und versuche es erneut."
          : result.attemptsRemaining > 0 ? `Der Code stimmt nicht. Noch ${result.attemptsRemaining} ${result.attemptsRemaining === 1 ? "Versuch" : "Versuche"}.`
          : "Der Code stimmt nicht. Bitte fordere einen neuen Code an.");
        codeInput.current?.focus(); return;
      case "expired": setCode(""); setWaitUntil(0); setError("Dieser Code ist abgelaufen. Fordere einfach einen neuen an."); return;
      case "too_many_attempts": setCode(""); setNow(Date.now()); setWaitUntil(Date.now() + result.retryAfterSeconds * 1000);
        setError("Zu viele Versuche. Bitte warte kurz und fordere dann einen neuen Code an."); return;
      case "unavailable": setUnavailable(true); return;
      default: setError("Das hat gerade nicht geklappt. Bitte versuche es erneut.");
    }
  }

  if (signedInName) return <section className="login-card" aria-labelledby="login-heading">
    <h1 id="login-heading">Du bist angemeldet.</h1>
    <p className="login-lead">Angemeldet als {signedInName}.</p>
    <Link className="button primary full" href={returnTo}>Weiter</Link>
    <Link className="login-secondary-link" href={text.accountHref}>Zum Konto</Link>
  </section>;

  if (closed) return <section className="login-card" aria-labelledby="login-heading">
    <h1 id="login-heading">Die Anmeldung ist noch nicht geöffnet.</h1>
    <p className="login-lead">Konto, eigene Motive und gespeicherte Gestaltungen kannst du nutzen, sobald wir die Anmeldung freigeben. Das Studio und die Designgalerie kannst du dir schon ansehen.</p>
    <Link className="button primary full" href={brand === "cappatex" ? "/cappatex#studio" : "/"}>{brand === "cappatex" ? "Zum Studio" : "Zur Startseite"}</Link>
    <Link className="login-secondary-link" href={brand === "cappatex" ? "/cappatex/kontakt" : "/kontakt"}>Kontakt</Link>
  </section>;

  return <section className="login-card" aria-labelledby="login-heading" aria-busy={busy}>
    <h1 id="login-heading">{step.name === "code" ? "Code eingeben" : text.title}</h1>

    {unavailable && !legacyHref ? <div className="login-unavailable">
      <div role="status"><p><strong>Im Moment können wir dich nicht anmelden.</strong></p>
        <p>Bitte versuche es später noch einmal. Deine gespeicherten Motive und Gestaltungen bleiben erhalten.</p></div>
      <button type="button" className="button primary full" onClick={() => { setUnavailable(false); setStep({ name: "email" }); setCode(""); setError(""); setNotice(""); }}>Erneut versuchen</button>
    </div> : unavailable ? <div className="login-unavailable" role="status">
      <p><strong>Die Anmeldung per E-Mail-Code ist noch nicht freigeschaltet.</strong></p>
      <p>Wir richten sie gerade ein. Bis dahin kannst du dich wie bisher anmelden.</p>
      {legacyHref && <a className="button primary full" href={legacyHref}>Wie bisher anmelden</a>}
    </div> : step.name === "email" ? <>
      <p className="login-lead">{text.lead} Ohne Passwort: Wir senden dir einen Code per E-Mail.</p>
      <form className="login-form" noValidate onSubmit={event => { event.preventDefault(); void sendCode(email); }}>
        <label htmlFor={ids.email}>E-Mail-Adresse</label>
        <input ref={emailInput} id={ids.email} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
          required maxLength={254} value={email} disabled={busy} aria-invalid={Boolean(error) || undefined} aria-describedby={`${ids.hint}${error ? ` ${ids.status}` : ""}`}
          onChange={event => { setEmail(event.target.value); if (error) setError(""); }} placeholder="name@beispiel.ch" />
        <p className="login-hint" id={ids.hint}>{legacyHref ? "Tokens, Abos und gespeicherte Designs gehören zu deiner E-Mail-Adresse. Nutze dieselbe Adresse wie bisher." : "Tokens, Motive und Gestaltungen gehören zu deiner E-Mail-Adresse. Nutze immer dieselbe Adresse."}</p>
        <button className="button primary full" type="submit" disabled={busy || waitSeconds > 0}>
          {busy ? "Code wird gesendet …" : waitSeconds > 0 ? `Erneut möglich in ${waitSeconds} s` : "Code per E-Mail senden"}</button>
      </form>
    </> : step.name === "code" ? <>
      <p className="login-lead">Wir haben einen {CODE_LENGTH}-stelligen Code an <strong>{maskEmail(step.email)}</strong> gesendet. Schau auch im Spam-Ordner nach.</p>
      <form className="login-form" noValidate onSubmit={submitCode}>
        <label htmlFor={ids.code}>Bestätigungscode</label>
        <input ref={codeInput} id={ids.code} className="login-code-input" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]*" maxLength={CODE_LENGTH} required value={code} disabled={busy} aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? ids.status : undefined}
          onChange={event => { const next = normalizeCodeInput(event.target.value); setCode(next); if (error) setError(""); }} placeholder={"0".repeat(CODE_LENGTH)} />
        <button className="button primary full" type="submit" disabled={busy || code.length !== CODE_LENGTH}>{busy ? "Wird geprüft …" : "Anmelden"}</button>
      </form>
      <div className="login-code-actions">
        <button type="button" disabled={busy || waitSeconds > 0} onClick={() => void sendCode(step.email, true)}>
          {waitSeconds > 0 ? `Neuen Code senden (${waitSeconds} s)` : "Neuen Code senden"}</button>
        <button type="button" disabled={busy} onClick={() => { setStep({ name: "email" }); setCode(""); setError(""); setNotice(""); }}>E-Mail-Adresse ändern</button>
      </div>
    </> : <p className="login-lead" role="status">Angemeldet. Du wirst weitergeleitet …</p>}

    <p className={error ? "login-error" : "login-notice"} id={ids.status} role={error ? "alert" : "status"}>{error || notice}</p>

    {!unavailable && step.name !== "done" && legacyHref && <div className="login-alt">
      <span>oder</span>
      <a className="button secondary full" href={legacyHref}>Mit ChatGPT anmelden</a>
    </div>}
    <p className="login-legal">Mit der Anmeldung gelten unsere <Link href={text.termsHref}>AGB</Link> und die <Link href={text.privacyHref}>Datenschutzerklärung</Link>.</p>
  </section>;
}

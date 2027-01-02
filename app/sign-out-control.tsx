"use client";

import { useState } from "react";
import { signOutCustomer } from "./login/auth-client";
import { useSignIn } from "./sign-in-context";

/**
 * „Abmelden“ passend zur Sitzungsart (X-07/D.4).
 * - ChatGPT-Sitzung (heute): Dokumentanfrage auf den bisherigen Abmeldeweg, unverändert.
 * - Eigene Kundensitzung per E-Mail-Code (später auch Shopify): `POST /api/auth/logout`, danach zur Startseite.
 * Die Sitzungsart kommt vom Server (`provider` des angemeldeten Kontos); hier wird nichts entschieden oder gespeichert.
 */
export default function SignOutControl({ provider, legacyHref, className }: { provider: string | null; legacyHref: string; className?: string }) {
  const { mode } = useSignIn();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // The separate host has no platform sign-out: there every session ends with the POST request.
  if (mode === "platform" && provider !== "email-code" && provider !== "shopify") return <a className={className} href={legacyHref}>Abmelden</a>;
  const signOut = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    if (await signOutCustomer()) { window.location.assign("/"); return; }
    setBusy(false);
    setFailed(true);
  };
  return <>
    <button type="button" className={className} onClick={signOut} aria-busy={busy || undefined} disabled={busy}>{busy ? "Abmelden …" : "Abmelden"}</button>
    {failed && <span className="account-signout-error" role="alert">Abmelden hat nicht geklappt. Bitte versuche es erneut.</span>}
  </>;
}

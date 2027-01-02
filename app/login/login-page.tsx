import type { Metadata } from "next";
import SiteHeader from "../site-header";
import EmailCodeLogin from "./email-code-login";
import { safeReturnTo } from "./auth-client";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { signInMode } from "../sign-in-mode";
import type { BrandId } from "../brand";

type SearchParams = Promise<Record<string, string | string[] | undefined>> | undefined;

const benefits: Record<BrandId, { title: string; items: string[] }> = {
  ab3d: { title: "Mit deinem Konto", items: ["Gespeicherte 3D-Modelle wieder öffnen", "Tokens und Abo an einem Ort", "Anfragen und Bestellungen verfolgen"] },
  cappatex: { title: "Mit deinem Konto", items: ["Motive mit KI gestalten oder eigene Bilder nutzen", "Gestaltungen speichern und später weitermachen", "Bestellungen verfolgen"] },
};

export function loginMetadata(brand: BrandId): Metadata {
  return { title: brand === "cappatex" ? "Anmelden | CAPPATEX" : "Anmelden | AB3D Swiss", robots: { index: false, follow: false } };
}

export default async function LoginPage({ brand, searchParams }: { brand: BrandId; searchParams: SearchParams }) {
  const [user, params] = await Promise.all([getChatGPTUser(), searchParams || Promise.resolve({} as Record<string, string | string[] | undefined>)]);
  const raw = params.return_to;
  const fallback = brand === "cappatex" ? "/cappatex" : "/konto";
  const returnTo = safeReturnTo(Array.isArray(raw) ? raw[0] : raw, fallback);
  const info = benefits[brand], mode = signInMode();
  return <div className={`login-page${brand === "cappatex" ? " cappatex-page" : ""}`}>
    <SiteHeader area={brand === "cappatex" ? "cappatex" : "objects"} userName={user?.fullName || user?.displayName || null} />
    <main id="main-content" className="login-main">
      <EmailCodeLogin brand={brand} returnTo={returnTo} legacyHref={mode === "platform" ? chatGPTSignInPath(returnTo) : null} closed={mode === "off"} signedInName={user ? user.fullName || user.displayName || user.email : null} />
      <aside className="login-benefits" aria-label={info.title}>
        <h2>{info.title}</h2>
        <ul>{info.items.map(item => <li key={item}>{item}</li>)}</ul>
        {mode !== "off" && <p>Kein Passwort nötig. Der Code gilt nur kurz und nur einmal.</p>}
      </aside>
    </main>
  </div>;
}

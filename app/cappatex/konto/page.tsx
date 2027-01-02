import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignOutPath } from "../../chatgpt-auth";
import { requireCustomer } from "../../require-customer";
import { generationAccess } from "../../cappatex-generation-access";
import AccountDashboard from "../../konto/account-dashboard";
import SignOutControl from "../../sign-out-control";
import SiteHeader from "../../site-header";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mein Konto | CAPPATEX", robots: { index: false, follow: false } };

/** CAPPATEX-Ansicht desselben Kontos: gleiche Anmeldung, gleiches Guthaben, ohne AB3D-Inhalte. */
export default async function CappatexAccountPage() {
  const user = await requireCustomer("/cappatex/konto");
  const isOperator = generationAccess(user.email, "owner", process.env.CAPPATEX_GENERATION_ALLOWED_EMAILS).allowed;

  return (
    <main className="account-page" id="main-content">
      <SiteHeader area="cappatex" userName={user.fullName || user.displayName || null} />
      <nav className="account-tabs" aria-label="Mein Konto">
        <Link href="/cappatex/konto" aria-current="page">Übersicht</Link>
        <Link href="/cappatex/sammlung">Meine Motive</Link>
        <Link href="/cappatex/gestaltungen">Meine Gestaltungen</Link>
        {isOperator && <Link href="/cappatex/betrieb">Betriebsprüfung</Link>}
        <SignOutControl className="account-tabs-signout" provider={user.provider ?? null} legacyHref={chatGPTSignOutPath("/cappatex")} />
      </nav>
      <AccountDashboard user={{ displayName: user.displayName, email: user.email }} brand="cappatex" />
    </main>
  );
}

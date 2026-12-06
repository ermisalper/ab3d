import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import AccountDashboard from "./account-dashboard";
import Link from "next/link";
import { generationAccess } from "../cappatex-generation-access";
import { isOwnerEmail } from "../../db/account";
import SiteHeader from "../site-header";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireChatGPTUser("/konto");

  const isOperator = isOwnerEmail(user.email);
  const isCappatexOperator = generationAccess(user.email, "owner", process.env.CAPPATEX_GENERATION_ALLOWED_EMAILS).allowed;

  return (
    <main className="account-page" id="main-content">
      <SiteHeader area="objects" userName={user.fullName || user.displayName || null} />
      <nav className="account-tabs" aria-label="Mein Konto">
        <Link href="/konto" aria-current="page">Übersicht</Link>
        <Link href="/sammlung">Meine 3D-Modelle</Link>
        <Link href="/cappatex/sammlung">Meine CAPPATEX-Motive</Link>
        <Link href="/cappatex/gestaltungen">Meine CAPPATEX-Gestaltungen</Link>
        {isOperator && <Link href="/betrieb">AB3D Auftragsverwaltung</Link>}
        {isCappatexOperator && <Link href="/cappatex/betrieb">CAPPATEX Betriebsprüfung</Link>}
        {/* The sign-out endpoint must be a full document request. */}
        <a className="account-tabs-signout" href={chatGPTSignOutPath("/")}>Abmelden</a>
      </nav>
      <AccountDashboard user={{ displayName: user.displayName, email: user.email }} />
    </main>
  );
}

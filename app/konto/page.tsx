import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import AccountDashboard from "./account-dashboard";
import Link from "next/link";
import { generationAccess } from "../cappatex-generation-access";
import { isOwnerEmail } from "../../db/account";
import SiteHeader from "../site-header";
import { redirect } from "next/navigation";
import { standaloneHost } from "../customer-auth";
import SignOutControl from "../sign-out-control";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  // The separate CAPPATEX host has one account page, without AB3D content.
  if (standaloneHost()) redirect("/cappatex/konto");
  const user = await requireChatGPTUser("/konto");

  // Session type from the server (X-07); older auth adapters without `provider` are ChatGPT sessions.
  const provider = (user as { provider?: unknown }).provider;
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
        {/* ChatGPT sign-out stays a full document request; an own customer session signs out via POST (D.4). */}
        <SignOutControl className="account-tabs-signout" provider={typeof provider === "string" ? provider : null} legacyHref={chatGPTSignOutPath("/")} />
      </nav>
      <AccountDashboard user={{ displayName: user.displayName, email: user.email }} />
    </main>
  );
}

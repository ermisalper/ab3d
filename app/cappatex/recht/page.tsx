import type { Metadata } from "next";
import LegalOverviewPage from "../../recht/page";

export const metadata: Metadata = { title: "Rechtscenter | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexLegalOverviewPage() {
  return <LegalOverviewPage brand="cappatex" />;
}

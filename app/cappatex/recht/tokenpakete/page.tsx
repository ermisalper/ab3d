import type { Metadata } from "next";
import TokenPage from "../../../recht/tokenpakete/page";

export const metadata: Metadata = { title: "Design-Tokenpakete | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexTokenPage() {
  return <TokenPage brand="cappatex" />;
}

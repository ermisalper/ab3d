import type { Metadata } from "next";
import AgbPage from "../../../recht/agb/page";

export const metadata: Metadata = { title: "AGB | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexAgbPage() {
  return <AgbPage brand="cappatex" />;
}

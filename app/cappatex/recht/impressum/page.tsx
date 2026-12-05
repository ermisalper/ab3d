import type { Metadata } from "next";
import ImpressumPage from "../../../recht/impressum/page";

export const metadata: Metadata = { title: "Impressum | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexImpressumPage() {
  return <ImpressumPage brand="cappatex" />;
}

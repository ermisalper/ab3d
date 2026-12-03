import type { Metadata } from "next";
import VersandPage from "../../../recht/versand-rueckgabe/page";

export const metadata: Metadata = { title: "Versand & Rückgabe | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexVersandPage() {
  return <VersandPage brand="cappatex" />;
}

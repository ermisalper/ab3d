import type { Metadata } from "next";
import KiPage from "../../../recht/ki-produktsicherheit/page";

export const metadata: Metadata = { title: "KI & Produktsicherheit | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexKiPage() {
  return <KiPage brand="cappatex" />;
}

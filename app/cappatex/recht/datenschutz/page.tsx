import type { Metadata } from "next";
import DatenschutzPage from "../../../recht/datenschutz/page";

export const metadata: Metadata = { title: "Datenschutz | CAPPATEX" };

/** CAPPATEX frame for the shared legal text in app/recht. */
export default function CappatexDatenschutzPage() {
  return <DatenschutzPage brand="cappatex" />;
}

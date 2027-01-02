import type { Metadata } from "next";
import CappatexStudio from "./cappatex-studio";
import StructuredData from "../structured-data";
import { getChatGPTUser } from "../chatgpt-auth";
import { fetchCollectionForPage } from "../shopify-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CAPPATEX – Dein Motiv auf Kleidung & Postern, gestaltet mit KI",
  description: "Erstelle ein eigenes Motiv mit KI, platziere es auf Kleidung oder Accessoires und bestelle dein Einzelstück on demand.",
};

export default async function CappatexPage() {
  const [user, catalog] = await Promise.all([
    getChatGPTUser(), fetchCollectionForPage("cappatex").catch(() => null),
  ]);
  return <><StructuredData brand="cappatex" /><CappatexStudio userName={user?.fullName || user?.displayName || null} finishedProducts={catalog ? catalog.products : null} /></>;
}

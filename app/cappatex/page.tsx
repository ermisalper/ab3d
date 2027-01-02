import type { Metadata } from "next";
import CappatexStudio from "./cappatex-studio";
import StructuredData from "../structured-data";
import { getChatGPTUser } from "../chatgpt-auth";
import { fetchCollectionForPage } from "../shopify-catalog";
import { startRangeOnly } from "./start-range";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CAPPATEX – Dein Motiv auf deinem T-Shirt, gestaltet mit KI",
  description: "Erstelle ein eigenes Motiv mit KI, platziere es auf deinem T-Shirt und lass es einzeln für dich drucken.",
};

export default async function CappatexPage() {
  const startRange = startRangeOnly();
  const [user, catalog] = await Promise.all([
    getChatGPTUser(), startRange ? null : fetchCollectionForPage("cappatex").catch(() => null),
  ]);
  return <><StructuredData brand="cappatex" /><CappatexStudio userName={user?.fullName || user?.displayName || null} finishedProducts={catalog ? catalog.products : null} startRange={startRange} /></>;
}

import type { Metadata } from "next";
import CappatexStudio from "./cappatex-studio";
import StructuredData from "../structured-data";
import { getChatGPTUser } from "../chatgpt-auth";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS } from "../shopify-catalog";
import { finishedCappatexProducts } from "./finished-products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CAPPATEX – Dein Motiv auf Kleidung & Postern, gestaltet mit KI",
  description: "Erstelle ein eigenes Motiv mit KI, platziere es auf Kleidung oder Accessoires und bestelle dein Einzelstück on demand.",
};

export default async function CappatexPage() {
  const [user, catalog, blanks] = await Promise.all([
    getChatGPTUser(), fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex).catch(() => null),
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatexBlanks).catch(() => null),
  ]);
  return <><StructuredData brand="cappatex" /><CappatexStudio userName={user?.fullName || null} finishedProducts={finishedCappatexProducts(catalog, blanks)} /></>;
}

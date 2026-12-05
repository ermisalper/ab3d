import type { Metadata } from "next";
import CappatexStudio from "./cappatex-studio";
import StructuredData from "../structured-data";
import { getChatGPTUser } from "../chatgpt-auth";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS, shopifyStorefrontConfig } from "../shopify-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CAPPATEX – Dein Motiv auf Kleidung & Postern, gestaltet mit KI",
  description: "Erstelle ein eigenes Motiv mit KI, platziere es auf Kleidung oder Accessoires und bestelle dein Einzelstück on demand.",
};

export default async function CappatexPage() {
  const [user, catalog] = await Promise.all([
    getChatGPTUser(), fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex).catch(() => null),
  ]);
  return <><StructuredData brand="cappatex" /><CappatexStudio userName={user?.fullName || null} finishedProducts={catalog?.products || []} storeDomain={shopifyStorefrontConfig().domain} /></>;
}

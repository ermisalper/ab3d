import ShopExperience from "./shop-experience";
import StructuredData from "./structured-data";
import { getChatGPTUser } from "./chatgpt-auth";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS } from "./shopify-catalog";

export const dynamic = "force-dynamic";

// `?produkt=<handle>` öffnet die Produktansicht direkt (z. B. Weiterleitung aus dem Shopify-Theme, geteilte Links).
export default async function Home({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const requested = (await searchParams)?.produkt;
  const productHandle = typeof requested === "string" && /^[a-z0-9][a-z0-9-]{0,254}$/.test(requested) ? requested : null;
  const [user, catalog] = await Promise.all([
    getChatGPTUser(),
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.ab3d).catch((error) => {
      console.error("AB3D Shopify catalog unavailable", { type: error instanceof Error ? error.message : "unknown" });
      return null;
    }),
  ]);
  return <><StructuredData brand="ab3d" /><ShopExperience user={user ? { displayName: user.displayName, email: user.email } : null} products={catalog ? catalog.products : null} initialProductHandle={productHandle} /></>;
}

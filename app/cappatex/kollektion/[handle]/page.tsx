import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "../../../site-header";
import { getChatGPTUser } from "../../../chatgpt-auth";
import { fetchShopifyCollection, SHOPIFY_COLLECTIONS, type ShopifyCatalogProduct } from "../../../shopify-catalog";
import { finishedCappatexProducts } from "../../finished-products";
import FinishedProductDetail from "./finished-product-detail";

export const dynamic = "force-dynamic";

const HANDLE = /^[a-z0-9][a-z0-9-]{0,254}$/;

/** Fertiger CAPPATEX-Artikel aus der Shopify-Sammlung `cappatex`, ohne Blanko-Produkte. Einmal je Anfrage geladen. */
const finishedProduct = cache(async (handle: string): Promise<ShopifyCatalogProduct | null | "unavailable"> => {
  if (!HANDLE.test(handle)) return null;
  const [catalog, blanks] = await Promise.all([
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatex).catch(() => null),
    fetchShopifyCollection(SHOPIFY_COLLECTIONS.cappatexBlanks).catch(() => null),
  ]);
  if (!catalog) return "unavailable";
  return finishedCappatexProducts(catalog, blanks).find(product => product.handle === handle) || null;
});

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const product = await finishedProduct(handle);
  if (!product || product === "unavailable") return { title: "Artikel | CAPPATEX", robots: { index: false, follow: true } };
  return { title: `${product.name} | CAPPATEX`, description: product.description.slice(0, 160) };
}

export default async function FinishedProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const [user, product] = await Promise.all([getChatGPTUser(), finishedProduct(handle)]);
  if (!product) notFound();
  return <main className="cappatex-page cx-product-page" id="main-content">
    <SiteHeader area="cappatex" userName={user?.fullName || null} />
    <nav className="cx-product-back" aria-label="Zurück"><Link className="text-link" href="/cappatex#kollektion">← Zur CAPPATEX Kollektion</Link></nav>
    {product === "unavailable"
      ? <section className="cx-product-unavailable" role="status"><h1>Die Kollektion ist gerade nicht erreichbar.</h1>
        <p>Bitte versuche es in einigen Minuten erneut. Es werden keine erfundenen Produkte oder Preise angezeigt.</p></section>
      : <FinishedProductDetail product={product} />}
  </main>;
}

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ShopifyCatalogProduct } from "../shopify-catalog";
import { PRODUCT_IMAGE_SIZES, shopifyImageSrcSet } from "../shop-image";
import { finishedProductPath, formatProductPrice, hasPriceRange } from "./finished-products";

// Produktdetails öffnen im CAPPATEX-Frontend (/cappatex/kollektion/…), nie im Shopify-Onlineshop.
// `null` heisst: Die Kollektion konnte nicht geladen werden. Eine leere Liste heisst: Es ist gerade kein
// fertiger Artikel sichtbar. Beides wird unterschiedlich erklärt; es werden nie Ersatzartikel gezeigt.
export default function FinishedCollection({ products }: { products: ShopifyCatalogProduct[] | null }) {
  return <section className="collection section" id="kollektion">
    <div className="cx-section-head"><p className="cx-kicker">Fertige Motive</p><h2>Die CAPPATEX Kollektion.</h2>
      <p>Unsere bestehenden Designs – direkt als fertigen Artikel auswählen.</p></div>
    <div className="product-grid">{(products || []).map(product => <article className="product-card" key={product.id}>
      <Link className="product-visual" href={finishedProductPath(product.handle)} aria-label={`${product.name} ansehen`}>
        {product.image && <img className="product-photo" src={product.image} srcSet={shopifyImageSrcSet(product.image)} sizes={shopifyImageSrcSet(product.image) ? PRODUCT_IMAGE_SIZES.grid : undefined} alt={product.imageAlt} loading="lazy" decoding="async" width="800" height="800" />}
      </Link>
      <div className="product-info"><div><p>{product.category}</p><h3>{product.name}</h3></div>
        <strong>{hasPriceRange(product) ? "ab " : ""}{formatProductPrice(product.price, product.currency)}</strong></div>
      <p className="product-meta">{product.description.length > 160 ? `${product.description.slice(0, 157).replace(/\s+\S*$/, "")}…` : product.description}</p>
      <Link className="add-button" href={finishedProductPath(product.handle)}>Details ansehen<span aria-hidden="true">→</span></Link>
    </article>)}</div>
    {!products ? <p role="status">Die fertige Kollektion ist gerade nicht erreichbar. Bitte versuche es in einigen Minuten erneut.
      Dein eigenes Motiv kannst du trotzdem <a href="#studio">im Studio gestalten</a>.</p>
      : !products.length && <p role="status">Zurzeit werden hier keine fertigen Artikel angezeigt.
        Dein eigenes Motiv kannst du jederzeit <a href="#studio">im Studio gestalten</a>.</p>}
  </section>;
}
